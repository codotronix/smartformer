import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/client';
import { LoginScreen } from './LoginScreen';

describe('LoginScreen', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('logs in with demo user quick-fill and handles signup password mismatch', async () => {
    const user = userEvent.setup();
    const onAuthenticated = vi.fn();
    const onToggleTheme = vi.fn();

    vi.spyOn(api, 'demoUsers').mockResolvedValueOnce([
      {
        id: 'u1',
        email: 'creator@smartformer.dev',
        name: 'Aarav Mehta',
        roleLabel: 'Form Creator',
      },
    ]);
    vi.spyOn(api, 'login').mockResolvedValueOnce({
      access_token: 'jwt-123',
      token_type: 'bearer',
      user: {
        id: 'u1',
        email: 'creator@smartformer.dev',
        name: 'Aarav Mehta',
        roleLabel: 'Form Creator',
      },
    });

    render(
      <LoginScreen
        theme="light"
        onToggleTheme={onToggleTheme}
        onAuthenticated={onAuthenticated}
      />,
    );

    // Quick-fill demo user & sign in
    await waitFor(() => {
      expect(screen.getByText('Aarav Mehta')).toBeInTheDocument();
    });
    await user.click(screen.getByText('Aarav Mehta'));
    const signInButtons = screen.getAllByRole('button', { name: /sign in$/i });
    await user.click(signInButtons[signInButtons.length - 1]);

    await waitFor(() => {
      expect(onAuthenticated).toHaveBeenCalledWith(
        expect.objectContaining({ email: 'creator@smartformer.dev' }),
      );
    });

    // Switch to Create account and verify password mismatch error
    await user.click(screen.getByRole('button', { name: /create account/i }));
    await user.type(screen.getByPlaceholderText('Jane Doe'), 'Test User');
    const emailInput = screen.getByPlaceholderText('you@example.com');
    await user.clear(emailInput);
    await user.type(emailInput, 't@e.com');
    const pwInputs = screen.getAllByPlaceholderText('••••••••');
    await user.clear(pwInputs[0]);
    await user.type(pwInputs[0], 'secret12');
    await user.type(pwInputs[1], 'different12');
    const createButtons = screen.getAllByRole('button', { name: /create account$/i });
    await user.click(createButtons[createButtons.length - 1]);

    expect(screen.getByText('Passwords do not match.')).toBeInTheDocument();

    // Theme toggle works
    await user.click(screen.getByRole('button', { name: /switch to dark mode/i }));
    expect(onToggleTheme).toHaveBeenCalledTimes(1);
  });
});
