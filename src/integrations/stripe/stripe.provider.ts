import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  IntegrationProvider,
  ConnectPayload,
  SyncResult,
  ProviderMetrics,
  ActionPayload,
} from '../integration-provider.interface';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import { AuditAction, IntegrationStatus } from '@prisma/client';

@Injectable()
export class StripeProvider implements IntegrationProvider {
  readonly providerName = 'stripe';
  private readonly logger = new Logger(StripeProvider.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly auditService: AuditService,
  ) {}

  async connect(companyId: string, payload: ConnectPayload): Promise<void> {
    // In production: store encrypted access token, validate with Stripe OAuth
    const encryptedToken = `enc::${Buffer.from(payload.accessToken).toString('base64')}`;

    await this.prisma.integrationConnection.upsert({
      where: { companyId_providerName: { companyId, providerName: this.providerName } },
      update: {
        accountId: payload.accountId,
        accessTokenEnc: encryptedToken,
        status: IntegrationStatus.ACTIVE,
          metadata: (payload.metadata ?? {}) as any,
        updatedAt: new Date(),
      },
      create: {
        companyId,
        providerName: this.providerName,
        accountId: payload.accountId,
        accessTokenEnc: encryptedToken,
        status: IntegrationStatus.ACTIVE,
          metadata: (payload.metadata ?? {}) as any,
      },
    });

    await this.auditService.log({
      companyId,
      action: AuditAction.INTEGRATION_CONNECTED,
      metadata: { provider: this.providerName, accountId: payload.accountId },
    });

    this.logger.log(`Stripe connected for company ${companyId}`);
  }

  async disconnect(companyId: string): Promise<void> {
    await this.prisma.integrationConnection.update({
      where: { companyId_providerName: { companyId, providerName: this.providerName } },
      data: { status: IntegrationStatus.INACTIVE, accessTokenEnc: null },
    });

    await this.auditService.log({
      companyId,
      action: AuditAction.INTEGRATION_DISCONNECTED,
      metadata: { provider: this.providerName },
    });
  }

  async sync(companyId: string): Promise<SyncResult> {
    const start = Date.now();
    const connection = await this.getConnection(companyId);

    // ── Mock sync: in production, call Stripe SDK here ───────────────────
    this.logger.log(`Syncing Stripe data for company ${companyId}`);
    await this.simulateDelay(200);

    await this.prisma.integrationConnection.update({
      where: { id: connection.id },
      data: { lastSyncAt: new Date(), status: IntegrationStatus.ACTIVE },
    });

    await this.auditService.log({
      companyId,
      action: AuditAction.SYNC_EXECUTED,
      metadata: { provider: this.providerName },
    });

    return { synced: 42, errors: 0, duration: Date.now() - start };
  }

  async getMetrics(companyId: string): Promise<ProviderMetrics> {
    await this.getConnection(companyId); // verify access

    // ── Mock data: in production fetch from Stripe API ────────────────────
    return {
      revenue: 10_000_00,      // in cents
      expenses: 4_000_00,
      transactions: 284,
      activeSubscriptions: 48,
      mrr: 8_500_00,
      churnRate: 2.3,
      lastUpdated: new Date(),
    };
  }

  async executeAction(companyId: string, payload: ActionPayload): Promise<unknown> {
    await this.getConnection(companyId);

    // Route action to appropriate Stripe API call
    switch (payload.action) {
      case 'create_payment_intent':
        return { id: 'pi_mock_123', status: 'created', amount: payload.params?.amount };

      case 'list_customers':
        return { data: [], has_more: false, total_count: 0 };

      case 'get_balance':
        return { available: [{ amount: 6000000, currency: 'usd' }] };

      default:
        throw new Error(`Unknown Stripe action: ${payload.action}`);
    }
  }

  private async getConnection(companyId: string) {
    const connection = await this.prisma.integrationConnection.findUnique({
      where: { companyId_providerName: { companyId, providerName: this.providerName } },
    });

    if (!connection || connection.status !== IntegrationStatus.ACTIVE) {
      throw new NotFoundException(`Stripe integration not active for this company`);
    }

    return connection;
  }

  private simulateDelay(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
