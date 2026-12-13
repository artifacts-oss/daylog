import { beforeAll, describe, expect, it } from 'vitest';
import { ADMIN, ATTACKER } from './config';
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
    it.each([
      ['no token', undefined],
      ['a wrong token', 'guessed-token'],
    ])('rejects %s', async (_label, setupToken) => {
      const admins = await db.user.findMany({ where: { role: 'admin' }, select: { id: true } });
      await db.user.updateMany({ where: { role: 'admin' }, data: { role: 'user' } });
      try {
        const res = await new Client().action<{ success: boolean; errors?: { setupToken?: string[] } }>(
          ACTIONS.signupInit,
          [undefined, formData({ name: 'Squatter', email: 'squatter@security-e2e.test', password: 'Squ4tter!Passw0rd', ...(setupToken ? { setupToken } : {}) })],
          { path: '/register/init' },
        );
        expect(res.value.success).toBe(false);
        expect(res.value.errors?.setupToken).toBeDefined();
        expect(await db.user.count({ where: { role: 'admin' } })).toBe(0);
      } finally {
        await db.user.deleteMany({ where: { email: 'squatter@security-e2e.test' } });
        await db.user.updateMany({ where: { id: { in: admins.map((a) => a.id) } }, data: { role: 'admin' } });
      }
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
