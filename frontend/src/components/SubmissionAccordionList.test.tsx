import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { FormSubmission } from '../types/form';
import { SubmissionAccordionList } from './SubmissionAccordionList';

const MOCK_SUBMISSIONS: FormSubmission[] = [
  {
    id: 'sub-2',
    formId: 'f1',
    formTitle: 'Expense Claim',
    submittedBy: 'priya@gmail.com',
    submittedAt: '2026-12-06T12:00:00Z',
    data: { amount: 500 },
    status: 'rejected',
    currentStepIndex: null,
    history: [
      {
        stepId: 's1',
        stepName: 'Finance Audit',
        approverEmail: 'finance@abc.edu',
        decision: 'rejected',
        comment: 'Missing receipt',
        decidedAt: '2026-12-06T13:00:00Z',
      },
    ],
  },
  {
    id: 'sub-1',
    formId: 'f1',
    formTitle: 'Expense Claim',
    submittedBy: 'priya@gmail.com',
    submittedAt: '2026-12-05T10:00:00Z',
    data: { amount: 150 },
    status: 'approved',
    currentStepIndex: null,
    history: [
      {
        stepId: 's1',
        stepName: 'Finance Audit',
        approverEmail: 'finance@abc.edu',
        decision: 'approved',
        comment: 'Looks good',
        decidedAt: '2026-12-05T11:00:00Z',
      },
    ],
  },
];

describe('SubmissionAccordionList', () => {
  it('renders collapsed by default, filters by #N, and expands to show approval timeline', async () => {
    const user = userEvent.setup();
    render(<SubmissionAccordionList submissions={MOCK_SUBMISSIONS} />);

    // Both submissions visible, timeline details collapsed
    expect(screen.getByText('Submission #1')).toBeInTheDocument();
    expect(screen.getByText('Submission #2')).toBeInTheDocument();
    expect(screen.queryByText('Approval Timeline')).not.toBeInTheDocument();

    // Jump to #1 via search
    const search = screen.getByPlaceholderText(/jump to submission #n/i);
    await user.type(search, '#1');
    expect(screen.getByText('Submission #1')).toBeInTheDocument();
    expect(screen.queryByText('Submission #2')).not.toBeInTheDocument();

    // Expand Submission #1 to inspect timeline and comment
    await user.click(screen.getByRole('button', { name: /submission #1/i }));
    expect(screen.getByText('Approval Timeline')).toBeInTheDocument();
    expect(screen.getByText('Looks good')).toBeInTheDocument();
  });
});
