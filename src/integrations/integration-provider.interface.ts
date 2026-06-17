/**
 * IntegrationProvider — the contract every provider must fulfill.
 * New providers (Plaid, Merge, Codat, Salesforce…) simply implement this interface.
 */
export interface ProviderMetrics {
  revenue?: number;
  expenses?: number;
  transactions?: number;
  lastUpdated?: Date;
  [key: string]: unknown;
}

export interface ConnectPayload {
  accountId: string;
  accessToken: string;
  metadata?: Record<string, unknown>;
}

export interface SyncResult {
  synced: number;
  errors: number;
  duration: number;
}

export interface ActionPayload {
  action: string;
  params?: Record<string, unknown>;
}

export interface IntegrationProvider {
  readonly providerName: string;

  /** Establish connection and persist credentials */
  connect(companyId: string, payload: ConnectPayload): Promise<void>;

  /** Revoke connection */
  disconnect(companyId: string): Promise<void>;

  /** Pull fresh data from provider into our system */
  sync(companyId: string): Promise<SyncResult>;

  /** Return current financial/operational metrics */
  getMetrics(companyId: string): Promise<ProviderMetrics>;

  /** Execute a command on behalf of the AI layer */
  executeAction(companyId: string, payload: ActionPayload): Promise<unknown>;
}
