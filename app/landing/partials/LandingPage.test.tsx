import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import messages from '@/messages/en.json';
import LandingPage from './LandingPage';
import { INSTALL_COMMANDS } from './InstallSnippet';
import { LANDING_PHOTOS } from '../lib/photos';
import { REPOSITORY_URL } from '@/lib/landing';

vi.mock('@/components/LocaleSwitcher', () => ({ default: () => null }));
vi.mock('@/components/NavThemeToggle', () => ({ default: () => null }));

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

function allHrefs() {
  return screen.getAllByRole('link').map((link) => link.getAttribute('href'));
}

describe('LandingPage', () => {
  beforeAll(() => {
    Object.assign(navigator, { clipboard: { writeText: vi.fn(async () => undefined) } });
    // framer-motion's whileInView needs it; jsdom has none.
    window.IntersectionObserver = class {
      readonly root = null;
      readonly rootMargin = '';
      readonly thresholds = [];
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    };
  });

  it('renders the hero, the showcase, every feature and the footer', () => {
    renderLanding();

    expect(
      screen.getByRole('heading', { level: 1, name: `${t.hero.title} ${t.hero.titleHighlight}` }),
    ).toBeInTheDocument();
    expect(screen.getByText('Apache-2.0 · v1.4.0')).toBeInTheDocument();
    [...Object.values(t.showcase.items), ...Object.values(t.features.items)].forEach(({ title }) => {
      expect(screen.getByRole('heading', { level: 3, name: title })).toBeInTheDocument();
    });
    // Dashboard preview and boards showcase card.
    expect(screen.getAllByText(t.preview.boardNames.journal)).toHaveLength(2);
    expect(screen.getAllByText('48 notes')).toHaveLength(2);
    expect(screen.getByText('Footer')).toBeInTheDocument();
  });

  it('links the hero and closing call to action to the install steps and the repository', () => {
    renderLanding();

    // Hero and closing call to action.
    screen.getAllByRole('link', { name: t.hero.installCta }).forEach((link) => {
      expect(link).toHaveAttribute('href', '#self-host');
    });
    expect(screen.getAllByRole('link', { name: t.hero.installCta })).toHaveLength(2);
    expect(screen.getByRole('link', { name: t.hero.githubCta })).toHaveAttribute('href', REPOSITORY_URL);
    expect(document.getElementById('self-host')).toBeInTheDocument();
  });

  it('points anonymous visitors to registration when it is allowed, without a sign-in link', () => {
    renderLanding();

    expect(hrefsOf(t.nav.getStarted).every((href) => href === '/register')).toBe(true);
    expect(allHrefs()).not.toContain('/login');
  });

  it('shows no account link to anonymous visitors when registration is closed', () => {
    renderLanding({ registrationAllowed: false });

    expect(screen.queryByRole('link', { name: t.nav.getStarted })).not.toBeInTheDocument();
    expect(allHrefs()).not.toContain('/login');
  });

  it('points signed-in users to the app', () => {
    renderLanding({ isLoggedIn: true });

    expect(hrefsOf(t.nav.openApp).every((href) => href === '/')).toBe(true);
    expect(allHrefs()).not.toContain('/login');
  });

  it('shows the Unsplash photos with photographer credits', () => {
    renderLanding();

    (['boards', 'editor', 'collaboration', 'encryption', 'selfHost'] as const).forEach((key) => {
      const image = screen.getByAltText(t.photos.alt[key]);
      // next/image may wrap the URL in its optimizer route outside the app config.
      expect(decodeURIComponent(image.getAttribute('src') ?? '')).toContain(LANDING_PHOTOS[key].src);
    });
    Object.values(LANDING_PHOTOS).forEach(({ author, username }) => {
      expect(screen.getByRole('link', { name: author })).toHaveAttribute(
        'href',
        `https://unsplash.com/@${username}?utm_source=daylog&utm_medium=referral`,
      );
    });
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
