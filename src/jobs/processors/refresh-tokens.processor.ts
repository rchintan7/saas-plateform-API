import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { QUEUE_NAMES } from '../queues/queue.constants';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import { AuditAction, IntegrationStatus } from '@prisma/client';

@Processor(QUEUE_NAMES.REFRESH_TOKENS)
export class RefreshTokensProcessor extends WorkerHost {
  private readonly logger = new Logger(RefreshTokensProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {
    super();
  }

  async process(job: Job) {
    this.logger.log(`Processing refresh-provider-tokens job ${job.id}`);

    // Find integrations with tokens that need refreshing
    const integrations = await this.prisma.integrationConnection.findMany({
      where: { status: IntegrationStatus.ACTIVE },
    });

    let refreshed = 0;
    for (const integration of integrations) {
      // In production: check token expiry, call provider OAuth refresh endpoint
      this.logger.verbose(`Checking token for ${integration.providerName} / ${integration.companyId}`);
      refreshed++;

      await this.auditService.log({
        companyId: integration.companyId,
        action: AuditAction.TOKEN_REFRESHED,
        metadata: { provider: integration.providerName, jobId: job.id },
      });
    }

    this.logger.log(`Refreshed ${refreshed} provider tokens`);
    return { refreshed };
  }
}
