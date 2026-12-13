import { prismaMock } from '@/prisma/singleton';
import { describe, expect, it } from 'vitest';
import { GET } from './route';

describe('GET /api/v1/health', () => {
  it('reports ok when the database answers', async () => {
    prismaMock.$queryRaw.mockResolvedValueOnce([{ '?column?': 1 }]);

    const res = await GET();

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'ok' });
    expect(res.headers.get('Cache-Control')).toBe('no-store');
  });

  it('returns 503 without details when the database is down', async () => {
    prismaMock.$queryRaw.mockRejectedValueOnce(new Error('ECONNREFUSED 10.0.0.5:5432'));

    const res = await GET();

    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ status: 'error' });
  });
});
