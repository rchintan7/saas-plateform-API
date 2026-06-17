import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, MinLength, MaxLength, Matches } from 'class-validator';

export class CreateCompanyDto {
  @ApiProperty({ example: 'My Startup Inc.' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({ example: 'my-startup' })
  @IsOptional()
  @IsString()
  @Matches(/^[a-z0-9-]+$/, { message: 'Slug must be lowercase alphanumeric with hyphens' })
  @MaxLength(60)
  slug?: string;

  @ApiProperty({ example: 'org_clxxxxxxxxxxxxxxxx' })
  @IsString()
  organizationId: string;
}

export class UpdateCompanyDto {
  @ApiPropertyOptional({ example: 'Updated Company Name' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name?: string;
}
