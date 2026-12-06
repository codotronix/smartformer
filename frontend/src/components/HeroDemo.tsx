import { useEffect, useState } from 'react';
import { CheckCircle2, Pause, Play } from 'lucide-react';
import { SmartyAvatar } from './SmartyAvatar';

interface DemoMessage {
  role: 'user' | 'assistant';
  text: string;
}

interface DemoField {
  label: string;
  placeholder: string;
  halfWidth?: boolean;
  highlight?: boolean;
}

interface DemoScene {
  id: string;
  durationMs: number;
  messages: DemoMessage[];
  formTitle: string | null;
  fields: DemoField[];
  readyBadge?: boolean;
}

/**
 * Declarative demo script — edit scenes, prompts, or fields here.
 */
const DEMO_SCENES: DemoScene[] = [
  {
    id: 'prompt-create',
    durationMs: 2200,
    messages: [
      { role: 'user', text: 'Hey Smarty, create a School Admission form.' },
    ],
    formTitle: null,
    fields: [],
  },
  {
    id: 'smarty-create',
    durationMs: 2800,
    messages: [
      { role: 'user', text: 'Hey Smarty, create a School Admission form.' },
      {
        role: 'assistant',
        text: 'Created your Admission Form with required name, DOB, and income checks.',
      },
    ],
    formTitle: 'ABC School Admission',
    fields: [
      { label: 'Full Name', placeholder: 'e.g. Ananya Sharma', highlight: true },
      { label: 'Date of Birth', placeholder: 'YYYY-MM-DD', highlight: true },
      { label: 'Household Income ($)', placeholder: 'e.g. 120,000', highlight: true },
    ],
  },
  {
    id: 'prompt-edit',
    durationMs: 2200,
    messages: [
      { role: 'user', text: 'Hey Smarty, create a School Admission form.' },
      {
        role: 'assistant',
        text: 'Created your Admission Form with required name, DOB, and income checks.',
      },
      { role: 'user', text: 'Split Full Name into First & Last Name.' },
    ],
    formTitle: 'ABC School Admission',
    fields: [
      { label: 'Full Name', placeholder: 'e.g. Ananya Sharma' },
      { label: 'Date of Birth', placeholder: 'YYYY-MM-DD' },
      { label: 'Household Income ($)', placeholder: 'e.g. 120,000' },
    ],
  },
  {
    id: 'smarty-edit',
    durationMs: 3600,
    messages: [
      { role: 'user', text: 'Hey Smarty, create a School Admission form.' },
      {
        role: 'assistant',
        text: 'Created your Admission Form with required name, DOB, and income checks.',
      },
      { role: 'user', text: 'Split Full Name into First & Last Name.' },
      {
        role: 'assistant',
        text: 'Done! Split Full Name into First Name & Last Name.',
      },
    ],
    formTitle: 'ABC School Admission',
    fields: [
      { label: 'First Name', placeholder: 'Ananya', halfWidth: true, highlight: true },
      { label: 'Last Name', placeholder: 'Sharma', halfWidth: true, highlight: true },
      { label: 'Date of Birth', placeholder: 'YYYY-MM-DD' },
      { label: 'Household Income ($)', placeholder: 'e.g. 120,000' },
    ],
    readyBadge: true,
  },
];

export function HeroDemo() {
  const [sceneIndex, setSceneIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const scene = DEMO_SCENES[sceneIndex];

  useEffect(() => {
    if (paused) return;
    const timer = setTimeout(() => {
      setSceneIndex((prev) => (prev + 1) % DEMO_SCENES.length);
    }, scene.durationMs);
    return () => clearTimeout(timer);
  }, [sceneIndex, scene.durationMs, paused]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/90 p-3 shadow-sm dark:border-slate-800 dark:bg-slate-950/80">
      {/* Window Chrome */}
      <div className="mb-2.5 flex items-center justify-between px-1">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
          <span className="ml-2 text-[11px] font-medium text-slate-400 dark:text-slate-500">
            Live Builder Preview
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1">
            {DEMO_SCENES.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Demo step ${idx + 1}`}
                onClick={() => setSceneIndex(idx)}
                className={`h-1.5 rounded-full transition-all duration-200 ${
                  idx === sceneIndex
                    ? 'w-4 bg-blue-600 dark:bg-blue-400'
                    : 'w-1.5 bg-slate-300 hover:bg-slate-400 dark:bg-slate-700 dark:hover:bg-slate-600'
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Play demo' : 'Pause demo'}
            className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 hover:text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
          >
            {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
          </button>
        </div>
      </div>

      {/* Split Mini-Workspace */}
      <div className="grid gap-2.5 sm:grid-cols-2">
        {/* Mini Chat */}
        <div className="flex h-64 flex-col justify-between rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="space-y-2 overflow-hidden">
            {scene.messages.map((m, idx) => (
              <div
                key={`${scene.id}-m-${idx}`}
                className={`flex items-start gap-2 ${
                  m.role === 'user' ? 'flex-row-reverse' : ''
                }`}
              >
                {m.role === 'assistant' && (
                  <SmartyAvatar className="h-5 w-5 shrink-0 mt-0.5" />
                )}
                <div
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] leading-snug transition-all duration-200 ${
                    m.role === 'user'
                      ? 'bg-slate-900 text-white dark:bg-blue-600'
                      : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-2 flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-500">
            <span>Ask Smarty...</span>
            <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-blue-500" />
          </div>
        </div>

        {/* Mini Form Preview */}
        <div className="flex h-64 flex-col justify-between rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
          {scene.formTitle ? (
            <>
              <div>
                <div className="flex items-center justify-between gap-1 border-b border-slate-100 pb-2 dark:border-slate-800">
                  <span className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {scene.formTitle}
                  </span>
                  {scene.readyBadge && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      <CheckCircle2 className="h-2.5 w-2.5" />
                      Ready
                    </span>
                  )}
                </div>

                <div className="mt-2.5 grid grid-cols-2 gap-2">
                  {scene.fields.map((f) => (
                    <div
                      key={f.label}
                      className={`${f.halfWidth ? 'col-span-1' : 'col-span-2'} rounded-lg border px-2 py-1.5 transition-all duration-300 ${
                        f.highlight
                          ? 'border-blue-300 bg-blue-50/60 dark:border-blue-700 dark:bg-blue-950/40'
                          : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/60'
                      }`}
                    >
                      <div className="text-[10px] font-medium text-slate-700 dark:text-slate-300">
                        {f.label} <span className="text-rose-500">*</span>
                      </div>
                      <div className="mt-0.5 truncate text-[10px] text-slate-400 dark:text-slate-500">
                        {f.placeholder}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end">
                <span className="rounded-md bg-blue-600 px-2.5 py-1 text-[10px] font-semibold text-white">
                  Submit
                </span>
              </div>
            </>
          ) : (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <SmartyAvatar className="h-9 w-9 opacity-80" />
              <p className="mt-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                Smarty is building your form...
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
