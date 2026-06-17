import { Module } from '@nestjs/common';
import { IntegrationsController } from './integrations.controller';
import { IntegrationsService } from './integrations.service';
import { IntegrationRegistry } from './integration.registry';
import { StripeProvider } from './stripe/stripe.provider';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [AuditModule],
  controllers: [IntegrationsController],
  providers: [IntegrationsService, IntegrationRegistry, StripeProvider],
  exports: [IntegrationsService, IntegrationRegistry],
})
export class IntegrationsModule {}
