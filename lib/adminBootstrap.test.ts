import { Prisma, User } from '@/prisma/generated/client';
import { prismaMock } from '@/prisma/singleton';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootstrapAdminFromEnv, isAdminBootstrapConfigured } from './adminBootstrap';

const mocks = vi.hoisted(() => ({
  hashPassword: vi.fn(async () => 'hashedPassword'),
}));

vi.mock('@/utils/crypto', () => ({ hashPassword: mocks.hashPassword }));

const PASSWORD = 'S3cure!Passw0rd';

describe('adminBootstrap', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'info').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  function stubCredentials(email = 'owner@example.com', password = PASSWORD, name?: string) {
    vi.stubEnv('ADMIN_EMAIL', email);
    vi.stubEnv('ADMIN_PASSWORD', password);
    if (name !== undefined) vi.stubEnv('ADMIN_NAME', name);
  }

  it('is disabled without ADMIN_EMAIL and ADMIN_PASSWORD', async () => {
    vi.stubEnv('ADMIN_EMAIL', '');
    vi.stubEnv('ADMIN_PASSWORD', '');

    expect(isAdminBootstrapConfigured()).toBe(false);
    expect(await bootstrapAdminFromEnv()).toBe('disabled');
    expect(prismaMock.user.findFirst).not.toHaveBeenCalled();
  });

  it.each([
    ['owner@example.com', ''],
    ['', PASSWORD],
  ])('reports incomplete credentials (email=%j)', async (email, password) => {
    vi.stubEnv('ADMIN_EMAIL', email);
    vi.stubEnv('ADMIN_PASSWORD', password);

    expect(isAdminBootstrapConfigured()).toBe(true);
    expect(await bootstrapAdminFromEnv()).toBe('invalid');
    expect(prismaMock.user.create).not.toHaveBeenCalled();
  });

  it('does nothing once an admin exists', async () => {
    stubCredentials();
    prismaMock.user.findFirst.mockResolvedValueOnce({ id: 1, role: 'admin' } as User);

    expect(await bootstrapAdminFromEnv()).toBe('exists');
    expect(prismaMock.user.create).not.toHaveBeenCalled();
  });

  it('creates the admin with a hashed password and the default name', async () => {
    stubCredentials(' owner@example.com ');
    prismaMock.user.findFirst.mockResolvedValueOnce(null);
    prismaMock.user.findUnique.mockResolvedValueOnce(null);

    expect(await bootstrapAdminFromEnv()).toBe('created');
    expect(mocks.hashPassword).toHaveBeenCalledWith(PASSWORD);
    expect(prismaMock.user.create).toHaveBeenCalledWith({
      data: {
        name: 'Admin',
        email: 'owner@example.com',
        password: 'hashedPassword',
        terms: 'accept',
        role: 'admin',
      },
    });
  });

  it('uses ADMIN_NAME when set', async () => {
    stubCredentials('owner@example.com', PASSWORD, 'Jane');
    prismaMock.user.findFirst.mockResolvedValueOnce(null);
    prismaMock.user.findUnique.mockResolvedValueOnce(null);

    await bootstrapAdminFromEnv();

    expect(prismaMock.user.create.mock.calls[0][0].data.name).toBe('Jane');
  });

  it('rejects credentials that break the password policy without logging them', async () => {
    stubCredentials('not-an-email', 'weakpass');
    prismaMock.user.findFirst.mockResolvedValueOnce(null);

    expect(await bootstrapAdminFromEnv()).toBe('invalid');
    expect(prismaMock.user.create).not.toHaveBeenCalled();
    const logged = vi.mocked(console.error).mock.calls.flat().join(' ');
    expect(logged).toContain('ADMIN_EMAIL');
    expect(logged).toContain('ADMIN_PASSWORD');
    expect(logged).not.toContain('weakpass');
    expect(logged).not.toContain('not-an-email');
  });

  it('does not promote an existing non-admin user', async () => {
    stubCredentials();
    prismaMock.user.findFirst.mockResolvedValueOnce(null);
    prismaMock.user.findUnique.mockResolvedValueOnce({ id: 2, role: 'user' } as User);

    expect(await bootstrapAdminFromEnv()).toBe('conflict');
    expect(prismaMock.user.create).not.toHaveBeenCalled();
    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });

  it('treats a unique-constraint race as an existing admin', async () => {
    stubCredentials();
    prismaMock.user.findFirst.mockResolvedValueOnce(null);
    prismaMock.user.findUnique.mockResolvedValueOnce(null);
    prismaMock.user.create.mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', { code: 'P2002', clientVersion: 'test' }),
    );

    expect(await bootstrapAdminFromEnv()).toBe('exists');
  });

  it('reports other database errors', async () => {
    stubCredentials();
    prismaMock.user.findFirst.mockRejectedValueOnce(new Error('connection refused'));

    expect(await bootstrapAdminFromEnv()).toBe('error');
  });

  it('shares one run between concurrent calls', async () => {
    stubCredentials();
    prismaMock.user.findFirst.mockResolvedValueOnce(null);
    prismaMock.user.findUnique.mockResolvedValueOnce(null);

    const results = await Promise.all([bootstrapAdminFromEnv(), bootstrapAdminFromEnv()]);

    expect(results).toEqual(['created', 'created']);
    expect(prismaMock.user.create).toHaveBeenCalledOnce();
  });
});
