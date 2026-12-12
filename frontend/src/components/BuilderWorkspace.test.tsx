import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { api } from '../api/client';
import type { SmartForm } from '../types/form';
import { BuilderWorkspace } from './BuilderWorkspace';

const BLANK_FORM: SmartForm = {
  id: 'form-blank',
  title: 'Untitled Form',
  status: 'draft',
  privacy: 'public',
  allowedUsers: [],
  pages: [
    {
      id: 'p1',
      name: 'Page 1',
      title: 'General',
      fields: [
        {
          id: 'full_name',
          label: 'Full Name',
          input: 'text',
          validation: { required: true },
        },
      ],
    },
  ],
  workflow: [],
};

describe('BuilderWorkspace', () => {
  it('disables Save Draft & Publish on blank form, then supports AI generation + synced Undo/Redo', async () => {
    const user = userEvent.setup();
    const generatedForm: SmartForm = {
      ...BLANK_FORM,
      title: 'Event RSVP',
      pages: [
        {
          id: 'p1',
          name: 'RSVP',
          title: 'RSVP Details',
          fields: [
            {
              id: 'attendee_email',
              label: 'Attendee Email',
              input: 'email',
              validation: { required: true },
            },
          ],
        },
      ],
    };

    const aiSpy = vi.spyOn(api, 'aiChat').mockResolvedValueOnce({
      reply: 'Created an Event RSVP form.',
      updatedForm: generatedForm,
    });

    render(
      <BuilderWorkspace
        initialForm={BLANK_FORM}
        onSaveForm={vi.fn()}
        onNewForm={vi.fn()}
      />,
    );

    // Save Draft & Publish disabled before form is created
    expect(screen.getByRole('button', { name: /save draft/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /publish/i })).toBeDisabled();
    expect(
      screen.queryByRole('button', { name: /create workflow/i }),
    ).not.toBeInTheDocument();

    // Send a prompt to Smarty
    const chatInput = screen.getByPlaceholderText(/describe a form/i);
    await user.type(chatInput, 'Create an Event RSVP form');
    await user.click(screen.getByRole('button', { name: /send message/i }));

    await waitFor(() => {
      expect(screen.getByText('Created an Event RSVP form.')).toBeInTheDocument();
    });
    expect(aiSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Event RSVP')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /save draft/i })).toBeEnabled();
    expect(screen.getByRole('button', { name: /publish/i })).toBeEnabled();
    expect(
      screen.getByRole('button', { name: /create workflow/i }),
    ).toBeInTheDocument();

    // Undo reverts both the form and Smarty's chat turn
    await user.click(screen.getByRole('button', { name: /undo/i }));
    expect(screen.getByText('Untitled Form')).toBeInTheDocument();
    expect(
      screen.queryByText('Created an Event RSVP form.'),
    ).not.toBeInTheDocument();

    // Redo restores both the form and Smarty's chat turn
    await user.click(screen.getByRole('button', { name: /redo/i }));
    expect(screen.getByText('Event RSVP')).toBeInTheDocument();
    expect(screen.getByText('Created an Event RSVP form.')).toBeInTheDocument();

    // Switch to Workflow mode, JSON tab, Save Draft, and Publish Private
    await user.click(screen.getByRole('button', { name: /create workflow/i }));
    expect(screen.getByText(/switched to workflow mode/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /json/i }));
    expect(screen.getByText(/"attendee_email"/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /save draft/i }));
    await user.click(screen.getByRole('button', { name: /publish/i }));
    await user.click(screen.getByLabelText(/private form/i));
    await user.type(
      screen.getByPlaceholderText(/applicant@gmail\.com/i),
      'a@b.com',
    );
    await user.click(screen.getByRole('button', { name: /confirm publish/i }));

    aiSpy.mockRestore();
  });
});
