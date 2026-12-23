export type EmployeeStatus = 'AVAILABLE' | 'BUSY' | 'ON_BREAK' | 'UNAVAILABLE';

export type TokenStatus = 'WAITING' | 'SERVING' | 'COMPLETED' | 'CANCELLED' | 'SKIPPED';

export type ServiceIconName = 'scissors' | 'sparkles' | 'droplets' | 'crown' | 'flame' | 'wind';

export interface Service {
  id: string;
  name: string;
  category?: string;
  price: number;
  durationMinutes: number;
  icon: ServiceIconName;
  description: string;
  enabled: boolean;
}

export interface Employee {
  id: string;
  name: string;
  specialty: string;
  chairNumber: string;
  status: EmployeeStatus;
  avatarBg: string;
  avatarInitials: string;
  currentTokenId: string | null;
  breakEndsAt: number | null;
}

export interface Token {
  id: string;
  tokenNumber: number;
  displayCode: string; // e.g. "#024"
  customerName: string;
  customerPhone: string;
  serviceIds: string[];
  serviceNames: string[];
  totalPrice: number;
  totalDurationMinutes: number;
  employeeId: string;
  chairNumber: string;
  status: TokenStatus;
  createdAt: number;
  startedAt: number | null;
  completedAt: number | null;
}

export interface AppConfig {
  businessName: string;
  businessTagline: string;
  currency: string;
  allowMultipleServices: boolean;
  defaultBreakMinutes: number;
}

export interface QueueEventMeta {
  id: string;
  type:
    | 'TOKEN_CREATED'
    | 'SERVICE_STARTED'
    | 'SERVICE_COMPLETED'
    | 'TOKEN_CANCELLED'
    | 'TOKEN_SKIPPED'
    | 'EMPLOYEE_STATUS_CHANGED'
    | 'RESET';
  tokenCode?: string;
  employeeId?: string;
  timestamp: number;
}

export interface QueueState {
  dateKey: string;
  lastTokenNumber: number;
  config: AppConfig;
  services: Service[];
  employees: Employee[];
  tokens: Token[];
  lastEvent: QueueEventMeta | null;
}

export interface EmployeeQueueMetrics {
  employee: Employee;
  currentToken: Token | null;
  waitingTokens: Token[];
  nextToken: Token | null;
  queueLength: number;
  remainingCurrentSeconds: number;
  estimatedWaitSecondsForNewCustomer: number;
  estimatedWaitMinutesForNewCustomer: number;
}

export interface TokenWaitEstimate {
  token: Token;
  queuePosition: number; // 1-based among waiting tokens for this employee, 0 if serving
  estimatedWaitSeconds: number;
  estimatedWaitMinutes: number;
}

export interface CreateTokenInput {
  customerName: string;
  customerPhone: string;
  serviceIds: string[];
  employeeId: string;
}

/**
 * Abstraction layer for future backend (Supabase / REST API) replacement.
 */
export interface QueueDataProvider {
  loadState(): QueueState;
  subscribe(listener: (state: QueueState) => void): () => void;
  createToken(input: CreateTokenInput): { state: QueueState; token: Token };
  callNextToken(employeeId: string): QueueState;
  startServingToken(tokenId: string): QueueState;
  completeCurrentService(employeeId: string): QueueState;
  cancelToken(tokenId: string): QueueState;
  skipToken(tokenId: string): QueueState;
  setEmployeeStatus(employeeId: string, status: EmployeeStatus): QueueState;
  updateConfig(partial: Partial<AppConfig>): QueueState;
  resetDemo(): QueueState;
}
