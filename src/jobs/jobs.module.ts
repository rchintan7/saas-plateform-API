import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { JobsService } from './jobs.service';
import { JobsController } from './jobs.controller';
import { SyncCompanyProcessor } from './processors/sync-company.processor';
import { SyncStripeProcessor } from './processors/sync-stripe.processor';
import { RefreshTokensProcessor } from './processors/refresh-tokens.processor';
import { QUEUE_NAMES } from './queues/queue.constants';
import { IntegrationsModule } from '../integrations/integrations.module';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [
    BullModule.registerQueue(
      { name: QUEUE_NAMES.SYNC_COMPANY },
      { name: QUEUE_NAMES.SYNC_STRIPE },
      { name: QUEUE_NAMES.REFRESH_TOKENS },
    ),
    IntegrationsModule,
    AuditModule,
  ],
  controllers: [JobsController],
  providers: [
    JobsService,
    SyncCompanyProcessor,
    SyncStripeProcessor,
    RefreshTokensProcessor,
  ],
  exports: [JobsService],
})
export class JobsModule {}
