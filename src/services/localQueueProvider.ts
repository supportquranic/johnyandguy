import {
  createInitialDemoState,
  DEFAULT_CONFIG,
  formatTokenCode,
  getTodayKey,
} from '../config/demoData';
import type {
  AppConfig,
  CreateTokenInput,
  EmployeeStatus,
  QueueDataProvider,
  QueueEventMeta,
  QueueState,
  Token,
} from '../types/queue';

const STORAGE_KEY = 'smart_token_queue_state_v3';
const CHANNEL_NAME = 'smart_token_queue_sync_v1';

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function makeEvent(
  type: QueueEventMeta['type'],
  tokenCode?: string,
  employeeId?: string
): QueueEventMeta {
  return {
    id: makeId('evt'),
    type,
    tokenCode,
    employeeId,
    timestamp: Date.now(),
  };
}

class LocalQueueProvider implements QueueDataProvider {
  private channel: BroadcastChannel | null = null;
  private listeners = new Set<(state: QueueState) => void>();

  constructor() {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      this.channel = new BroadcastChannel(CHANNEL_NAME);
      this.channel.onmessage = (event) => {
        if (event.data && event.data.type === 'STATE_UPDATED' && event.data.state) {
          this.notifyListeners(event.data.state as QueueState);
        }
      };
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (event) => {
        if (event.key === STORAGE_KEY && event.newValue) {
          try {
            const parsed = JSON.parse(event.newValue) as QueueState;
            this.notifyListeners(parsed);
          } catch {
            // ignore malformed storage payload
          }
        }
      });
    }
  }

  private notifyListeners(state: QueueState) {
    this.listeners.forEach((fn) => fn(state));
  }

  private saveState(state: QueueState): QueueState {
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      if (this.channel) {
        this.channel.postMessage({ type: 'STATE_UPDATED', state });
      }
    }
    this.notifyListeners(state);
    return state;
  }

  loadState(): QueueState {
    const today = getTodayKey();
    if (typeof window !== 'undefined') {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as QueueState;
          if (parsed && parsed.dateKey === today && Array.isArray(parsed.employees)) {
            if (parsed.config?.businessName !== DEFAULT_CONFIG.businessName) {
              parsed.config = { ...parsed.config, businessName: DEFAULT_CONFIG.businessName };
              localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
            }
            return parsed;
          }
        } catch {
          // fall through to fresh demo state
        }
      }
    }
    const fresh = createInitialDemoState();
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    }
    return fresh;
  }

  subscribe(listener: (state: QueueState) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  createToken(input: CreateTokenInput): { state: QueueState; token: Token } {
    // Re-read latest state from storage to prevent duplicate token numbers across tabs
    const current = this.loadState();
    const now = Date.now();
    const selectedServices = current.services.filter(
      (s) => input.serviceIds.includes(s.id) && s.enabled
    );
    const employee = current.employees.find((e) => e.id === input.employeeId);

    if (!employee || selectedServices.length === 0) {
      throw new Error('Invalid employee or service selection.');
    }

    const nextNumber = current.lastTokenNumber + 1;
    const displayCode = formatTokenCode(nextNumber);
    const totalPrice = selectedServices.reduce((sum, s) => sum + s.price, 0);
    const totalDurationMinutes = selectedServices.reduce(
      (sum, s) => sum + s.durationMinutes,
      0
    );

    const token: Token = {
      id: makeId('tok'),
      tokenNumber: nextNumber,
      displayCode,
      customerName: input.customerName.trim(),
      customerPhone: input.customerPhone.trim(),
      serviceIds: selectedServices.map((s) => s.id),
      serviceNames: selectedServices.map((s) => s.name),
      totalPrice,
      totalDurationMinutes,
      employeeId: employee.id,
      chairNumber: employee.chairNumber,
      status: 'WAITING',
      createdAt: now,
      startedAt: null,
      completedAt: null,
    };

    const nextState: QueueState = {
      ...current,
      lastTokenNumber: nextNumber,
      tokens: [...current.tokens, token],
      lastEvent: makeEvent('TOKEN_CREATED', token.displayCode, employee.id),
    };

    this.saveState(nextState);
    return { state: nextState, token };
  }

  callNextToken(employeeId: string): QueueState {
    const current = this.loadState();
    const now = Date.now();
    const employee = current.employees.find((e) => e.id === employeeId);
    if (!employee) return current;

    // Complete any existing serving token for this employee first
    let tokens = current.tokens.map((t) => {
      if (t.employeeId === employeeId && t.status === 'SERVING') {
        return { ...t, status: 'COMPLETED' as const, completedAt: now };
      }
      return t;
    });

    const nextWaiting = tokens
      .filter((t) => t.employeeId === employeeId && t.status === 'WAITING')
      .sort((a, b) => a.createdAt - b.createdAt || a.tokenNumber - b.tokenNumber)[0];

    if (!nextWaiting) {
      const nextState: QueueState = {
        ...current,
        tokens,
        employees: current.employees.map((e) =>
          e.id === employeeId
            ? { ...e, status: 'AVAILABLE', currentTokenId: null, breakEndsAt: null }
            : e
        ),
        lastEvent: makeEvent('SERVICE_COMPLETED', undefined, employeeId),
      };
      return this.saveState(nextState);
    }

    tokens = tokens.map((t) =>
      t.id === nextWaiting.id
        ? { ...t, status: 'SERVING' as const, startedAt: now }
        : t
    );

    const nextState: QueueState = {
      ...current,
      tokens,
      employees: current.employees.map((e) =>
        e.id === employeeId
          ? {
              ...e,
              status: 'BUSY',
              currentTokenId: nextWaiting.id,
              breakEndsAt: null,
            }
          : e
      ),
      lastEvent: makeEvent('SERVICE_STARTED', nextWaiting.displayCode, employeeId),
    };

    return this.saveState(nextState);
  }

  startServingToken(tokenId: string): QueueState {
    const current = this.loadState();
    const now = Date.now();
    const target = current.tokens.find((t) => t.id === tokenId);
    if (!target || target.status !== 'WAITING') return current;

    const tokens = current.tokens.map((t) => {
      if (t.employeeId === target.employeeId && t.status === 'SERVING') {
        return { ...t, status: 'COMPLETED' as const, completedAt: now };
      }
      if (t.id === target.id) {
        return { ...t, status: 'SERVING' as const, startedAt: now };
      }
      return t;
    });

    const nextState: QueueState = {
      ...current,
      tokens,
      employees: current.employees.map((e) =>
        e.id === target.employeeId
          ? { ...e, status: 'BUSY', currentTokenId: target.id, breakEndsAt: null }
          : e
      ),
      lastEvent: makeEvent('SERVICE_STARTED', target.displayCode, target.employeeId),
    };

    return this.saveState(nextState);
  }

  completeCurrentService(employeeId: string): QueueState {
    const current = this.loadState();
    const now = Date.now();
    const servingToken = current.tokens.find(
      (t) => t.employeeId === employeeId && t.status === 'SERVING'
    );

    const tokens = current.tokens.map((t) =>
      t.employeeId === employeeId && t.status === 'SERVING'
        ? { ...t, status: 'COMPLETED' as const, completedAt: now }
        : t
    );

    const nextState: QueueState = {
      ...current,
      tokens,
      employees: current.employees.map((e) =>
        e.id === employeeId
          ? { ...e, status: 'AVAILABLE', currentTokenId: null }
          : e
      ),
      lastEvent: makeEvent('SERVICE_COMPLETED', servingToken?.displayCode, employeeId),
    };

    return this.saveState(nextState);
  }

  cancelToken(tokenId: string): QueueState {
    const current = this.loadState();
    const target = current.tokens.find((t) => t.id === tokenId);
    if (!target) return current;

    const wasServing = target.status === 'SERVING';
    const tokens = current.tokens.map((t) =>
      t.id === tokenId ? { ...t, status: 'CANCELLED' as const } : t
    );

    const employees = wasServing
      ? current.employees.map((e) =>
          e.id === target.employeeId
            ? { ...e, status: 'AVAILABLE' as const, currentTokenId: null }
            : e
        )
      : current.employees;

    const nextState: QueueState = {
      ...current,
      tokens,
      employees,
      lastEvent: makeEvent('TOKEN_CANCELLED', target.displayCode, target.employeeId),
    };

    return this.saveState(nextState);
  }

  skipToken(tokenId: string): QueueState {
    const current = this.loadState();
    const target = current.tokens.find((t) => t.id === tokenId);
    if (!target) return current;

    const wasServing = target.status === 'SERVING';
    const tokens = current.tokens.map((t) =>
      t.id === tokenId ? { ...t, status: 'SKIPPED' as const } : t
    );

    const employees = wasServing
      ? current.employees.map((e) =>
          e.id === target.employeeId
            ? { ...e, status: 'AVAILABLE' as const, currentTokenId: null }
            : e
        )
      : current.employees;

    const nextState: QueueState = {
      ...current,
      tokens,
      employees,
      lastEvent: makeEvent('TOKEN_SKIPPED', target.displayCode, target.employeeId),
    };

    return this.saveState(nextState);
  }

  setEmployeeStatus(employeeId: string, status: EmployeeStatus): QueueState {
    const current = this.loadState();
    const now = Date.now();
    const breakEndsAt =
      status === 'ON_BREAK'
        ? now + current.config.defaultBreakMinutes * 60 * 1000
        : null;

    const nextState: QueueState = {
      ...current,
      employees: current.employees.map((e) =>
        e.id === employeeId ? { ...e, status, breakEndsAt } : e
      ),
      lastEvent: makeEvent('EMPLOYEE_STATUS_CHANGED', undefined, employeeId),
    };

    return this.saveState(nextState);
  }

  updateConfig(partial: Partial<AppConfig>): QueueState {
    const current = this.loadState();
    const nextState: QueueState = {
      ...current,
      config: { ...current.config, ...partial },
    };
    return this.saveState(nextState);
  }

  resetDemo(): QueueState {
    const fresh = createInitialDemoState();
    fresh.lastEvent = makeEvent('RESET');
    return this.saveState(fresh);
  }
}

export const queueProvider: QueueDataProvider = new LocalQueueProvider();
