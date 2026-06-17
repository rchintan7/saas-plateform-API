import { Controller, Post, Get, Param } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JobsService } from './jobs.service';

@ApiTags('Jobs')
@ApiBearerAuth('access-token')
@Controller('jobs')
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Get queue statistics' })
  getStats() {
    return this.jobsService.getQueueStats();
  }

  @Post('sync-company/:companyId')
  @ApiOperation({ summary: 'Manually trigger company sync job' })
  syncCompany(@Param('companyId') companyId: string) {
    return this.jobsService.enqueueSyncCompany(companyId);
  }

  @Post('sync-stripe/:companyId')
  @ApiOperation({ summary: 'Manually trigger Stripe sync job' })
  syncStripe(@Param('companyId') companyId: string) {
    return this.jobsService.enqueueSyncStripe(companyId);
  }

  @Post('refresh-tokens')
  @ApiOperation({ summary: 'Manually trigger provider token refresh' })
  refreshTokens() {
    return this.jobsService.enqueueRefreshTokens();
  }
}
