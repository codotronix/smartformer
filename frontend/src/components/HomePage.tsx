import {
  Activity,
  ArrowRight,
  FolderKanban,
  Globe,
  Inbox,
  Info,
  Lock,
  Sparkles,
} from 'lucide-react';
import type { User } from '../types/form';
import { HeroDemo } from './HeroDemo';
import { SmartyAvatar } from './SmartyAvatar';

export type AppNavTab =
  | 'home'
  | 'create'
  | 'public'
  | 'private'
  | 'mine'
  | 'pending'
  | 'status'
  | 'about'
  | 'settings';

interface HomePageProps {
  user: User;
  counts: {
    publicForms: number;
    privateForms: number;
    myForms: number;
    pendingActions: number;
    mySubmissions: number;
  };
  onNavigate: (tab: AppNavTab) => void;
}

export function HomePage({ user, counts, onNavigate }: HomePageProps) {
  const cards: {
    id: AppNavTab;
    title: string;
    description: string;
    icon: typeof Sparkles;
    accentClass: string;
    badge?: string;
    badgeTone?: 'amber' | 'neutral';
  }[] = [
    {
      id: 'create',
      title: 'Create Form & Workflow',
      description:
        'Describe any form to Smarty in plain English, preview it live, and attach conditional approvals.',
      icon: Sparkles,
      accentClass:
        'bg-blue-50 text-blue-600 dark:bg-blue-950/70 dark:text-blue-400',
    },
    {
      id: 'pending',
      title: 'Pending Actions',
      description:
        'Review and approve or reject submissions currently waiting on your decision.',
      icon: Inbox,
      accentClass:
        'bg-amber-50 text-amber-600 dark:bg-amber-950/70 dark:text-amber-400',
      badge:
        counts.pendingActions > 0
          ? `${counts.pendingActions} waiting`
          : 'All caught up',
      badgeTone: counts.pendingActions > 0 ? 'amber' : 'neutral',
    },
    {
      id: 'public',
      title: 'Public Forms',
      description:
        'Browse and fill out open forms published across the workspace.',
      icon: Globe,
      accentClass:
        'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400',
      badge: `${counts.publicForms} available`,
      badgeTone: 'neutral',
    },
    {
      id: 'private',
      title: 'Private Forms',
      description:
        'Access restricted forms explicitly shared with your email address.',
      icon: Lock,
      accentClass:
        'bg-violet-50 text-violet-600 dark:bg-violet-950/70 dark:text-violet-400',
      badge: `${counts.privateForms} shared`,
      badgeTone: 'neutral',
    },
    {
      id: 'mine',
      title: 'My Forms',
      description:
        'Manage your drafts and published forms, or inspect submitted responses.',
      icon: FolderKanban,
      accentClass:
        'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
      badge: `${counts.myForms} created`,
      badgeTone: 'neutral',
    },
    {
      id: 'status',
      title: 'Workflow Status',
      description:
        'Track where your submitted forms are in the approval pipeline.',
      icon: Activity,
      accentClass:
        'bg-sky-50 text-sky-600 dark:bg-sky-950/70 dark:text-sky-400',
      badge: `${counts.mySubmissions} submitted`,
      badgeTone: 'neutral',
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Hero Section with Live Looping Demo */}
      <div className="grid items-center gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:grid-cols-12 lg:p-7">
        <div className="space-y-4 lg:col-span-5">
          <div className="flex items-center gap-3">
            <SmartyAvatar className="h-12 w-12 shrink-0" />
            <div>
              <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                Welcome back, {user.name.split(' ')[0]}
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Build forms & approvals in plain English
              </h1>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Describe what you need to <span className="font-semibold text-slate-800 dark:text-slate-200">Smarty</span>,
            refine fields conversationally, and route submissions to approvers by email—no
            drag-and-drop boilerplate.
          </p>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('create')}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-all duration-150 hover:bg-blue-700 active:scale-[0.97]"
            >
              <Sparkles className="h-4 w-4" />
              Build with Smarty
            </button>
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-all duration-150 hover:bg-slate-100 active:scale-[0.97] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Info className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              About SmartFormer
            </button>
          </div>
        </div>

        <div className="lg:col-span-7">
          <HeroDemo />
        </div>
      </div>

      {/* Navigation Cards Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onNavigate(card.id)}
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 text-left shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md active:translate-y-0 active:scale-[0.99] focus:outline-none focus:ring-2 focus:ring-blue-100 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700 dark:focus:ring-blue-900/40 motion-reduce:transition-none motion-reduce:transform-none"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${card.accentClass}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  {card.badge && (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        card.badgeTone === 'amber'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {card.badge}
                    </span>
                  )}
                </div>

                <h2 className="mt-4 text-base font-semibold text-slate-900 dark:text-slate-100">
                  {card.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {card.description}
                </p>
              </div>

              <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400">
                <span>Open</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
