import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { QUEUE_NAMES } from '../queues/queue.constants';
import { IntegrationRegistry } from '../../integrations/integration.registry';

@Processor(QUEUE_NAMES.SYNC_STRIPE)
export class SyncStripeProcessor extends WorkerHost {
  private readonly logger = new Logger(SyncStripeProcessor.name);

  constructor(private readonly registry: IntegrationRegistry) {
    super();
  }

  async process(job: Job<{ companyId: string; provider: string }>) {
    const { companyId, provider } = job.data;
    this.logger.log(`Processing sync-stripe job ${job.id} for company ${companyId}`);

    const result = await this.registry.resolve(provider).sync(companyId);
    this.logger.log(`Sync complete: ${JSON.stringify(result)}`);
    return result;
  }
}
