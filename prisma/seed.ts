import { PrismaClient, RoleType, IntegrationStatus, AuditAction } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // ── Organization ────────────────────────────────────────────────────────
  const org = await prisma.organization.upsert({
    where: { slug: 'acme-corp' },
    update: {},
    create: {
      name: 'Acme Corporation',
      slug: 'acme-corp',
      plan: 'pro',
    },
  });
  console.log(`✅ Organization: ${org.name}`);

  // ── Companies ────────────────────────────────────────────────────────────
  const company = await prisma.company.upsert({
    where: { slug_organizationId: { slug: 'acme-hq', organizationId: org.id } },
    update: {},
    create: {
      name: 'Acme HQ',
      slug: 'acme-hq',
      organizationId: org.id,
    },
  });

  const company2 = await prisma.company.upsert({
    where: { slug_organizationId: { slug: 'acme-west', organizationId: org.id } },
    update: {},
    create: {
      name: 'Acme West',
      slug: 'acme-west',
      organizationId: org.id,
    },
  });
  console.log(`✅ Companies: ${company.name}, ${company2.name}`);

  // ── Users ────────────────────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash('Password123!', 12);

  const ownerUser = await prisma.user.upsert({
    where: { email: 'owner@acme.com' },
    update: {},
    create: {
      email: 'owner@acme.com',
      passwordHash,
      firstName: 'Alice',
      lastName: 'Owner',
    },
  });

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@acme.com' },
    update: {},
    create: {
      email: 'admin@acme.com',
      passwordHash,
      firstName: 'Bob',
      lastName: 'Admin',
    },
  });

  const memberUser = await prisma.user.upsert({
    where: { email: 'member@acme.com' },
    update: {},
    create: {
      email: 'member@acme.com',
      passwordHash,
      firstName: 'Carol',
      lastName: 'Member',
    },
  });
  console.log(`✅ Users: ${ownerUser.email}, ${adminUser.email}, ${memberUser.email}`);

  // ── Memberships ──────────────────────────────────────────────────────────
  const ownerMembership = await prisma.membership.upsert({
    where: { userId_companyId: { userId: ownerUser.id, companyId: company.id } },
    update: {},
    create: {
      userId: ownerUser.id,
      companyId: company.id,
      role: RoleType.OWNER,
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

  await prisma.membership.upsert({
    where: { userId_companyId: { userId: adminUser.id, companyId: company.id } },
    update: {},
    create: {
      userId: adminUser.id,
      companyId: company.id,
      role: RoleType.ADMIN,
      permissions: {
        create: [
          { permission: 'company.read' },
          { permission: 'company.write' },
          { permission: 'finance.read' },
        ],
      },
    },
  });

  await prisma.membership.upsert({
    where: { userId_companyId: { userId: memberUser.id, companyId: company.id } },
    update: {},
    create: {
      userId: memberUser.id,
      companyId: company.id,
      role: RoleType.MEMBER,
      permissions: {
        create: [{ permission: 'company.read' }, { permission: 'finance.read' }],
      },
    },
  });
  console.log('✅ Memberships & permissions created');

  // ── Integration ──────────────────────────────────────────────────────────
  await prisma.integrationConnection.upsert({
    where: { companyId_providerName: { companyId: company.id, providerName: 'stripe' } },
    update: {},
    create: {
      companyId: company.id,
      providerName: 'stripe',
      accountId: 'acct_seed_demo',
      accessTokenEnc: 'enc::seed_placeholder',
      status: IntegrationStatus.ACTIVE,
      lastSyncAt: new Date(),
      metadata: { mode: 'live', country: 'US' },
    },
  });
  console.log('✅ Integration connection (Stripe) created');

  // ── Audit Log ────────────────────────────────────────────────────────────
  await prisma.auditLog.create({
    data: {
      userId: ownerUser.id,
      companyId: company.id,
      action: AuditAction.USER_CREATED,
      metadata: { seed: true },
    },
  });
  console.log('✅ Initial audit log entry created');

  console.log('\n🎉 Seeding complete!\n');
  console.log('Test credentials:');
  console.log('  owner@acme.com  / Password123!  (OWNER)');
  console.log('  admin@acme.com  / Password123!  (ADMIN)');
  console.log('  member@acme.com / Password123!  (MEMBER)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
