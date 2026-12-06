import { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Code2,
  MessageSquare,
  Send,
  SkipForward,
  XCircle,
} from 'lucide-react';
import type { FormSubmission, SmartForm } from '../types/form';

interface SubmissionTimelineProps {
  submission: FormSubmission;
  form?: SmartForm;
  showSubmittedData?: boolean;
  embedded?: boolean;
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function SubmissionTimeline({
  submission,
  form,
  showSubmittedData = true,
  embedded = false,
}: SubmissionTimelineProps) {
  const [showRawJson, setShowRawJson] = useState(false);

  const fieldLabels: Record<string, string> = {};
  if (form) {
    for (const page of form.pages) {
      for (const field of page.fields) {
        fieldLabels[field.id] = field.label;
      }
    }
  }

  return (
    <div
      className={
        embedded
          ? 'border-t border-slate-100 bg-slate-50/40 p-4 dark:border-slate-800 dark:bg-slate-950/30'
          : 'rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900'
      }
    >
      {/* Header */}
      {!embedded && (
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3.5 dark:border-slate-800">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {submission.formTitle}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Submitted by{' '}
              <span className="font-medium text-slate-700 dark:text-slate-200">
                {submission.submittedBy}
              </span>{' '}
              · {formatDateTime(submission.submittedAt)}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
              ID: <span className="font-mono">{submission.id}</span>
            </p>
          </div>
          <SubmissionStatusBadge status={submission.status} />
        </div>
      )}

      {/* Submitted Answers */}
      {showSubmittedData && (
        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Submitted Responses
            </span>
            <button
              type="button"
              onClick={() => setShowRawJson((v) => !v)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <Code2 className="h-3 w-3" />
              {showRawJson ? 'Formatted' : 'Raw JSON'}
            </button>
          </div>

          {showRawJson ? (
            <pre className="max-h-48 overflow-auto rounded-lg bg-slate-950 p-3 text-xs text-slate-100">
              {JSON.stringify(submission.data, null, 2)}
            </pre>
          ) : (
            <div className="grid gap-2 rounded-lg border border-slate-100 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-950/60 sm:grid-cols-2">
              {Object.entries(submission.data).map(([key, val]) => (
                <div key={key} className="text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    {fieldLabels[key] || key}:{' '}
                  </span>
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {Array.isArray(val)
                      ? val.length > 0
                        ? val.join(', ')
                        : '—'
                      : typeof val === 'boolean'
                        ? val
                          ? 'Yes'
                          : 'No'
                        : String(val ?? '—')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Chronological Workflow Timeline */}
      <div className="mt-5">
        <h4 className="mb-3 text-xs font-semibold text-slate-700 dark:text-slate-300">
          Approval Timeline
        </h4>

        <ol className="relative ml-2.5 space-y-4 border-l border-slate-200 pl-5 dark:border-slate-700">
          {/* Initial Submission Event */}
          <li className="relative">
            <span className="absolute -left-[29px] flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white ring-4 ring-white dark:ring-slate-900">
              <Send className="h-2.5 w-2.5" />
            </span>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Form Submitted
              </p>
              <span className="text-[11px] text-slate-400 dark:text-slate-500">
                {formatDateTime(submission.submittedAt)}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Initiated by <span className="font-medium">{submission.submittedBy}</span>
            </p>
          </li>

          {submission.history.length === 0 ? (
            <li className="relative">
              <span className="absolute -left-[29px] flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white ring-4 ring-white dark:ring-slate-900">
                <CheckCircle2 className="h-3 w-3" />
              </span>
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                Auto-approved (no approval workflow configured)
              </p>
            </li>
          ) : (
            submission.history.map((step, idx) => {
              const isCurrent =
                submission.status === 'in_review' && submission.currentStepIndex === idx;

              const dotStyle =
                step.decision === 'approved'
                  ? 'bg-emerald-600 text-white'
                  : step.decision === 'rejected'
                    ? 'bg-rose-600 text-white'
                    : step.decision === 'skipped'
                      ? 'bg-slate-200 text-slate-500 dark:bg-slate-700 dark:text-slate-400'
                      : isCurrent
                        ? 'bg-amber-500 text-white'
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400';

              return (
                <li key={step.stepId} className="relative">
                  <span
                    className={`absolute -left-[29px] flex h-5 w-5 items-center justify-center rounded-full ring-4 ring-white dark:ring-slate-900 ${dotStyle}`}
                  >
                    {step.decision === 'approved' ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : step.decision === 'rejected' ? (
                      <XCircle className="h-3 w-3" />
                    ) : step.decision === 'skipped' ? (
                      <SkipForward className="h-2.5 w-2.5" />
                    ) : (
                      <Clock className="h-3 w-3" />
                    )}
                  </span>

                  <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          Step {idx + 1}: {step.stepName}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${
                            step.decision === 'approved'
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                              : step.decision === 'rejected'
                                ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300'
                                : step.decision === 'skipped'
                                  ? 'bg-slate-200/70 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                                  : isCurrent
                                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                                    : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {isCurrent ? 'Waiting for action' : step.decision}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400 dark:text-slate-500">
                        {step.decidedAt ? formatDateTime(step.decidedAt) : 'Pending'}
                      </span>
                    </div>

                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Approver:{' '}
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {step.approverEmail}
                      </span>
                    </p>

                    {step.comment && (
                      <div className="mt-2 flex items-start gap-1.5 rounded-md border border-slate-200/80 bg-white px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                        <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span>{step.comment}</span>
                      </div>
                    )}
                  </div>
                </li>
              );
            })
          )}
        </ol>
      </div>
    </div>
  );
}

export function SubmissionStatusBadge({
  status,
}: {
  status: FormSubmission['status'];
}) {
  if (status === 'approved') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Approved
      </span>
    );
  }
  if (status === 'rejected') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
        <XCircle className="h-3.5 w-3.5" />
        Rejected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
      <Clock className="h-3.5 w-3.5" />
      In Review
    </span>
  );
}
