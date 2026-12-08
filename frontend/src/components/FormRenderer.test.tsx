import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { SmartForm } from '../types/form';
import { FormRenderer } from './FormRenderer';

const SAMPLE_MULTI_PAGE_FORM: SmartForm = {
  id: 'form-test-1',
  title: 'Test Admission',
  status: 'published',
  privacy: 'public',
  allowedUsers: [],
  pages: [
    {
      id: 'p1',
      name: 'Step 1',
      title: 'Applicant Info',
      fields: [
        {
          id: 'full_name',
          label: 'Full Name',
          input: 'text',
          validation: { required: true, minLength: 2 },
        },
      ],
    },
    {
      id: 'p2',
      name: 'Step 2',
      title: 'Contact',
      fields: [
        {
          id: 'email',
          label: 'Email',
          input: 'email',
          validation: { required: true },
        },
      ],
    },
  ],
  workflow: [],
};

describe('FormRenderer', () => {
  it('allows typing into fields, validates before Next, and submits multi-page payload', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<FormRenderer form={SAMPLE_MULTI_PAGE_FORM} onSubmit={onSubmit} />);

    // Clicking Next while required field is empty shows validation error
    await user.click(screen.getByRole('button', { name: /next/i }));
    expect(screen.getByText(/full name is required/i)).toBeInTheDocument();

    // Typing into the input persists (regression check for initialValues reset)
    const nameInput = screen.getByLabelText(/full name/i);
    await user.type(nameInput, 'Priya Nair');
    expect(nameInput).toHaveValue('Priya Nair');

    await user.click(screen.getByRole('button', { name: /next/i }));
    expect(screen.getByText('Contact')).toBeInTheDocument();

    const emailInput = screen.getByLabelText(/email/i);
    await user.type(emailInput, 'priya@example.com');
    await user.click(screen.getByRole('button', { name: /submit form/i }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith({
      full_name: 'Priya Nair',
      email: 'priya@example.com',
    });
  });

  it('renders select, radio, checkbox, number, textarea and preview submission reset', async () => {
    const user = userEvent.setup();
    const richForm: SmartForm = {
      id: 'form-rich',
      title: 'Rich Controls',
      status: 'published',
      privacy: 'public',
      allowedUsers: [],
      pages: [
        {
          id: 'p1',
          name: 'Controls',
          title: 'All Controls',
          fields: [
            {
              id: 'role',
              label: 'Role',
              input: 'select',
              options: [
                { label: 'Student', value: 'student' },
                { label: 'Parent', value: 'parent' },
              ],
              validation: { required: true },
            },
            {
              id: 'mode',
              label: 'Mode',
              input: 'radio',
              options: [
                { label: 'Online', value: 'online' },
                { label: 'Offline', value: 'offline' },
              ],
              validation: { required: true },
            },
            {
              id: 'tags',
              label: 'Tags',
              input: 'checkbox',
              options: [
                { label: 'AI', value: 'ai' },
                { label: 'Web', value: 'web' },
              ],
              validation: {},
            },
            {
              id: 'confirm',
              label: 'Confirm',
              input: 'checkbox',
              placeholder: 'I agree',
              validation: { required: true },
            },
            {
              id: 'age',
              label: 'Age',
              input: 'number',
              validation: { min: 1 },
            },
            {
              id: 'notes',
              label: 'Notes',
              input: 'textarea',
              validation: {},
            },
          ],
        },
      ],
      workflow: [],
    };

    render(<FormRenderer form={richForm} mode="preview" />);

    await user.selectOptions(screen.getByLabelText(/role/i), 'student');
    await user.click(screen.getByLabelText('Online'));
    await user.click(screen.getByLabelText('AI'));
    await user.click(screen.getByLabelText('I agree'));
    await user.type(screen.getByLabelText(/age/i), '20');
    await user.type(screen.getByLabelText(/notes/i), 'Hello');
    await user.click(screen.getByRole('button', { name: /submit form/i }));

    expect(screen.getByText('Preview validation passed')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /reset preview/i }));
    expect(screen.getByText('All Controls')).toBeInTheDocument();
  });
});
