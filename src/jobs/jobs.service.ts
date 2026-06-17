import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { QUEUE_NAMES } from './queues/queue.constants';

@Injectable()
export class JobsService {
  private readonly logger = new Logger(JobsService.name);

  constructor(
    @InjectQueue(QUEUE_NAMES.SYNC_COMPANY) private syncCompanyQueue: Queue,
    @InjectQueue(QUEUE_NAMES.SYNC_STRIPE) private syncStripeQueue: Queue,
    @InjectQueue(QUEUE_NAMES.REFRESH_TOKENS) private refreshTokensQueue: Queue,
  ) {}

  async enqueueSyncCompany(companyId: string, options?: { delay?: number }) {
    const job = await this.syncCompanyQueue.add(
      'sync',
      { companyId },
      {
        delay: options?.delay,
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
        removeOnComplete: 100,
        removeOnFail: 200,
      },
    );
    this.logger.log(`Enqueued sync-company job ${job.id} for company ${companyId}`);
    return { jobId: job.id, queue: QUEUE_NAMES.SYNC_COMPANY };
  }

  async enqueueSyncStripe(companyId: string) {
    const job = await this.syncStripeQueue.add(
      'sync',
      { companyId, provider: 'stripe' },
      {
        attempts: 3,
        backoff: { type: 'exponential', delay: 3000 },
        removeOnComplete: 100,
        removeOnFail: 200,
      },
    );
    this.logger.log(`Enqueued sync-stripe job ${job.id} for company ${companyId}`);
    return { jobId: job.id, queue: QUEUE_NAMES.SYNC_STRIPE };
  }

  async enqueueRefreshTokens() {
    const job = await this.refreshTokensQueue.add(
      'refresh-all',
      {},
      {
        attempts: 2,
        removeOnComplete: 10,
      },
    );
    this.logger.log(`Enqueued refresh-provider-tokens job ${job.id}`);
    return { jobId: job.id, queue: QUEUE_NAMES.REFRESH_TOKENS };
  }

  async getQueueStats() {
    const [companyStats, stripeStats, tokenStats] = await Promise.all([
      this.getStats(this.syncCompanyQueue),
      this.getStats(this.syncStripeQueue),
      this.getStats(this.refreshTokensQueue),
    ]);

    return {
      [QUEUE_NAMES.SYNC_COMPANY]: companyStats,
      [QUEUE_NAMES.SYNC_STRIPE]: stripeStats,
      [QUEUE_NAMES.REFRESH_TOKENS]: tokenStats,
    };
  }

  private async getStats(queue: Queue) {
    const [waiting, active, completed, failed] = await Promise.all([
      queue.getWaitingCount(),
      queue.getActiveCount(),
      queue.getCompletedCount(),
      queue.getFailedCount(),
    ]);
    return { waiting, active, completed, failed };
  }
}
