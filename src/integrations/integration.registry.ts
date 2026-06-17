import { Injectable, BadRequestException } from '@nestjs/common';
import { IntegrationProvider } from './integration-provider.interface';
import { StripeProvider } from './stripe/stripe.provider';

/**
 * IntegrationRegistry — the Strategy pattern hub.
 * Register new providers here; callers never import provider classes directly.
 *
 * Example: adding PlaidProvider
 *   constructor(..., private plaid: PlaidProvider) {
 *     this.register(plaid);
 *   }
 */
@Injectable()
export class IntegrationRegistry {
  private readonly providers = new Map<string, IntegrationProvider>();

  constructor(private readonly stripe: StripeProvider) {
    this.register(stripe);
    // Future: this.register(plaid); this.register(salesforce); etc.
  }

  private register(provider: IntegrationProvider) {
    this.providers.set(provider.providerName, provider);
  }

  resolve(providerName: string): IntegrationProvider {
    const provider = this.providers.get(providerName.toLowerCase());
    if (!provider) {
      throw new BadRequestException(
        `Integration provider "${providerName}" is not supported. Available: ${[...this.providers.keys()].join(', ')}`,
      );
    }
    return provider;
  }

  list(): string[] {
    return [...this.providers.keys()];
  }
}
