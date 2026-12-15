import { prisma } from '@/prisma/client';

// Liveness/readiness probe for container platforms (Docker healthcheck, Coolify, Dokploy).
// Public and skips the proxy's auth/admin redirects; reveals nothing beyond up/down.
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return Response.json({ status: 'ok' }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ status: 'error' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
