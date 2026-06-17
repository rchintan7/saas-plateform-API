import { BadRequestException } from '@nestjs/common';
import { IntegrationRegistry } from './integration.registry';

describe('IntegrationRegistry', () => {
  let registry: IntegrationRegistry;
  const mockStripe = {
    providerName: 'stripe',
    connect: jest.fn(),
    disconnect: jest.fn(),
    sync: jest.fn(),
    getMetrics: jest.fn(),
    executeAction: jest.fn(),
  };

  beforeEach(() => {
    registry = new IntegrationRegistry(mockStripe as any);
  });

  it('should resolve stripe provider', () => {
    const provider = registry.resolve('stripe');
    expect(provider).toBe(mockStripe);
  });

  it('should resolve case-insensitively', () => {
    const provider = registry.resolve('STRIPE');
    expect(provider).toBe(mockStripe);
  });

  it('should throw BadRequestException for unknown provider', () => {
    expect(() => registry.resolve('plaid')).toThrow(BadRequestException);
  });

  it('should list available providers', () => {
    expect(registry.list()).toContain('stripe');
  });
});
