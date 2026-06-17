import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional } from 'class-validator';

export class ConnectIntegrationDto {
  @ApiProperty({ example: 'acct_1234567890' })
  @IsString()
  accountId: string;

  @ApiProperty({ example: 'sk_live_...' })
  @IsString()
  accessToken: string;

  @ApiPropertyOptional()
  @IsOptional()
  metadata?: Record<string, unknown>;
}

export class ExecuteActionDto {
  @ApiProperty({ example: 'get_balance' })
  @IsString()
  action: string;

  @ApiPropertyOptional({ example: { amount: 5000 } })
  @IsOptional()
  params?: Record<string, unknown>;
}
