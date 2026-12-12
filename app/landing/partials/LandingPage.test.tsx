import { act, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import messages from '@/messages/en.json';
import LandingPage from './LandingPage';
import { INSTALL_COMMANDS } from './InstallSnippet';

vi.mock('@/components/LocaleSwitcher', () => ({ default: () => null }));
vi.mock('@/components/NavThemeToggle', () => ({ default: () => null }));
vi.mock('framer-motion', () => ({
  MotionConfig: ({ children }: { children: ReactNode }) => children,
  motion: {
    div: ({ children, className }: { children: ReactNode; className?: string }) => (
      <div className={className}>{children}</div>
    ),
  },
}));

const t = messages.LandingPage;

function renderLanding(props: Partial<Parameters<typeof LandingPage>[0]> = {}) {
  return render(
    <LandingPage
      isLoggedIn={false}
      registrationAllowed={true}
      version="1.4.0"
      footer={<footer>Footer</footer>}
      {...props}
    />,
  );
}

function hrefsOf(name: string) {
  return screen.getAllByRole('link', { name }).map((link) => link.getAttribute('href'));
}

describe('LandingPage', () => {
  beforeAll(() => {
    Object.assign(navigator, { clipboard: { writeText: vi.fn(async () => undefined) } });
  });

  it('renders the hero, every feature and the footer', () => {
    renderLanding();

    expect(screen.getByRole('heading', { level: 1, name: t.hero.title })).toBeInTheDocument();
    expect(screen.getByText('Apache-2.0 · v1.4.0')).toBeInTheDocument();
    Object.values(t.features.items).forEach(({ title }) => {
      expect(screen.getByRole('heading', { level: 3, name: title })).toBeInTheDocument();
    });
    expect(screen.getByText(t.preview.boardNames.journal)).toBeInTheDocument();
    expect(screen.getByText('48 notes')).toBeInTheDocument();
    expect(screen.getByText('Footer')).toBeInTheDocument();
  });

  it('points anonymous visitors to registration when it is allowed', () => {
    renderLanding();

    expect(hrefsOf(t.nav.getStarted).every((href) => href === '/register')).toBe(true);
    expect(hrefsOf(t.nav.signIn)).toEqual(['/login']);
  });

  it('points anonymous visitors to sign in when registration is closed', () => {
    renderLanding({ registrationAllowed: false });

    expect(screen.queryByRole('link', { name: t.nav.getStarted })).not.toBeInTheDocument();
    expect(hrefsOf(t.nav.signIn).every((href) => href === '/login')).toBe(true);
  });

  it('points signed-in users to the app', () => {
    renderLanding({ isLoggedIn: true });

    expect(hrefsOf(t.nav.openApp).every((href) => href === '/')).toBe(true);
    expect(screen.queryByRole('link', { name: t.nav.signIn })).not.toBeInTheDocument();
  });

  it('copies the install commands', async () => {
    renderLanding();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: t.selfHost.copy }));
    });

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(INSTALL_COMMANDS.join('\n'));
    expect(screen.getByRole('button', { name: t.selfHost.copied })).toBeInTheDocument();
  });
});
