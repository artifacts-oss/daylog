import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Page, { generateMetadata } from './page';

type LandingProps = {
  isLoggedIn: boolean;
  registrationAllowed: boolean;
  version: string;
  footer?: ReactNode;
};

const mocks = vi.hoisted(() => ({
  notFound: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
  connection: vi.fn(async () => undefined),
  getCurrentSession: vi.fn(),
  validateAllowRegistration: vi.fn(),
  LandingPage: vi.fn((props: LandingProps) => {
    void props;
    return null;
  }),
}));

vi.mock('next/navigation', () => ({ notFound: mocks.notFound }));
vi.mock('next/server', () => ({ connection: mocks.connection }));
vi.mock('next-intl/server', () => ({
  getTranslations: vi.fn(async () => (key: string) => key),
}));
vi.mock('@/app/login/lib/actions', () => ({ getCurrentSession: mocks.getCurrentSession }));
vi.mock('@/app/register/lib/actions', () => ({
  validateAllowRegistration: mocks.validateAllowRegistration,
}));
vi.mock('@/components/PageFooter', () => ({ default: () => null }));
vi.mock('./partials/LandingPage', () => ({ default: mocks.LandingPage }));

describe('Landing page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getCurrentSession.mockResolvedValue({ user: null, session: null });
    mocks.validateAllowRegistration.mockResolvedValue(true);
  });

  afterEach(() => {
    delete process.env.LANDING_PAGE_ENABLED;
  });

  it.each([undefined, 'false', 'TRUE'])('returns 404 when LANDING_PAGE_ENABLED is %s', async (value) => {
    if (value !== undefined) process.env.LANDING_PAGE_ENABLED = value;

    await expect(Page()).rejects.toThrow('NEXT_NOT_FOUND');
    expect(mocks.connection).toHaveBeenCalled();
    expect(mocks.getCurrentSession).not.toHaveBeenCalled();
  });

  it('renders for anonymous visitors when enabled', async () => {
    process.env.LANDING_PAGE_ENABLED = 'true';
    const element = await Page();

    expect(element.type).toBe(mocks.LandingPage);
    expect(element.props).toMatchObject({ isLoggedIn: false, registrationAllowed: true });
    expect(element.props.version).toMatch(/^\d+\.\d+\.\d+/);
  });

  it('flags signed-in users and survives a failing settings lookup', async () => {
    process.env.LANDING_PAGE_ENABLED = 'true';
    mocks.getCurrentSession.mockResolvedValue({ user: { id: 1 }, session: { id: 's' } });
    mocks.validateAllowRegistration.mockRejectedValue(new Error('db down'));
    const element = await Page();

    expect(element.props).toMatchObject({ isLoggedIn: true, registrationAllowed: false });
  });

  it('builds translated metadata', async () => {
    await expect(generateMetadata()).resolves.toEqual({
      title: 'metaTitle',
      description: 'metaDescription',
    });
  });
});
