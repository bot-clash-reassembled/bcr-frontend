import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Login } from '../src/Login';

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));

vi.mock('react-router-dom', () => ({ useNavigate: () => navigate }));

describe('Login', () => {
  const updateCurrentUser = vi.fn();
  const resetCurrentUser = vi.fn();
  const githubUrl = 'https://github.com/login/oauth/authorize?client_id=example';

  beforeEach(() => {
    vi.useFakeTimers();
    navigate.mockReset();
    updateCurrentUser.mockReset();
    resetCurrentUser.mockReset();
    vi.spyOn(console, 'info').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    window.Telegram = undefined;
  });

  const renderLogin = (currentUserInitialized = true) => render(
    <Login
      currentUserInitialized={currentUserInitialized}
      updateCurrentUser={updateCurrentUser}
      resetCurrentUser={resetCurrentUser}
    />,
  );

  const finishUserCheck = async () => {
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
  };

  it('loads the GitHub URL for an unauthenticated user and opens it in the same window', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 401 })
      .mockResolvedValueOnce({ json: async () => ({ telegram_bot_id: '123', github_authorize_url: githubUrl }) });
    vi.stubGlobal('fetch', fetchMock);
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    const telegramAuth = vi.fn();
    window.Telegram = { Login: { auth: telegramAuth } };

    renderLogin();
    await finishUserCheck();

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(['/api/v1/auth/me', '/api/v1/config']);
    expect(resetCurrentUser).toHaveBeenCalledOnce();
    expect(updateCurrentUser).not.toHaveBeenCalled();
    const githubButton = screen.getByRole('button', { name: 'Sign In with GitHub' });
    expect(githubButton).toBeEnabled();
    fireEvent.click(githubButton);
    expect(open).toHaveBeenCalledExactlyOnceWith(githubUrl, '_self');

    fireEvent.click(screen.getByRole('button', { name: 'Sign In with Telegram' }));
    expect(telegramAuth).toHaveBeenCalledExactlyOnceWith({ client_id: '123' }, window.onTelegramAuth);
  });

  it.each([undefined, null, ''])('disables GitHub sign-in when the URL is %s', async (url) => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 401 })
      .mockResolvedValueOnce({ json: async () => ({ github_authorize_url: url }) }));
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);

    renderLogin();
    await finishUserCheck();

    const button = screen.getByRole('button', { name: 'Sign In with GitHub' });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(open).not.toHaveBeenCalled();
  });

  it('keeps GitHub sign-in disabled when configuration fails to load', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 401 })
      .mockRejectedValueOnce(new Error('network error')));

    renderLogin();
    await finishUserCheck();

    expect(screen.getByRole('button', { name: 'Sign In with GitHub' })).toBeDisabled();
    expect(console.error).toHaveBeenCalledWith('Error fetching config:', expect.any(Error));
  });

  it('redirects an authenticated user without fetching login configuration', async () => {
    const user = { id: 1, username: 'octocat' };
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => user });
    vi.stubGlobal('fetch', fetchMock);

    renderLogin();
    await finishUserCheck();

    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock).toHaveBeenCalledWith('/api/v1/auth/me');
    expect(updateCurrentUser).toHaveBeenCalledExactlyOnceWith(user);
    expect(resetCurrentUser).not.toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledExactlyOnceWith('/');
  });

  it('waits for current user initialization before checking authentication', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ id: 1 }) });
    vi.stubGlobal('fetch', fetchMock);

    const { rerender } = renderLogin(false);
    await finishUserCheck();
    expect(fetchMock).not.toHaveBeenCalled();

    rerender(<Login currentUserInitialized updateCurrentUser={updateCurrentUser} resetCurrentUser={resetCurrentUser} />);
    await finishUserCheck();
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith('/api/v1/auth/me');
  });
});