import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { IntegrationsService } from './integrations.service';
import { ConnectIntegrationDto, ExecuteActionDto } from './dto/integration.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { RequirePermissions } from '../common/decorators/permissions.decorator';

@ApiTags('Integrations')
@ApiBearerAuth('access-token')
@UseGuards(PermissionsGuard)
@Controller('companies/:companyId/integrations')
export class IntegrationsController {
  constructor(private readonly service: IntegrationsService) {}

  @Get()
  @ApiOperation({ summary: 'List available integration providers' })
  listProviders() {
    return this.service.listProviders();
  }

  @Post(':provider/connect')
  @RequirePermissions('integrations.manage')
  @ApiOperation({ summary: 'Connect a provider (e.g. stripe)' })
  @ApiParam({ name: 'provider', example: 'stripe' })
  connect(
    @Param('companyId') companyId: string,
    @Param('provider') provider: string,
    @Body() dto: ConnectIntegrationDto,
  ) {
    return this.service.connect(provider, companyId, dto);
  }

  @Delete(':provider/disconnect')
  @RequirePermissions('integrations.manage')
  @ApiOperation({ summary: 'Disconnect a provider' })
  disconnect(
    @Param('companyId') companyId: string,
    @Param('provider') provider: string,
  ) {
    return this.service.disconnect(provider, companyId);
  }

  @Post(':provider/sync')
  @RequirePermissions('integrations.manage')
  @ApiOperation({ summary: 'Trigger a manual data sync' })
  sync(
    @Param('companyId') companyId: string,
    @Param('provider') provider: string,
  ) {
    return this.service.sync(provider, companyId);
  }

  @Get(':provider/metrics')
  @RequirePermissions('finance.read')
  @ApiOperation({ summary: 'Get financial metrics from provider' })
  getMetrics(
    @Param('companyId') companyId: string,
    @Param('provider') provider: string,
  ) {
    return this.service.getMetrics(provider, companyId);
  }

  @Post(':provider/actions')
  @RequirePermissions('integrations.manage')
  @ApiOperation({ summary: 'Execute a provider action (used by AI layer)' })
  executeAction(
    @Param('companyId') companyId: string,
    @Param('provider') provider: string,
    @Body() dto: ExecuteActionDto,
  ) {
    return this.service.executeAction(provider, companyId, dto);
  }
}
