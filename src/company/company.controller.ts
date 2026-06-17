import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { CompanyService } from './company.service';
import { CreateCompanyDto, UpdateCompanyDto } from './dto/company.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { RequirePermissions } from '../common/decorators/permissions.decorator';

@ApiTags('Companies')
@ApiBearerAuth('access-token')
@Controller('companies')
export class CompanyController {
  constructor(private readonly companyService: CompanyService) {}

  @Get()
  @ApiOperation({ summary: 'List all companies for current user (tenant-isolated)' })
  @ApiResponse({ status: 200, description: 'Returns companies the user is a member of' })
  findAll(@CurrentUser('id') userId: string) {
    return this.companyService.findAll(userId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new company' })
  @ApiResponse({ status: 201, description: 'Company created, creator assigned OWNER role' })
  create(@Body() dto: CreateCompanyDto, @CurrentUser('id') userId: string) {
    return this.companyService.create(dto, userId);
  }

  @Get(':companyId')
  @UseGuards(PermissionsGuard)
  @RequirePermissions('company.read')
  @ApiOperation({ summary: 'Get company details (requires company.read permission)' })
  findOne(@Param('companyId') companyId: string, @CurrentUser('id') userId: string) {
    return this.companyService.findOne(companyId, userId);
  }

  @Put(':companyId')
  @UseGuards(PermissionsGuard)
  @RequirePermissions('company.write')
  @ApiOperation({ summary: 'Update company (requires company.write permission)' })
  update(
    @Param('companyId') companyId: string,
    @Body() dto: UpdateCompanyDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.companyService.update(companyId, dto, userId);
  }
}
