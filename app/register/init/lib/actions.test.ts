import { prismaMock } from '@/prisma/singleton';
import { revalidatePath } from 'next/cache';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { signupInit, validateAdminUserExists } from './actions';
import { InitFormState } from './definitions';
import { Prisma, User } from '@/prisma/generated/client';

const mocks = vi.hoisted(() => ({
  redirect: vi.fn(),
  revalidatePath: vi.fn(),
  hashPassword: vi.fn().mockReturnValue('hashedPassword'),
  isAdminBootstrapConfigured: vi.fn(() => false),
  bootstrapAdminFromEnv: vi.fn(),
}));

type TransactionCallback = (tx: Prisma.TransactionClient) => Promise<unknown>;

vi.mock('@/lib/adminBootstrap', () => ({
  isAdminBootstrapConfigured: mocks.isAdminBootstrapConfigured,
  bootstrapAdminFromEnv: mocks.bootstrapAdminFromEnv,
  // The real lock wraps a transaction; here the callback runs against the prisma mock.
  withFirstAdminLock: (fn: TransactionCallback) => fn(prismaMock),
}));

vi.mock('next/cache', () => ({
  revalidatePath: mocks.revalidatePath,
}));

vi.mock('@/utils/crypto', () => ({
  hashPassword: mocks.hashPassword,
}));

const admin = {
  role: 'admin',
  id: 1,
  name: null,
  email: '',
  password: '',
  secret: null,
  mfa: false,
  terms: '',
  sortBoardsBy: 'created_desc',
  sortNotesBy: 'created_desc',
} as User;

describe('validateAdminUserExists', () => {
  it('should return true if admin user exists', async () => {
    prismaMock.user.findFirst.mockResolvedValueOnce(admin);

    const result = await validateAdminUserExists();

    expect(result).toBe(true);
  });

  it('should return false if admin user not exists', async () => {
    prismaMock.user.findFirst.mockResolvedValueOnce(null);

    const result = await validateAdminUserExists();

    expect(result).toBe(false);
    expect(mocks.bootstrapAdminFromEnv).not.toHaveBeenCalled();
  });

  it.each([
    ['created', true],
    ['exists', true],
    ['invalid', false],
    ['error', false],
  ] as const)('bootstraps the env admin when none exists (%s -> %s)', async (outcome, expected) => {
    prismaMock.user.findFirst.mockResolvedValueOnce(null);
    mocks.isAdminBootstrapConfigured.mockReturnValueOnce(true);
    mocks.bootstrapAdminFromEnv.mockResolvedValueOnce(outcome);

    expect(await validateAdminUserExists()).toBe(expected);
    expect(mocks.bootstrapAdminFromEnv).toHaveBeenCalledOnce();
  });

  it('does not bootstrap when an admin already exists', async () => {
    prismaMock.user.findFirst.mockResolvedValueOnce(admin);
    mocks.isAdminBootstrapConfigured.mockReturnValueOnce(true);

    expect(await validateAdminUserExists()).toBe(true);
    expect(mocks.bootstrapAdminFromEnv).not.toHaveBeenCalled();
  });
});

describe('signupInit', () => {
  const securePassword = 'SecurePassword123#';

  beforeEach(() => {
    // Independent of a SETUP_TOKEN inherited from the environment; token tests override it.
    vi.stubEnv('SETUP_TOKEN', '');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  function validForm(setupToken?: string) {
    const formData = new FormData();
    formData.append('name', 'Admin');
    formData.append('email', 'admin@example.com');
    formData.append('password', securePassword);
    if (setupToken !== undefined) formData.append('setupToken', setupToken);
    return formData;
  }

  it('should return errors if form data is invalid', async () => {
    const formData = new FormData();
    formData.append('name', '');
    formData.append('email', 'invalid-email');
    formData.append('password', 'short');

    const state = {} as InitFormState;

    const result = await signupInit(state, formData);

    expect(result?.success).toBe(false);
    expect(result?.errors).toBeDefined();
  });

  it('should refuse once any admin exists, whatever the email', async () => {
    prismaMock.user.findFirst.mockResolvedValueOnce(admin);

    const result = await signupInit({} as InitFormState, validForm());

    expect(result?.success).toBe(false);
    expect(result?.message).toBe('Admin user already exists.');
    expect(prismaMock.user.findFirst).toHaveBeenCalledWith({ where: { role: 'admin' } });
    expect(prismaMock.user.create).not.toHaveBeenCalled();
  });

  it('refuses when another submission creates the admin first (re-check under the lock)', async () => {
    prismaMock.user.findFirst.mockResolvedValueOnce(null).mockResolvedValueOnce(admin);

    const result = await signupInit({} as InitFormState, validForm());

    expect(result?.success).toBe(false);
    expect(result?.message).toBe('Admin user already exists.');
    expect(prismaMock.user.create).not.toHaveBeenCalled();
  });

  it('rejects a password that only meets the policy with surrounding whitespace', async () => {
    const formData = validForm();
    formData.set('password', 'A1      ');

    const result = await signupInit({} as InitFormState, formData);

    expect(result?.success).toBe(false);
    expect(result?.errors?.password).toBeDefined();
    expect(prismaMock.user.create).not.toHaveBeenCalled();
  });

  it.each([undefined, '', 'wrong-token'])('rejects a missing or wrong setup token (%s)', async (token) => {
    vi.stubEnv('SETUP_TOKEN', 'expected-token');

    const result = await signupInit({} as InitFormState, validForm(token));

    expect(result?.success).toBe(false);
    expect(result?.errors).toEqual({ setupToken: ['The setup token is not valid.'] });
    expect(prismaMock.user.findFirst).not.toHaveBeenCalled();
    expect(prismaMock.user.create).not.toHaveBeenCalled();
  });

  it('creates the admin with the right setup token', async () => {
    vi.stubEnv('SETUP_TOKEN', 'expected-token');
    prismaMock.user.findFirst.mockResolvedValueOnce(null);

    const result = await signupInit({} as InitFormState, validForm(' expected-token '));

    expect(result?.success).toBe(true);
    expect(prismaMock.user.create).toHaveBeenCalledOnce();
  });

  it('should create a new admin user if valid data is provided', async () => {
    const formData = new FormData();
    formData.append('name', 'Admin');
    formData.append('email', 'admin@example.com');
    formData.append('password', securePassword);

    const state = {} as InitFormState;

    prismaMock.user.findFirst.mockResolvedValueOnce(null);

    const result = await signupInit(state, formData);

    expect(result?.success).toBe(true);
    expect(prismaMock.user.create).toHaveBeenCalledWith({
      data: {
        name: 'Admin',
        email: 'admin@example.com',
        password: 'hashedPassword',
        terms: 'accept',
        role: 'admin',
      },
    });
    expect(revalidatePath).toHaveBeenCalledWith('/login', 'layout');
  });

  it('should return an error message if an exception occurs', async () => {
    const formData = new FormData();
    formData.append('name', 'Admin');
    formData.append('email', 'admin@example.com');
    formData.append('password', securePassword);

    const state = {} as InitFormState;

    prismaMock.user.findFirst.mockRejectedValueOnce(
      new Error('Database error')
    );

    const result = await signupInit(state, formData);

    expect(result?.success).toBe(false);
    expect(result?.message).toBe(
      'An error occurred while creating your admin account.'
    );
  });
});
