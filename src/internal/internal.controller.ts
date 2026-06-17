import { Controller, Get, Post, Param, Body } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiParam, ApiResponse } from '@nestjs/swagger';
import { InternalService } from './internal.service';

/**
 * /internal — AI layer contract.
 * These endpoints are what the AI engine calls. They NEVER call providers directly.
 */
@ApiTags('Internal')
@ApiBearerAuth('access-token')
@Controller('internal/company/:id')
export class InternalController {
  constructor(private readonly internalService: InternalService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Aggregated financial summary across all integrations' })
  @ApiResponse({
    status: 200,
    description: 'Returns revenue, expenses, and profit',
    schema: {
      example: { revenue: 1000000, expenses: 400000, profit: 600000, currency: 'usd', unit: 'cents' },
    },
  })
  getSummary(@Param('id') id: string) {
    return this.internalService.getCompanySummary(id);
  }

  @Get('metrics')
  @ApiOperation({ summary: 'Per-provider metrics breakdown' })
  getMetrics(@Param('id') id: string) {
    return this.internalService.getCompanyMetrics(id);
  }

  @Get('connections')
  @ApiOperation({ summary: 'List all integration connections and their status' })
  getConnections(@Param('id') id: string) {
    return this.internalService.getCompanyConnections(id);
  }

  @Get('health')
  @ApiOperation({ summary: 'Overall health check for a company' })
  getHealth(@Param('id') id: string) {
    return this.internalService.getCompanyHealth(id);
  }

  @Post('actions')
  @ApiOperation({
    summary: 'Execute a provider action via the abstraction layer',
    description: 'The AI layer sends commands here. Never directly to Stripe/Plaid/etc.',
  })
  executeAction(
    @Param('id') id: string,
    @Body() body: { provider: string; action: string; params?: unknown },
  ) {
    return this.internalService.executeAction(id, body);
  }
}
