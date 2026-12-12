import { useMemo, useState } from 'react';
import { ChevronDown, ChevronsUpDown, Search } from 'lucide-react';
import type { FormSubmission, SmartForm, SubmissionStatus } from '../types/form';
import {
  formatDateTime,
  SubmissionStatusBadge,
  SubmissionTimeline,
} from './SubmissionTimeline';

interface SubmissionAccordionListProps {
  submissions: FormSubmission[];
  form?: SmartForm;
  showFormTitleInRow?: boolean;
  emptyText?: string;
}

type StatusFilter = 'all' | SubmissionStatus;

function getStepProgressLabel(sub: FormSubmission): string {
  if (sub.history.length === 0) return 'Auto-approved';
  if (sub.status === 'in_review' && sub.currentStepIndex !== null) {
    const active = sub.history[sub.currentStepIndex];
    return active ? `Waiting: ${active.stepName}` : 'In review';
  }
  const approvedCount = sub.history.filter((h) => h.decision === 'approved').length;
  const activeTotal = sub.history.filter((h) => h.decision !== 'skipped').length;
  return `${approvedCount}/${activeTotal} steps approved`;
}

export function SubmissionAccordionList({
  submissions,
  form,
  showFormTitleInRow = false,
  emptyText = 'No submissions yet.',
}: SubmissionAccordionListProps) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  // Assign stable 1-based numbers (oldest = #1) so numbers don't shift when new submissions arrive
  const numberedSubmissions = useMemo(() => {
    const total = submissions.length;
    return submissions.map((sub, idx) => ({
      sub,
      number: total - idx,
    }));
  }, [submissions]);

  const counts = useMemo(() => {
    return {
      all: submissions.length,
      in_review: submissions.filter((s) => s.status === 'in_review').length,
      approved: submissions.filter((s) => s.status === 'approved').length,
      rejected: submissions.filter((s) => s.status === 'rejected').length,
    };
  }, [submissions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const numericMatch = q.match(/^#?(?:submission\s*#?)?(\d+)$/i);

    return numberedSubmissions.filter(({ sub, number }) => {
      if (statusFilter !== 'all' && sub.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      if (numericMatch && Number(numericMatch[1]) === number) {
        return true;
      }
      const label = `submission #${number}`;
      if (label.includes(q)) return true;
      if (sub.submittedBy.toLowerCase().includes(q)) return true;
      if (sub.formTitle.toLowerCase().includes(q)) return true;
      if (sub.id.toLowerCase().includes(q)) return true;
      return Object.values(sub.data).some((v) =>
        String(v ?? '')
          .toLowerCase()
          .includes(q),
      );
    });
  }, [numberedSubmissions, search, statusFilter]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allFilteredExpanded =
    filtered.length > 0 && filtered.every(({ sub }) => expandedIds.has(sub.id));

  const toggleExpandAll = () => {
    if (allFilteredExpanded) {
      setExpandedIds(new Set());
    } else {
      setExpandedIds(new Set(filtered.map(({ sub }) => sub.id)));
    }
  };

  if (submissions.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
        {emptyText}
      </div>
    );
  }

  const filterTabs: { id: StatusFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: counts.all },
    { id: 'in_review', label: 'In Review', count: counts.in_review },
    { id: 'approved', label: 'Approved', count: counts.approved },
    { id: 'rejected', label: 'Rejected', count: counts.rejected },
  ];

  return (
    <div className="space-y-3">
      {/* Toolbar: Search + Status Filters + Expand/Collapse */}
      <div className="flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-white p-3 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Jump to Submission #N, email, or answer..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-950 dark:focus:ring-blue-900/40"
            />
          </div>

          <button
            type="button"
            onClick={toggleExpandAll}
            disabled={filtered.length === 0}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-all duration-150 hover:bg-slate-50 active:scale-[0.97] disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <ChevronsUpDown className="h-3.5 w-3.5" />
            {allFilteredExpanded ? 'Collapse all' : 'Expand all'}
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {filterTabs.map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-white text-slate-600 dark:bg-slate-900 dark:text-slate-400'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Accordion Items */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
          No submissions match your filter.
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map(({ sub, number }) => {
            const isOpen = expandedIds.has(sub.id);
            return (
              <div
                key={sub.id}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition-colors dark:border-slate-800 dark:bg-slate-900"
              >
                <button
                  type="button"
                  onClick={() => toggleExpand(sub.id)}
                  aria-expanded={isOpen}
                  className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/50"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        Submission #{number}
                      </span>
                      {showFormTitleInRow && (
                        <span className="truncate text-xs font-medium text-slate-600 dark:text-slate-300">
                          · {sub.formTitle}
                        </span>
                      )}
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                        {getStepProgressLabel(sub)}
                      </span>
                    </div>

                    <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                      {sub.submittedBy} · {formatDateTime(sub.submittedAt)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <SubmissionStatusBadge status={sub.status} />
                    <ChevronDown
                      className={`h-4 w-4 text-slate-400 transition-transform duration-150 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </div>
                </button>

                {isOpen && (
                  <SubmissionTimeline
                    submission={sub}
                    form={form}
                    embedded
                  />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
