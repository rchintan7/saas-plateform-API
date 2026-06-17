import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

/**
 * TenantMiddleware
 * Extracts tenant context (companyId) from various places:
 * 1. X-Company-ID header (for programmatic / AI access)
 * 2. Route param :companyId (auto-set by NestJS)
 *
 * The resolved companyId is attached to req.tenantId for downstream use.
 */
@Injectable()
export class TenantMiddleware implements NestMiddleware {
  use(req: Request & { tenantId?: string }, res: Response, next: NextFunction) {
    const headerCompanyId = req.headers['x-company-id'] as string;
    const paramCompanyId = req.params?.companyId;

    req.tenantId = paramCompanyId || headerCompanyId || undefined;

    // Propagate to response headers for client tracing
    if (req.tenantId) {
      res.setHeader('X-Tenant-ID', req.tenantId);
    }

    next();
  }
}
