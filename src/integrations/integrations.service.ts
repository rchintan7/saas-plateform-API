import { Injectable } from '@nestjs/common';
import { IntegrationRegistry } from './integration.registry';
import { ConnectIntegrationDto, ExecuteActionDto } from './dto/integration.dto';

@Injectable()
export class IntegrationsService {
  constructor(private readonly registry: IntegrationRegistry) {}

  connect(provider: string, companyId: string, dto: ConnectIntegrationDto) {
    return this.registry.resolve(provider).connect(companyId, dto);
  }

  disconnect(provider: string, companyId: string) {
    return this.registry.resolve(provider).disconnect(companyId);
  }

  sync(provider: string, companyId: string) {
    return this.registry.resolve(provider).sync(companyId);
  }

  getMetrics(provider: string, companyId: string) {
    return this.registry.resolve(provider).getMetrics(companyId);
  }

  executeAction(provider: string, companyId: string, dto: ExecuteActionDto) {
    return this.registry.resolve(provider).executeAction(companyId, dto);
  }

  listProviders() {
    return { providers: this.registry.list() };
  }
}
