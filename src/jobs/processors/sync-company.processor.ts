import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { QUEUE_NAMES } from '../queues/queue.constants';
import { PrismaService } from '../../common/prisma/prisma.service';
import { IntegrationRegistry } from '../../integrations/integration.registry';
import { IntegrationStatus } from '@prisma/client';

@Processor(QUEUE_NAMES.SYNC_COMPANY)
export class SyncCompanyProcessor extends WorkerHost {
  private readonly logger = new Logger(SyncCompanyProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly registry: IntegrationRegistry,
  ) {
    super();
  }

  async process(job: Job<{ companyId: string }>) {
    const { companyId } = job.data;
    this.logger.log(`Processing sync-company job ${job.id} for company ${companyId}`);

    const integrations = await this.prisma.integrationConnection.findMany({
      where: { companyId, status: IntegrationStatus.ACTIVE },
    });

    const results: Record<string, unknown> = {};

    for (const integration of integrations) {
      try {
        const provider = this.registry.resolve(integration.providerName);
        results[integration.providerName] = await provider.sync(companyId);
        this.logger.log(`Synced ${integration.providerName} for company ${companyId}`);
      } catch (err) {
        this.logger.error(
          `Failed to sync ${integration.providerName} for company ${companyId}: ${err.message}`,
        );
        results[integration.providerName] = { error: err.message };

        await this.prisma.integrationConnection.update({
          where: { id: integration.id },
          data: { status: IntegrationStatus.ERROR },
        });
      }
    }

    return { companyId, synced: integrations.length, results };
  }
}
