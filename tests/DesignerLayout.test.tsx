import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';

vi.mock('../src/hooks', () => ({
  useCurrentUser: () => ({
    currentUser: { id: 1 },
    currentUserInitialized: true,
    updateCurrentUser: vi.fn(),
    resetCurrentUser: vi.fn(),
  }),
}));

vi.mock('../src/Designer', () => ({ default: () => null }));
vi.mock('../src/BattleSimulator', () => ({ default: () => null }));
vi.mock('../src/Dashboard', () => ({ Dashboard: () => null }));
vi.mock('../src/BattleList', () => ({ BattleList: () => null }));
vi.mock('../src/Login', () => ({ Login: () => null }));
vi.mock('../src/Init', () => ({ Init: () => null }));
vi.mock('../src/UserInfo', () => ({ UserInfo: () => null }));

describe('Designer page layout', () => {
  beforeEach(() => {
    window.history.replaceState({}, '', '/designer');
  });

  it('constrains the Designer shell to the viewport and allows its content to shrink', () => {
    const { container } = render(<App />);
    const shell = container.firstElementChild;
    const routeContent = shell?.children[1];

    expect(shell).toHaveClass('h-screen', 'overflow-hidden');
    expect(routeContent).toHaveClass('min-h-0');
  });

  it('preserves page-height behavior on other routes', () => {
    window.history.replaceState({}, '', '/dashboard');
    const { container } = render(<App />);
    const shell = container.firstElementChild;
    const routeContent = shell?.children[1];

    expect(shell).toHaveClass('min-h-screen');
    expect(shell).not.toHaveClass('h-screen', 'overflow-hidden');
    expect(routeContent).not.toHaveClass('min-h-0');
  });
});