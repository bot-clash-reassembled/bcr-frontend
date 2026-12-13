import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { UserInfo } from '../src/UserInfo';

describe('UserInfo', () => {
  const user = { id: 1, full_name: 'Test User', telegram_id: '123', telegram_username: 'telegram-name' };

  it('prefers the new username over the Telegram username', () => {
    const currentUser = { ...user, username: 'github-name' };
    render(<UserInfo currentUser={currentUser} resetCurrentUser={vi.fn()} />);

    expect(screen.getByText('github-name')).toBeInTheDocument();
    expect(screen.queryByText('telegram-name')).not.toBeInTheDocument();
  });

  it.each([undefined, ''])('falls back to the Telegram username when username is %s', (username) => {
    const currentUser = { ...user, username };
    render(<UserInfo currentUser={currentUser} resetCurrentUser={vi.fn()} />);

    expect(screen.getByText('telegram-name')).toBeInTheDocument();
  });
});