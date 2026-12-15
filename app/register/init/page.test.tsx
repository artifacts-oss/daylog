import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Page from './page';

vi.mock('./partials/InitRegisterForm', () => ({
  default: vi.fn(({ requireSetupToken }: { requireSetupToken: boolean }) => (
    <div>InitRegisterForm token={String(requireSetupToken)}</div>
  )),
}));

describe('Page', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('should render InitRegisterForm', () => {
    vi.stubEnv('SETUP_TOKEN', '');
    render(Page());

    expect(screen.getByText('InitRegisterForm token=false')).toBeDefined();
  });

  it('asks for the setup token when SETUP_TOKEN is set', () => {
    vi.stubEnv('SETUP_TOKEN', 'abc');
    render(Page());

    expect(screen.getByText('InitRegisterForm token=true')).toBeDefined();
  });
});
