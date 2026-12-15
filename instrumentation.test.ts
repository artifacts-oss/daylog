import { afterEach, describe, expect, it, vi } from 'vitest';
import { register } from './instrumentation';

const mocks = vi.hoisted(() => ({ bootstrapAdminFromEnv: vi.fn(async () => 'disabled') }));

vi.mock('./lib/adminBootstrap', () => ({ bootstrapAdminFromEnv: mocks.bootstrapAdminFromEnv }));

describe('instrumentation register', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('bootstraps the env admin on the Node.js runtime', async () => {
    vi.stubEnv('NEXT_RUNTIME', 'nodejs');
    await register();
    expect(mocks.bootstrapAdminFromEnv).toHaveBeenCalledOnce();
  });

  it('skips the edge runtime', async () => {
    vi.stubEnv('NEXT_RUNTIME', 'edge');
    await register();
    expect(mocks.bootstrapAdminFromEnv).not.toHaveBeenCalled();
  });
});
