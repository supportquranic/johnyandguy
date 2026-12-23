import type {
  Employee,
  EmployeeQueueMetrics,
  QueueState,
  Token,
  TokenWaitEstimate,
} from '../types/queue';

/**
 * Computes remaining seconds for an ongoing service token.
 */
export function getRemainingServiceSeconds(token: Token | null, now: number): number {
  if (!token || token.status !== 'SERVING' || !token.startedAt) return 0;
  const elapsedSeconds = Math.max(0, Math.floor((now - token.startedAt) / 1000));
  const totalSeconds = token.totalDurationMinutes * 60;
  return Math.max(0, totalSeconds - elapsedSeconds);
}

/**
 * Computes remaining seconds if an employee is on break.
 */
export function getBreakRemainingSeconds(employee: Employee, defaultBreakMinutes: number, now: number): number {
  if (employee.status !== 'ON_BREAK') return 0;
  if (employee.breakEndsAt) {
    return Math.max(0, Math.ceil((employee.breakEndsAt - now) / 1000));
  }
  return defaultBreakMinutes * 60;
}

/**
 * Computes live queue metrics for a specific employee/chair.
 */
export function getEmployeeMetrics(
  state: QueueState,
  employee: Employee,
  now: number
): EmployeeQueueMetrics {
  const currentToken =
    (employee.currentTokenId
      ? state.tokens.find((t) => t.id === employee.currentTokenId && t.status === 'SERVING')
      : undefined) ||
    state.tokens.find((t) => t.employeeId === employee.id && t.status === 'SERVING') ||
    null;

  const waitingTokens = state.tokens
    .filter((t) => t.employeeId === employee.id && t.status === 'WAITING')
    .sort((a, b) => a.createdAt - b.createdAt || a.tokenNumber - b.tokenNumber);

  const remainingCurrentSeconds = getRemainingServiceSeconds(currentToken, now);
  const breakSeconds = getBreakRemainingSeconds(employee, state.config.defaultBreakMinutes, now);

  const waitingTotalSeconds = waitingTokens.reduce(
    (sum, tok) => sum + tok.totalDurationMinutes * 60,
    0
  );

  const estimatedWaitSecondsForNewCustomer =
    employee.status === 'UNAVAILABLE'
      ? -1
      : breakSeconds + remainingCurrentSeconds + waitingTotalSeconds;

  const estimatedWaitMinutesForNewCustomer =
    estimatedWaitSecondsForNewCustomer < 0
      ? -1
      : Math.ceil(estimatedWaitSecondsForNewCustomer / 60);

  return {
    employee,
    currentToken,
    waitingTokens,
    nextToken: waitingTokens[0] ?? null,
    queueLength: waitingTokens.length,
    remainingCurrentSeconds,
    estimatedWaitSecondsForNewCustomer,
    estimatedWaitMinutesForNewCustomer,
  };
}

/**
 * Computes queue position and estimated wait time for a specific waiting token.
 */
export function getTokenWaitEstimate(
  state: QueueState,
  token: Token,
  now: number
): TokenWaitEstimate {
  const employee = state.employees.find((e) => e.id === token.employeeId);
  if (!employee) {
    return { token, queuePosition: 0, estimatedWaitSeconds: 0, estimatedWaitMinutes: 0 };
  }

  if (token.status === 'SERVING') {
    return { token, queuePosition: 0, estimatedWaitSeconds: 0, estimatedWaitMinutes: 0 };
  }

  const metrics = getEmployeeMetrics(state, employee, now);
  const idx = metrics.waitingTokens.findIndex((t) => t.id === token.id);

  if (idx === -1) {
    return { token, queuePosition: 0, estimatedWaitSeconds: 0, estimatedWaitMinutes: 0 };
  }

  const breakSeconds = getBreakRemainingSeconds(employee, state.config.defaultBreakMinutes, now);
  const aheadSeconds = metrics.waitingTokens
    .slice(0, idx)
    .reduce((sum, t) => sum + t.totalDurationMinutes * 60, 0);

  const estimatedWaitSeconds = breakSeconds + metrics.remainingCurrentSeconds + aheadSeconds;

  return {
    token,
    queuePosition: idx + 1,
    estimatedWaitSeconds,
    estimatedWaitMinutes: Math.ceil(estimatedWaitSeconds / 60),
  };
}

/**
 * Returns all upcoming waiting tokens sorted by estimated call order / creation.
 */
export function getUpcomingTokens(state: QueueState, now: number): TokenWaitEstimate[] {
  const waiting = state.tokens.filter((t) => t.status === 'WAITING');
  return waiting
    .map((t) => getTokenWaitEstimate(state, t, now))
    .sort((a, b) => a.estimatedWaitSeconds - b.estimatedWaitSeconds || a.token.tokenNumber - b.token.tokenNumber);
}

/**
 * Returns recently completed tokens (most recent first).
 */
export function getRecentlyCompletedTokens(state: QueueState, limit = 6): Token[] {
  return state.tokens
    .filter((t) => t.status === 'COMPLETED')
    .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0))
    .slice(0, limit);
}

export function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatWaitLabel(minutes: number): string {
  if (minutes < 0) return 'Unavailable';
  if (minutes === 0) return 'Available Now';
  if (minutes === 1) return '1 Minute';
  return `${minutes} Minutes`;
}
