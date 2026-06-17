import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuditAction } from '@prisma/client';
import { Prisma } from '@prisma/client';

export interface AuditLogPayload {
  userId?: string;
  companyId?: string;
  action: AuditAction;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  async log(payload: AuditLogPayload): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          userId: payload.userId ?? null,
          companyId: payload.companyId ?? null,
          action: payload.action,
          metadata: (payload.metadata ?? {}) as Prisma.InputJsonValue,
          ipAddress: payload.ipAddress ?? null,
          userAgent: payload.userAgent ?? null,
        },
      });
    } catch (err) {
      // Audit logging must never crash the main flow
      this.logger.error(`Failed to write audit log: ${err.message}`, err.stack);
    }
  }

  async findAll(filters: { userId?: string; companyId?: string; limit?: number; offset?: number }) {
    const { userId, companyId, limit = 50, offset = 0 } = filters;

    const [logs, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where: {
          ...(userId ? { userId } : {}),
          ...(companyId ? { companyId } : {}),
        },
        include: {
          user: { select: { id: true, email: true, firstName: true, lastName: true } },
          company: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      this.prisma.auditLog.count({
        where: {
          ...(userId ? { userId } : {}),
          ...(companyId ? { companyId } : {}),
        },
      }),
    ]);

    return { logs, total, limit, offset };
  }
}
