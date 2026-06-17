export const QUEUE_NAMES = {
  SYNC_COMPANY: 'sync-company-data',
  SYNC_STRIPE: 'sync-stripe-data',
  REFRESH_TOKENS: 'refresh-provider-tokens',
} as const;

export type QueueName = (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES];
