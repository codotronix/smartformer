import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api, setStoredToken } from './api/client';
import { App } from './App';
import type { FormSubmission, SmartForm } from './types/form';

const SAMPLE_FORM: SmartForm = {
  id: 'f-pub-1',
  title: 'Public Survey',
  description: 'Open feedback',
  status: 'published',
  privacy: 'public',
  allowedUsers: [],
  createdBy: 'creator@smartformer.dev',
  pages: [
    {
      id: 'p1',
      name: 'Page 1',
      title: 'Feedback',
      fields: [
        {
          id: 'name',
          label: 'Name',
          input: 'text',
          validation: { required: true },
        },
      ],
    },
  ],
  workflow: [],
};

const SAMPLE_PENDING: FormSubmission = {
  id: 'sub-p1',
  formId: 'f-pub-1',
  formTitle: 'Public Survey',
  submittedBy: 'priya@gmail.com',
  submittedAt: '2026-12-07T10:00:00Z',
  data: { name: 'Priya' },
  status: 'in_review',
  currentStepIndex: 0,
  history: [
    {
      stepId: 's1',
      stepName: 'Creator Review',
      approverEmail: 'creator@smartformer.dev',
      decision: 'pending',
    },
  ],
};

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('restores session, navigates across views, approves pending action, and logs out', async () => {
    const user = userEvent.setup();
    setStoredToken('valid-token');

    vi.spyOn(api, 'me').mockResolvedValueOnce({
      id: 'u1',
      email: 'creator@smartformer.dev',
      name: 'Aarav Mehta',
      roleLabel: 'Form Creator',
    });
    vi.spyOn(api, 'listForms').mockImplementation(async (scope) => {
      if (scope === 'public') return [SAMPLE_FORM];
      if (scope === 'mine') return [SAMPLE_FORM];
      return [];
    });
    vi.spyOn(api, 'listPendingActions').mockResolvedValue([SAMPLE_PENDING]);
    vi.spyOn(api, 'listMySubmissions').mockResolvedValue([SAMPLE_PENDING]);
    const actSpy = vi
      .spyOn(api, 'actOnSubmission')
      .mockResolvedValueOnce({ ...SAMPLE_PENDING, status: 'approved', currentStepIndex: null });

    render(<App />);

    // Lands on HomePage after session restore
    await waitFor(() => {
      expect(screen.getByText(/welcome back, aarav/i)).toBeInTheDocument();
    });

    // Navigate to Public Forms, fill and submit a form
    await user.click(screen.getAllByRole('button', { name: /public forms/i })[0]);
    expect(screen.getByText('Public Survey')).toBeInTheDocument();
    vi.spyOn(api, 'submitForm').mockResolvedValueOnce({
      ...SAMPLE_PENDING,
      id: 'sub-new',
      status: 'approved',
      currentStepIndex: null,
      history: [],
    });
    await user.click(screen.getByRole('button', { name: /fill form/i }));
    await user.type(screen.getByLabelText(/name/i), 'Aarav');
    await user.click(screen.getByRole('button', { name: /submit form/i }));
    await waitFor(() => {
      expect(screen.getByText(/submitted "public survey"/i)).toBeInTheDocument();
    });

    // Navigate to Pending Actions and approve
    await user.click(screen.getByRole('button', { name: /pending actions/i }));
    await user.click(screen.getByRole('button', { name: /approve/i }));
    expect(actSpy).toHaveBeenCalledWith('sub-p1', 'approved', undefined);

    // Navigate to My Forms and inspect responses
    await user.click(screen.getAllByRole('button', { name: /my forms/i })[0]);
    expect(screen.getByText('Public Survey')).toBeInTheDocument();
    vi.spyOn(api, 'listFormSubmissions').mockResolvedValueOnce([SAMPLE_PENDING]);
    await user.click(screen.getByRole('button', { name: /view responses/i }));
    expect(screen.getByText('Workflow Configuration')).toBeInTheDocument();

    // Navigate to Settings and About
    await user.click(screen.getByRole('button', { name: /^settings$/i }));
    expect(screen.getByText('Smarty Agent Model & Endpoint')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^about$/i }));
    expect(screen.getByText('About SmartFormer')).toBeInTheDocument();

    // Navigate to Workflow Status
    await user.click(screen.getAllByRole('button', { name: /workflow status/i })[0]);
    expect(screen.getByText('Submission #1')).toBeInTheDocument();

    // Sign out returns to LoginScreen
    await user.click(screen.getByRole('button', { name: /sign out/i }));
    expect(screen.getAllByRole('button', { name: /sign in$/i }).length).toBeGreaterThan(0);
  });

  it('auto-saves unsaved form as draft and flashes toast when navigating away', async () => {
    const user = userEvent.setup();
    setStoredToken('valid-token');

    vi.spyOn(api, 'me').mockResolvedValueOnce({
      id: 'u1',
      email: 'creator@smartformer.dev',
      name: 'Aarav Mehta',
      roleLabel: 'Form Creator',
    });
    vi.spyOn(api, 'listForms').mockResolvedValue([]);
    vi.spyOn(api, 'listPendingActions').mockResolvedValue([]);
    vi.spyOn(api, 'listMySubmissions').mockResolvedValue([]);

    const createdForm: SmartForm = {
      ...SAMPLE_FORM,
      id: 'form-auto-1',
      title: 'Auto Draft Form',
      status: 'draft',
    };
    vi.spyOn(api, 'aiChat').mockResolvedValueOnce({
      reply: 'Created Auto Draft Form.',
      updatedForm: createdForm,
    });
    const createSpy = vi.spyOn(api, 'createForm').mockResolvedValueOnce(createdForm);

    render(<App />);
    await waitFor(() => {
      expect(screen.getByText(/welcome back, aarav/i)).toBeInTheDocument();
    });

    // Go to Create Form & Workflow and generate a form
    await user.click(screen.getByRole('button', { name: /build with smarty/i }));
    await user.type(
      screen.getByPlaceholderText(/describe a form/i),
      'Create Auto Draft Form',
    );
    await user.click(screen.getByRole('button', { name: /send message/i }));
    await waitFor(() => {
      expect(screen.getByText('Auto Draft Form')).toBeInTheDocument();
    });

    // Navigate away to My Forms without clicking Save Draft
    await user.click(screen.getAllByRole('button', { name: /my forms/i })[0]);

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledTimes(1);
      expect(
        screen.getByText('Form "Auto Draft Form" saved as draft'),
      ).toBeInTheDocument();
    });
  });
});
