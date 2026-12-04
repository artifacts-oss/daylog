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
