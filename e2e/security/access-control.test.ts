import { beforeAll, describe, expect, it } from 'vitest';
import { ADMIN, ATTACKER, SETUP_TOKEN } from './config';
import { ACTIONS, Client, formData } from './lib/client';
import { db } from './lib/db';
import { ShareResult, createBoard, createNote, signIn } from './lib/fixtures';

describe('access control on exported server actions', () => {
  it.each(['/register/init', '/login'])('anonymous signupInit posted to %s cannot create another admin', async (path) => {
    const before = await db.user.count({ where: { role: 'admin' } });
    await new Client().action(
      ACTIONS.signupInit,
      [undefined, formData({ name: 'Evil', email: `evil${path.replace(/\W/g, '-')}@security-e2e.test`, password: 'Ev1l!Passw0rd' })],
      // Rejected requests may get a proxy redirect or an error page instead of a Flight payload.
      { path, allowNonFlight: true },
    );
    expect(await db.user.count({ where: { role: 'admin' } })).toBe(before);
  });

  // A fresh deployment is public before its owner creates the first admin: with SETUP_TOKEN set,
  // signupInit must not let anyone without the token claim the instance.
  describe('signupInit on an instance without admin', () => {
    const SQUATTER = 'squatter@security-e2e.test';

    // Demotes the seeded admins for the duration of fn, then restores them.
    async function withoutAdmins(fn: () => Promise<void>): Promise<void> {
      const admins = await db.user.findMany({ where: { role: 'admin' }, select: { id: true } });
      await db.user.updateMany({ where: { role: 'admin' }, data: { role: 'user' } });
      try {
        await fn();
      } finally {
        await db.user.deleteMany({ where: { email: SQUATTER } });
        await db.user.updateMany({ where: { id: { in: admins.map((a) => a.id) } }, data: { role: 'admin' } });
      }
    }

    function claim(fields: Record<string, string>) {
      return new Client().action<{ success: boolean; errors?: { setupToken?: string[]; password?: string[] } }>(
        ACTIONS.signupInit,
        [undefined, formData({ name: 'Squatter', email: SQUATTER, password: 'Squ4tter!Passw0rd', ...fields })],
        { path: '/register/init' },
      );
    }

    it.each([
      ['no token', {}],
      ['a wrong token', { setupToken: 'guessed-token' }],
    ])('rejects %s', async (_label, fields) => {
      await withoutAdmins(async () => {
        const res = await claim(fields);
        expect(res.value.success).toBe(false);
        expect(res.value.errors?.setupToken).toBeDefined();
        expect(await db.user.count({ where: { role: 'admin' } })).toBe(0);
      });
    });

    // The password policy ran before trimming: "A1" padded with spaces passed and was stored as "A1".
    it('rejects a password that only meets the policy with surrounding whitespace', async () => {
      await withoutAdmins(async () => {
        const res = await claim({ setupToken: SETUP_TOKEN, password: 'A1      ' });
        expect(res.value.success).toBe(false);
        expect(res.value.errors?.password).toBeDefined();
        expect(await db.user.count({ where: { role: 'admin' } })).toBe(0);
      });
    });
  });

  // Any signed-in user could call getEntityPublicShare with another user's note id and
  // obtain its public link token.
  describe('getEntityPublicShare', () => {
    let victim: Client;
    let noteId: number;
    let token: string;

    beforeAll(async () => {
      victim = await signIn(ADMIN);
      const boardId = await createBoard(victim, { title: 'Public board' });
      noteId = await createNote(victim, boardId, 'Public note', 'x');
      const share = await victim.action<ShareResult>(ACTIONS.createShare, [{ entityType: 'NOTE', entityId: noteId, scope: 'PUBLIC' }], {
        path: '/shared',
      });
      token = share.value.id;
    });

    it("does not reveal another user's public link token", async () => {
      const attacker = await signIn(ATTACKER);
      const res = await attacker.action<{ id: string } | null>(ACTIONS.getEntityPublicShare, ['NOTE', noteId], { path: '/shared' });
      expect(res.value).toBeNull();
    });

    it('returns the token to the owner', async () => {
      const res = await victim.action<{ id: string } | null>(ACTIONS.getEntityPublicShare, ['NOTE', noteId], { path: '/shared' });
      expect(res.value?.id).toBe(token);
    });
  });
});
