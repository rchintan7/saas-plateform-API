import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateCompanyDto, UpdateCompanyDto } from './dto/company.dto';
import { AuditAction } from '@prisma/client';

@Injectable()
export class CompanyService {
  private readonly logger = new Logger(CompanyService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  // ── List companies for current user ────────────────────────────────────────
  async findAll(userId: string) {
    return this.prisma.company.findMany({
      where: {
        memberships: { some: { userId, isActive: true } },
      },
      include: {
        organization: { select: { id: true, name: true, slug: true } },
        _count: { select: { memberships: true, integrations: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ── Get single company (tenant-isolated) ───────────────────────────────────
  async findOne(id: string, userId: string) {
    const company = await this.prisma.company.findFirst({
      where: {
        id,
        memberships: { some: { userId, isActive: true } },
      },
      include: {
        organization: { select: { id: true, name: true, slug: true } },
        memberships: {
          include: {
            user: { select: { id: true, email: true, firstName: true, lastName: true } },
            permissions: { select: { permission: true } },
          },
        },
        integrations: {
          select: {
            id: true,
            providerName: true,
            status: true,
            lastSyncAt: true,
            accountId: true,
          },
        },
      },
    });

    if (!company) throw new NotFoundException('Company not found');
    return company;
  }

  // ── Create company ─────────────────────────────────────────────────────────
  async create(dto: CreateCompanyDto, userId: string) {
    const slug = dto.slug ?? this.generateSlug(dto.name);

    const existing = await this.prisma.company.findUnique({
      where: { slug_organizationId: { slug, organizationId: dto.organizationId } },
    });
    if (existing) throw new ConflictException('Company with this slug already exists');

    const company = await this.prisma.$transaction(async (tx) => {
      const newCompany = await tx.company.create({
        data: {
          name: dto.name,
          slug,
          organizationId: dto.organizationId,
        },
      });

      // Creator becomes OWNER automatically
      await tx.membership.create({
        data: {
          userId,
          companyId: newCompany.id,
          role: 'OWNER',
          permissions: {
            create: [
              { permission: 'company.read' },
              { permission: 'company.write' },
              { permission: 'finance.read' },
              { permission: 'finance.write' },
              { permission: 'integrations.manage' },
            ],
          },
        },
      });

      return newCompany;
    });

    await this.auditService.log({
      userId,
      companyId: company.id,
      action: AuditAction.COMPANY_CREATED,
      metadata: { name: company.name, slug: company.slug },
    });

    this.logger.log(`Company created: ${company.name} by user ${userId}`);
    return company;
  }

  // ── Update company ─────────────────────────────────────────────────────────
  async update(id: string, dto: UpdateCompanyDto, userId: string) {
    // Verify user is a member
    const membership = await this.prisma.membership.findUnique({
      where: { userId_companyId: { userId, companyId: id } },
    });
    if (!membership) throw new ForbiddenException('Access denied');

    const company = await this.prisma.company.update({
      where: { id },
      data: dto,
    });

    await this.auditService.log({
      userId,
      companyId: id,
      action: AuditAction.COMPANY_UPDATED,
      metadata: { updates: dto },
    });

    return company;
  }

  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .substring(0, 60);
  }
}
