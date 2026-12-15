import { createHash, randomBytes } from 'crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ADMIN, TestUser } from './config';
import { ACTIONS, Client, formData } from './lib/client';
import { db } from './lib/db';
import { signIn } from './lib/fixtures';

// Zod runs checks in order: with .trim() after .min()/.regex(), the policy validated the
// padded value and the trimmed one was stored, e.g. "A1      " passed as an 8-character
// password with a special character (the spaces) and was saved as "A1".

interface FieldErrorsResult {
  errors?: Record<string, string[] | undefined>;
  success?: boolean;
  message?: string;
}

const PASSWORD = 'Tr1m!Passw0rd';

function user(name: string): TestUser {
  return { name, email: `${name.toLowerCase()}@security-e2e.test`, password: PASSWORD };
}

async function setRegistration(admin: Client, open: boolean): Promise<void> {
  await admin.action(ACTIONS.saveSettings, [undefined, formData(open ? { settings: 'allowReg' } : {})], { path: '/admin' });
}

async function signup(fields: Record<string, string>): Promise<FieldErrorsResult> {
  const { value } = await new Client().action<FieldErrorsResult>(ACTIONS.signup, [undefined, formData({ ...fields, terms: 'on' })], {
    path: '/register',
  });
  return value;
}

describe('password policies are checked on the trimmed value', () => {
  let admin: Client;
  const profileUser = user('TrimProfile');
  const resetUser = user('TrimReset');

  beforeAll(async () => {
    admin = await signIn(ADMIN);
    await setRegistration(admin, true);
    for (const u of [profileUser, resetUser]) {
      const res = await signup({ name: u.name, email: u.email, password: u.password });
      if (!res?.success) throw new Error(`Sign-up failed for ${u.email}: ${JSON.stringify(res)}`);
    }
  });

  afterAll(async () => {
    await setRegistration(admin, false);
  });

  it('signup rejects "A1" padded with spaces and creates no user', async () => {
    const email = 'padded-password@security-e2e.test';
    const res = await signup({ name: 'Padded', email, password: 'A1      ' });
    expect(res.success).toBe(false);
    expect(res.errors?.password?.length).toBeGreaterThan(0);
    expect(await db.user.findUnique({ where: { email } })).toBeNull();
  });

  it('profile password change rejects a whitespace-only password', async () => {
    const client = await signIn(profileUser);
    const { id } = await db.user.findUniqueOrThrow({ where: { email: profileUser.email } });
    await client.get(`/profile/${id}`);
    const res = await client.action<FieldErrorsResult>(
      ACTIONS.updatePassword,
      [undefined, formData({ id: String(id), current: PASSWORD, password: '   ', confirm: '   ' })],
      { params: { userId: id } },
    );
    expect(res.value.success).toBe(false);
    expect(res.value.errors?.password?.length).toBeGreaterThan(0);
    // The old password still works: no empty password was stored.
    await signIn(profileUser);
  });

  it('password reset rejects eight spaces', async () => {
    const token = randomBytes(32).toString('hex');
    await db.user.update({
      where: { email: resetUser.email },
      data: {
        passwordResetToken: createHash('sha256').update(token).digest('hex'),
        passwordResetExpires: new Date(Date.now() + 60 * 60 * 1000),
      },
    });
    const anonymous = new Client();
    await anonymous.get(`/login/reset/${token}`);
    const res = await anonymous.action<FieldErrorsResult>(
      ACTIONS.setPassword,
      [undefined, formData({ token, password: '        ', confirmPassword: '        ' })],
      { path: `/login/reset/${token}` },
    );
    expect(res.value.success).toBeUndefined();
    expect(res.value.errors?.password?.length).toBeGreaterThan(0);
    await signIn(resetUser);
  });
});
