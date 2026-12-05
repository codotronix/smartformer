import { useState } from 'react';
import {
  Bot,
  Code2,
  Eye,
  GitBranch,
  Globe,
  Lock,
  Save,
  Send,
  Sparkles,
  Undo2,
  User as UserIcon,
} from 'lucide-react';
import type { ChatMessage, SmartForm } from '../types/form';
import { FormRenderer } from './FormRenderer';
import { WorkflowVisualizer } from './WorkflowVisualizer';

interface BuilderWorkspaceProps {
  initialForm: SmartForm;
  onSaveForm: (form: SmartForm) => void;
}

type PreviewTab = 'form' | 'workflow' | 'json';

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'm-1',
    role: 'assistant',
    content:
      "Hi! I'm Smarty. Describe the form you want to build in plain English, and I'll generate the pages, fields, and validations for you. You can also test-drive the loaded sample form on the right.",
    timestamp: 'Just now',
  },
];

const QUICK_PROMPTS = [
  'Create a Customer Feedback Survey',
  'Split Student Name or add Nationality field',
  'Add Principal approval if salary > 100,000',
];

export function BuilderWorkspace({ initialForm, onSaveForm }: BuilderWorkspaceProps) {
  const [draftForm, setDraftForm] = useState<SmartForm>(initialForm);
  const [undoStack, setUndoStack] = useState<SmartForm[]>([]);
  const [previewTab, setPreviewTab] = useState<PreviewTab>('form');
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [privacyChoice, setPrivacyChoice] = useState<'public' | 'private'>(
    initialForm.privacy,
  );
  const [allowedEmailsText, setAllowedEmailsText] = useState(
    initialForm.allowedUsers.join(', '),
  );
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const applyFormUpdate = (nextForm: SmartForm) => {
    setUndoStack((prev) => [...prev, draftForm]);
    setDraftForm(nextForm);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setDraftForm(previous);
    showToast('Reverted to previous form version');
  };

  const handleSend = (promptText?: string) => {
    const text = (promptText ?? input).trim();
    if (!text) return;

    const userMsg: ChatMessage = {
      id: `m-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: 'Just now',
    };

    const lower = text.toLowerCase();
    let reply = '';
    let nextForm: SmartForm | null = null;

    if (lower.includes('feedback') || lower.includes('survey')) {
      nextForm = {
        ...draftForm,
        id: `form-feedback-${Date.now()}`,
        title: 'Customer Product Feedback Survey',
        description: 'Help us improve by sharing your experience in under 2 minutes.',
        status: 'draft',
        pages: [
          {
            id: 'page-fb-1',
            name: 'Rating',
            title: 'Overall Experience',
            fields: [
              {
                id: 'respondent_email',
                label: 'Email Address',
                input: 'email',
                placeholder: 'you@example.com',
                validation: { required: true },
              },
              {
                id: 'satisfaction',
                label: 'How satisfied are you with SmartFormer?',
                input: 'radio',
                options: [
                  { label: 'Very Satisfied', value: '5' },
                  { label: 'Satisfied', value: '4' },
                  { label: 'Neutral', value: '3' },
                  { label: 'Needs Improvement', value: '2' },
                ],
                validation: { required: true },
              },
              {
                id: 'comments',
                label: 'What should we improve next?',
                input: 'textarea',
                placeholder: 'Share any suggestions...',
                validation: { required: false, maxLength: 500 },
              },
            ],
          },
        ],
        workflow: [],
      };
      reply =
        'Created a 3-field Customer Feedback Survey with email format validation, a required satisfaction rating, and a 500-character limit on comments.';
      setPreviewTab('form');
    } else if (lower.includes('nationality') || lower.includes('split')) {
      const updatedPages = draftForm.pages.map((p, idx) =>
        idx === 0 && !p.fields.some((f) => f.id === 'nationality')
          ? {
              ...p,
              fields: [
                ...p.fields,
                {
                  id: 'nationality',
                  label: 'Nationality',
                  input: 'text' as const,
                  placeholder: 'e.g. Indian',
                  validation: {
                    required: true,
                    minLength: 2,
                    pattern: '^[A-Za-z\\s]+$',
                    errorMessage: 'Nationality must contain only letters.',
                  },
                },
              ],
            }
          : p,
      );
      nextForm = { ...draftForm, pages: updatedPages };
      reply =
        'Added a required "Nationality" field to Page 1 with an alphabetic-only regex validation.';
      setPreviewTab('form');
    } else if (lower.includes('workflow') || lower.includes('approval') || lower.includes('principal')) {
      nextForm = {
        ...draftForm,
        workflow: [
          ...draftForm.workflow,
          {
            id: `step-${Date.now()}`,
            name: 'Principal Escalation',
            approverEmail: 'principal@abc.edu',
            conditionLogic: 'AND',
            conditions: [
              { fieldId: 'parents_salary', operator: 'gt', value: 100000 },
            ],
          },
        ],
      };
      reply =
        'Added an approval step for principal@abc.edu triggered when Annual Household Income > 100,000. Switched to the Workflow tab so you can inspect it.';
      setPreviewTab('workflow');
    } else {
      reply =
        'Phase 1 Preview Mode: Smarty live LLM calls will be wired in Phase 3 via OpenRouter + LangGraph. Try one of the quick prompts above to test live schema updates and Undo!';
    }

    if (nextForm) {
      applyFormUpdate(nextForm);
    }

    const aiMsg: ChatMessage = {
      id: `m-${Date.now() + 1}`,
      role: 'assistant',
      content: reply,
      timestamp: 'Just now',
    };

    setMessages((prev) => [...prev, userMsg, aiMsg]);
    if (!promptText) setInput('');
  };

  const handleSaveDraft = () => {
    const saved: SmartForm = { ...draftForm, status: 'draft', updatedAt: new Date().toISOString() };
    setDraftForm(saved);
    onSaveForm(saved);
    showToast('Saved as draft');
  };

  const handleConfirmPublish = () => {
    const parsedAllowed =
      privacyChoice === 'private'
        ? allowedEmailsText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [];
    const published: SmartForm = {
      ...draftForm,
      status: 'published',
      privacy: privacyChoice,
      allowedUsers: parsedAllowed,
      updatedAt: new Date().toISOString(),
    };
    setDraftForm(published);
    onSaveForm(published);
    setShowPublishModal(false);
    showToast(`Published as ${privacyChoice} form`);
  };

  return (
    <div className="flex h-[calc(100vh-8.5rem)] min-h-[580px] flex-col gap-4 lg:flex-row">
      {/* Left Pane: Smarty AI Chat */}
      <div className="flex w-full flex-col rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:w-[42%]">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Smarty</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                AI Form & Workflow Architect
              </p>
            </div>
          </div>
          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
            Phase 1 Mock
          </span>
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex gap-2.5 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}
            >
              <div
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                  m.role === 'user'
                    ? 'bg-slate-800 text-white dark:bg-slate-700'
                    : 'bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400'
                }`}
              >
                {m.role === 'user' ? (
                  <UserIcon className="h-3.5 w-3.5" />
                ) : (
                  <Bot className="h-3.5 w-3.5" />
                )}
              </div>
              <div
                className={`max-w-[82%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-slate-900 text-white dark:bg-blue-600'
                    : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                {m.content}
              </div>
            </div>
          ))}
        </div>

        {/* Quick prompts */}
        <div className="border-t border-slate-100 px-4 pt-2.5 pb-1 dark:border-slate-800">
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleSend(q)}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-blue-600 dark:hover:bg-blue-950/60 dark:hover:text-blue-300 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Input bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2 p-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Describe a form or ask Smarty to edit fields..."
            className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-950 dark:focus:ring-blue-900/40"
          />
          <button
            type="submit"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white hover:bg-blue-700"
            aria-label="Send message"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>

      {/* Right Pane: Live Preview / Workflow / JSON + Action Bar */}
      <div className="flex flex-1 flex-col rounded-xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/40">
        {/* Top toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2.5 rounded-t-xl dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setPreviewTab('form')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                previewTab === 'form'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              Form Preview
            </button>
            <button
              type="button"
              onClick={() => setPreviewTab('workflow')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                previewTab === 'workflow'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <GitBranch className="h-3.5 w-3.5" />
              Workflow ({draftForm.workflow.length})
            </button>
            <button
              type="button"
              onClick={() => setPreviewTab('json')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                previewTab === 'json'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Code2 className="h-3.5 w-3.5" />
              JSON
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Undo2 className="h-3.5 w-3.5" />
              Undo
            </button>
            <button
              type="button"
              onClick={handleSaveDraft}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Save className="h-3.5 w-3.5" />
              Save Draft
            </button>
            <button
              type="button"
              onClick={() => setShowPublishModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
            >
              Publish
            </button>
          </div>
        </div>

        {toast && (
          <div className="mx-4 mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
            {toast}
          </div>
        )}

        {/* Preview content */}
        <div className="flex-1 overflow-y-auto p-4 lg:p-6">
          {previewTab === 'form' && <FormRenderer form={draftForm} mode="preview" />}
          {previewTab === 'workflow' && <WorkflowVisualizer form={draftForm} />}
          {previewTab === 'json' && (
            <pre className="rounded-xl border border-slate-200 bg-slate-950 p-4 text-xs text-slate-100 overflow-auto dark:border-slate-800">
              {JSON.stringify(draftForm, null, 2)}
            </pre>
          )}
        </div>
      </div>

      {/* Publish Modal */}
      {showPublishModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Publish Form
            </h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Choose who can discover and submit{' '}
              <span className="font-medium text-slate-700 dark:text-slate-200">
                {draftForm.title}
              </span>
              .
            </p>

            <div className="mt-4 space-y-2.5">
              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
                <input
                  type="radio"
                  name="privacy"
                  checked={privacyChoice === 'public'}
                  onChange={() => setPrivacyChoice('public')}
                  className="mt-1 h-4 w-4 text-blue-600"
                />
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-medium text-slate-900 dark:text-slate-100">
                    <Globe className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    Public Form
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Listed in Public Forms; anyone logged in can fill and submit.
                  </p>
                </div>
              </label>

              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
                <input
                  type="radio"
                  name="privacy"
                  checked={privacyChoice === 'private'}
                  onChange={() => setPrivacyChoice('private')}
                  className="mt-1 h-4 w-4 text-blue-600"
                />
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-medium text-slate-900 dark:text-slate-100">
                    <Lock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                    Private Form
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Only visible in Private Forms for the email addresses you allow.
                  </p>
                </div>
              </label>
            </div>

            {privacyChoice === 'private' && (
              <div className="mt-4">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Allowed User Emails (comma-separated)
                </label>
                <input
                  type="text"
                  value={allowedEmailsText}
                  onChange={(e) => setAllowedEmailsText(e.target.value)}
                  placeholder="applicant@gmail.com, principal@abc.edu"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:ring-blue-900/40"
                />
              </div>
            )}

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowPublishModal(false)}
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmPublish}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                Confirm Publish
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
