import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { IntegrationRegistry } from '../integrations/integration.registry';
import { IntegrationStatus } from '@prisma/client';

/**
 * InternalService — the abstraction layer the AI engine talks to.
 * The AI NEVER communicates with Stripe or any provider directly.
 * All data flows through here.
 */
@Injectable()
export class InternalService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly registry: IntegrationRegistry,
  ) {}

  // ── Summary: aggregated financial snapshot ────────────────────────────────
  async getCompanySummary(companyId: string) {
    await this.assertCompanyExists(companyId);

    // Aggregate from all active integrations
    const integrations = await this.prisma.integrationConnection.findMany({
      where: { companyId, status: IntegrationStatus.ACTIVE },
    });

    let totalRevenue = 0;
    let totalExpenses = 0;

    for (const integration of integrations) {
      try {
        const metrics = await this.registry.resolve(integration.providerName).getMetrics(companyId);
        totalRevenue += (metrics.revenue as number) ?? 0;
        totalExpenses += (metrics.expenses as number) ?? 0;
      } catch {
        // Provider unavailable — skip gracefully
      }
    }

    return {
      companyId,
      revenue: totalRevenue,
      expenses: totalExpenses,
      profit: totalRevenue - totalExpenses,
      currency: 'usd',
      unit: 'cents',
      generatedAt: new Date().toISOString(),
    };
  }

  // ── Metrics: per-provider breakdown ──────────────────────────────────────
  async getCompanyMetrics(companyId: string) {
    await this.assertCompanyExists(companyId);

    const integrations = await this.prisma.integrationConnection.findMany({
      where: { companyId },
    });

    const metricsMap: Record<string, unknown> = {};

    for (const integration of integrations) {
      if (integration.status !== IntegrationStatus.ACTIVE) {
        metricsMap[integration.providerName] = { status: integration.status };
        continue;
      }
      try {
        metricsMap[integration.providerName] = await this.registry
          .resolve(integration.providerName)
          .getMetrics(companyId);
      } catch (err) {
        metricsMap[integration.providerName] = { error: 'Provider unavailable' };
      }
    }

    return {
      companyId,
      metrics: metricsMap,
      generatedAt: new Date().toISOString(),
    };
  }

  // ── Connections: list all active integrations ──────────────────────────────
  async getCompanyConnections(companyId: string) {
    await this.assertCompanyExists(companyId);

    const connections = await this.prisma.integrationConnection.findMany({
      where: { companyId },
      select: {
        id: true,
        providerName: true,
        accountId: true,
        status: true,
        lastSyncAt: true,
        createdAt: true,
        metadata: true,
      },
    });

    return {
      companyId,
      connections,
      availableProviders: this.registry.list(),
    };
  }

  // ── Actions: route AI commands to the right provider ──────────────────────
  async executeAction(companyId: string, body: { provider: string; action: string; params?: unknown }) {
    await this.assertCompanyExists(companyId);

    const result = await this.registry
      .resolve(body.provider)
      .executeAction(companyId, { action: body.action, params: body.params as Record<string, unknown> });

    return {
      companyId,
      provider: body.provider,
      action: body.action,
      result,
      executedAt: new Date().toISOString(),
    };
  }

  // ── Health: quick status across all integrations ───────────────────────────
  async getCompanyHealth(companyId: string) {
    await this.assertCompanyExists(companyId);

    const company = await this.prisma.company.findUnique({
      where: { id: companyId },
      include: {
        _count: { select: { memberships: true, integrations: true } },
        integrations: { select: { providerName: true, status: true, lastSyncAt: true } },
      },
    });

    const activeIntegrations = company.integrations.filter(
      (i) => i.status === IntegrationStatus.ACTIVE,
    ).length;

    return {
      companyId,
      health: activeIntegrations > 0 ? 'healthy' : 'no_integrations',
      memberCount: company._count.memberships,
      integrationCount: company._count.integrations,
      activeIntegrations,
      integrations: company.integrations,
    };
  }

  private async assertCompanyExists(companyId: string) {
    const company = await this.prisma.company.findUnique({ where: { id: companyId } });
    if (!company) throw new NotFoundException('Company not found');
    return company;
  }
}
