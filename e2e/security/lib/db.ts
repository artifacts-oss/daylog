import { PrismaClient } from '@/prisma/generated/client';
import { DATABASE_URL } from '../config';

// Direct DB access to plant rows the app no longer lets clients create (legacy data
// written before a fix), and to assert on state the HTTP API does not expose.
export const db = new PrismaClient({ datasourceUrl: DATABASE_URL });
