import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/client';
import { AboutPage } from './AboutPage';
import { HeroDemo } from './HeroDemo';
import { HomePage } from './HomePage';
import { SettingsPage } from './SettingsPage';
import { WorkflowVisualizer } from './WorkflowVisualizer';

describe('Pages and Visualizers', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders HomePage with counts, HeroDemo controls, and navigation callbacks', async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();

    render(
      <HomePage
        user={{ id: 'u1', email: 'a@b.com', name: 'Priya Nair' }}
        counts={{
          publicForms: 2,
          privateForms: 1,
          myForms: 3,
          pendingActions: 1,
          mySubmissions: 4,
        }}
        onNavigate={onNavigate}
      />,
    );

    expect(screen.getByText(/welcome back, priya/i)).toBeInTheDocument();
    expect(screen.getByText('1 waiting')).toBeInTheDocument();
    expect(screen.getByText('2 available')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /build with smarty/i }));
    expect(onNavigate).toHaveBeenCalledWith('create');

    await user.click(screen.getByRole('button', { name: /about smartformer/i }));
    expect(onNavigate).toHaveBeenCalledWith('about');
  });

  it('renders HeroDemo and allows pausing and jumping scenes', async () => {
    const user = userEvent.setup();
    render(<HeroDemo />);

    await user.click(screen.getByRole('button', { name: /demo step 4/i }));
    expect(screen.getByText('Ready')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /pause demo/i }));
    expect(screen.getByRole('button', { name: /play demo/i })).toBeInTheDocument();
  });

  it('renders AboutPage and triggers navigation CTAs', async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    render(<AboutPage onNavigate={onNavigate} />);

    expect(screen.getByText('About SmartFormer')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /browse public forms/i }));
    expect(onNavigate).toHaveBeenCalledWith('public');
  });

  it('renders WorkflowVisualizer empty and populated states', () => {
    const { rerender } = render(
      <WorkflowVisualizer
        form={{
          id: 'f1',
          title: 'F',
          pages: [],
          workflow: [],
          status: 'draft',
          privacy: 'public',
          allowedUsers: [],
        }}
      />,
    );
    expect(screen.getByText(/no approval workflow configured/i)).toBeInTheDocument();

    rerender(
      <WorkflowVisualizer
        form={{
          id: 'f1',
          title: 'F',
          pages: [
            {
              id: 'p1',
              name: 'P1',
              title: 'P1',
              fields: [
                {
                  id: 'salary',
                  label: 'Salary',
                  input: 'number',
                  validation: {},
                },
              ],
            },
          ],
          workflow: [
            {
              id: 's1',
              name: 'Finance Review',
              approverEmail: 'finance@abc.edu',
              conditionLogic: 'AND',
              conditions: [{ fieldId: 'salary', operator: 'gt', value: 100000 }],
            },
          ],
          status: 'published',
          privacy: 'public',
          allowedUsers: [],
        }}
      />,
    );
    expect(screen.getByText('Finance Review')).toBeInTheDocument();
    expect(screen.getByText(/Salary > 100000/)).toBeInTheDocument();
  });

  it('renders SettingsPage, applies Gemini preset, tests connection, saves, and resets', async () => {
    const user = userEvent.setup();
    vi.spyOn(api, 'getAgentSettings').mockResolvedValueOnce({
      baseUrl: 'https://openrouter.ai/api/v1',
      modelName: 'openai/gpt-4o-mini',
      hasCustomKey: false,
      apiKeyPreview: 'sk-o••••••••1234',
      usingCustomConfig: false,
    });
    vi.spyOn(api, 'testAgentConnection').mockResolvedValueOnce({
      ok: true,
      message: 'Connected to gemini-2.5-flash successfully.',
    });
    vi.spyOn(api, 'updateAgentSettings').mockResolvedValueOnce({
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai/',
      modelName: 'gemini-2.5-flash',
      hasCustomKey: true,
      apiKeyPreview: 'AQ.A••••••••L9A',
      usingCustomConfig: true,
    });
    vi.spyOn(api, 'resetAgentSettings').mockResolvedValueOnce({
      baseUrl: 'https://openrouter.ai/api/v1',
      modelName: 'openai/gpt-4o-mini',
      hasCustomKey: false,
      apiKeyPreview: 'sk-o••••••••1234',
      usingCustomConfig: false,
    });

    render(<SettingsPage />);
    await waitFor(() => {
      expect(screen.getByDisplayValue('openai/gpt-4o-mini')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /google gemini/i }));
    expect(screen.getByDisplayValue('gemini-2.5-flash')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /test connection/i }));
    await waitFor(() => {
      expect(
        screen.getByText('Connected to gemini-2.5-flash successfully.'),
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /save settings/i }));
    await waitFor(() => {
      expect(screen.getByText('Custom Override')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /reset to default/i }));
    await waitFor(() => {
      expect(screen.getByText('Server Default (.env)')).toBeInTheDocument();
    });
  });
});
