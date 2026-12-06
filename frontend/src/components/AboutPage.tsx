import {
  CheckCircle2,
  GitBranch,
  Globe,
  Layers,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { AppNavTab } from './HomePage';
import { SmartyAvatar } from './SmartyAvatar';

interface AboutPageProps {
  onNavigate: (tab: AppNavTab) => void;
}

export function AboutPage({ onNavigate }: AboutPageProps) {
  const steps = [
    {
      num: '1',
      title: 'Describe your form to Smarty',
      detail:
        'Explain what information you need in plain English. Smarty generates multi-page layouts, input types, and regex/range validations automatically.',
    },
    {
      num: '2',
      title: 'Attach conditional approvals',
      detail:
        'Click Create Workflow to route submissions to approvers by email—optionally triggered only when field conditions (like amount or date) match.',
    },
    {
      num: '3',
      title: 'Publish & track live',
      detail:
        'Publish as Public or Private (email-restricted). Approvers act from Pending Actions, and applicants track progress in Workflow Status.',
    },
  ];

  const highlights = [
    {
      icon: Layers,
      title: 'Multi-Page & Validated',
      detail:
        'Supports text, numbers, dates, phone numbers, selects, radios, and checkboxes with both client-side and server-side validation.',
    },
    {
      icon: GitBranch,
      title: 'Deterministic Workflows',
      detail:
        'Structured AND/OR condition rules evaluated safely on the backend—no fragile string expressions.',
    },
    {
      icon: ShieldCheck,
      title: 'Public & Private Access',
      detail:
        'Share open forms with everyone or restrict sensitive forms to specific user email addresses.',
    },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Intro Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <SmartyAvatar className="h-16 w-16 shrink-0" />
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              About SmartFormer
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              SmartFormer is an AI-assisted form and approval-workflow builder. Instead of
              dragging dozens of boxes or writing validation scripts by hand, you
              collaborate with <span className="font-semibold text-slate-900 dark:text-slate-200">Smarty</span> in
              plain English and get a live, validated, workflow-ready application in seconds.
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate('create')}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-all duration-150 hover:bg-blue-700 active:scale-[0.97]"
          >
            <Sparkles className="h-4 w-4" />
            Build a Form with Smarty
          </button>
          <button
            type="button"
            onClick={() => onNavigate('public')}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-all duration-150 hover:bg-slate-50 active:scale-[0.97] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Globe className="h-4 w-4" />
            Browse Public Forms
          </button>
        </div>
      </div>

      {/* How It Works */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          How It Works
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {steps.map((s) => (
            <div
              key={s.num}
              className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60"
            >
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                {s.num}
              </span>
              <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
                {s.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {s.detail}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Key Capabilities */}
      <div className="grid gap-4 sm:grid-cols-3">
        {highlights.map((h) => {
          const Icon = h.icon;
          return (
            <div
              key={h.title}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/70 dark:text-blue-400">
                <Icon className="h-4 w-4" />
              </div>
              <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
                {h.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {h.detail}
              </p>
            </div>
          );
        })}
      </div>

      {/* Tip Footer */}
      <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
        <p className="leading-relaxed">
          <span className="font-semibold">Tip:</span> You can click{' '}
          <span className="font-semibold">Save Draft</span> at any time while chatting with
          Smarty, and use <span className="font-semibold">Undo</span> if you want to revert an
          AI edit.
        </p>
      </div>
    </div>
  );
}
