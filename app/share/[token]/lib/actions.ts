'use server';

import { prisma } from '@/prisma/client';
import { shareAuthToken, verifyPassword } from '@/utils/crypto';
import { cookies } from 'next/headers';
import { SECURITY_CONFIG } from '@/config/security';

export async function verifySharePassword(token: string, password: string) {
  const share = await prisma.share.findUnique({
    where: { id: token },
  });

  if (!share || !share.password) {
    throw new Error('Share not found or not password protected');
  }

  const isValid = await verifyPassword(password, share.password);

  if (isValid) {
    const c = await cookies();
    c.set(`share_auth_${token}`, shareAuthToken(share.id, share.password), {
      httpOnly: true,
      secure: SECURITY_CONFIG.SESSION.COOKIE_SECURE,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24, // 24 hours
      path: '/',
    });
    return { success: true };
  }

  return { success: false, error: 'Invalid password' };
}
