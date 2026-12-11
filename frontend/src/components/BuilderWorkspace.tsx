import { useEffect, useMemo, useState } from 'react';
import {
  Code2,
  Eye,
  FilePlus2,
  GitBranch,
  Globe,
  Loader2,
  Lock,
  Redo2,
  Save,
  Send,
  Undo2,
  User as UserIcon,
} from 'lucide-react';
import { api } from '../api/client';
import type { ChatMessage, SmartForm } from '../types/form';
import { FormRenderer } from './FormRenderer';
import { SmartyAvatar } from './SmartyAvatar';
import { WorkflowVisualizer } from './WorkflowVisualizer';

interface BuilderWorkspaceProps {
  initialForm: SmartForm;
  onSaveForm: (form: SmartForm) => Promise<void> | void;
  onNewForm: () => void;
  onDraftChange?: (form: SmartForm, isDirty: boolean) => void;
}

type PreviewTab = 'form' | 'workflow' | 'json';
type ChatMode = 'form' | 'workflow';

interface BuilderSnapshot {
  form: SmartForm;
  messages: ChatMessage[];
  previewTab: PreviewTab;
  chatMode: ChatMode;
}

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'm-1',
    role: 'assistant',
    content:
      "Hi! I'm Smarty. Describe the form you want to build in plain English, and I'll generate the pages, fields, and validations for you.",
    timestamp: 'Just now',
  },
];

const INITIAL_FORM_PROMPTS = [
  'Create a school admission form for ABC International with student info, guardian contact, and household income',
  'Build an internal expense reimbursement form with category, amount, date, and justification',
  'Create an Annual Tech Summit RSVP form with name, work email, and preferred track',
];

export function BuilderWorkspace({
  initialForm,
  onSaveForm,
  onNewForm,
  onDraftChange,
}: BuilderWorkspaceProps) {
  const [draftForm, setDraftForm] = useState<SmartForm>(initialForm);
  const [hasCreatedForm, setHasCreatedForm] = useState<boolean>(
    initialForm.title !== 'Untitled Form' || initialForm.workflow.length > 0,
  );
  const [isDirty, setIsDirty] = useState(false);
  const [undoStack, setUndoStack] = useState<BuilderSnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<BuilderSnapshot[]>([]);
  const [previewTab, setPreviewTab] = useState<PreviewTab>('form');
  const [chatMode, setChatMode] = useState<ChatMode>('form');
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [hasSentWorkflowMessage, setHasSentWorkflowMessage] = useState(false);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [privacyChoice, setPrivacyChoice] = useState<'public' | 'private'>(
    initialForm.privacy,
  );
  const [allowedEmailsText, setAllowedEmailsText] = useState(
    initialForm.allowedUsers.join(', '),
  );
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    onDraftChange?.(draftForm, isDirty);
  }, [draftForm, isDirty, onDraftChange]);

  const hasSentAnyUserMessage = messages.some((m) => m.role === 'user');

  const workflowSuggestions = useMemo(() => {
    const allFields = draftForm.pages.flatMap((p) => p.fields);
    const numericField = allFields.find((f) => f.input === 'number');
    const suggestions: string[] = [];
    if (numericField) {
      suggestions.push(
        `finance@abc.edu approves if ${numericField.label} is greater than 1000`,
      );
    }
    suggestions.push('principal@abc.edu reviews every submission');
    return suggestions;
  }, [draftForm.pages]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const pushSnapshot = (snapshot: BuilderSnapshot) => {
    setUndoStack((prev) => [...prev, snapshot]);
    setRedoStack([]);
  };

  const handleUndo = () => {
    if (undoStack.length === 0 || isThinking) return;
    const previous = undoStack[undoStack.length - 1];
    setRedoStack((prev) => [
      ...prev,
      { form: draftForm, messages, previewTab, chatMode },
    ]);
    setUndoStack((prev) => prev.slice(0, -1));
    setDraftForm(previous.form);
    setMessages(previous.messages);
    setPreviewTab(previous.previewTab);
    setChatMode(previous.chatMode);
    setIsDirty(true);
    showToast('Reverted form and Smarty chat to previous version');
  };

  const handleRedo = () => {
    if (redoStack.length === 0 || isThinking) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((prev) => [
      ...prev,
      { form: draftForm, messages, previewTab, chatMode },
    ]);
    setRedoStack((prev) => prev.slice(0, -1));
    setDraftForm(next.form);
    setMessages(next.messages);
    setPreviewTab(next.previewTab);
    setChatMode(next.chatMode);
    setIsDirty(true);
    showToast('Restored form and Smarty chat');
  };

  const handleEnterWorkflowMode = () => {
    if (!hasCreatedForm || chatMode === 'workflow') return;
    setChatMode('workflow');
    setHasSentWorkflowMessage(false);
    setPreviewTab('workflow');
    setMessages((prev) => [
      ...prev,
      {
        id: `m-${Date.now()}`,
        role: 'assistant',
        content:
          'Switched to Workflow mode. Tell me who should approve submissions (by email) and any conditions based on your form fields.',
        timestamp: 'Just now',
      },
    ]);
  };

  const handleBackToFormMode = () => {
    if (chatMode === 'form') return;
    setChatMode('form');
    setPreviewTab('form');
  };

  const handleSend = async (promptText?: string) => {
    const text = (promptText ?? input).trim();
    if (!text || isThinking) return;

    const preTurnSnapshot: BuilderSnapshot = {
      form: draftForm,
      messages,
      previewTab,
      chatMode,
    };

    const userMsg: ChatMessage = {
      id: `m-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: 'Just now',
    };

    const historyPayload = messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, userMsg]);
    if (!promptText) setInput('');

    // If user is in form mode and asks to start building the workflow without specifying approvers yet,
    // switch to workflow mode locally instead of making a redundant LLM call.
    const wantsWorkflowStart =
      chatMode === 'form' &&
      hasCreatedForm &&
      /\bworkflow\b/i.test(text) &&
      !text.includes('@');

    if (wantsWorkflowStart) {
      setChatMode('workflow');
      setHasSentWorkflowMessage(false);
      setPreviewTab('workflow');
      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now() + 1}`,
          role: 'assistant',
          content:
            'Switched to Workflow mode. Tell me who should approve submissions (by email) and any conditions based on your form fields.',
          timestamp: 'Just now',
        },
      ]);
      return;
    }

    const wantsFormReturn =
      chatMode === 'workflow' &&
      /\bform\b.*\bmode\b|\bback to form\b|\bedit(ing)? (the )?form\b/i.test(text);

    if (wantsFormReturn) {
      setChatMode('form');
      setPreviewTab('form');
      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now() + 1}`,
          role: 'assistant',
          content:
            'Switched back to Form mode. Your existing workflow steps are preserved.',
          timestamp: 'Just now',
        },
      ]);
      return;
    }

    if (chatMode === 'workflow') {
      setHasSentWorkflowMessage(true);
    }
    setIsThinking(true);

    try {
      const res = await api.aiChat({
        mode: chatMode,
        message: text,
        history: historyPayload,
        currentForm: draftForm,
      });

      if (res.updatedForm) {
        pushSnapshot(preTurnSnapshot);
        setDraftForm({
          ...res.updatedForm,
          id: draftForm.id,
          createdBy: draftForm.createdBy,
          status: draftForm.status,
          privacy: draftForm.privacy,
          allowedUsers: draftForm.allowedUsers,
          workflow:
            chatMode === 'form' ? draftForm.workflow : res.updatedForm.workflow,
        });
        setHasCreatedForm(true);
        setIsDirty(true);
        setPreviewTab(chatMode === 'workflow' ? 'workflow' : 'form');
      } else if (res.updatedWorkflow) {
        pushSnapshot(preTurnSnapshot);
        setDraftForm({
          ...draftForm,
          workflow: res.updatedWorkflow,
        });
        setIsDirty(true);
        setPreviewTab('workflow');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now() + 1}`,
          role: 'assistant',
          content: res.reply,
          timestamp: 'Just now',
        },
      ]);
    } catch (err) {
      const errMsg =
        err instanceof Error && err.message
          ? err.message
          : "I couldn't reach the AI model right now. Please try again in a moment.";
      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now() + 1}`,
          role: 'assistant',
          content: errMsg,
          timestamp: 'Just now',
        },
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  const handleSaveDraft = async () => {
    setIsSaving(true);
    try {
      const saved: SmartForm = {
        ...draftForm,
        status: 'draft',
        updatedAt: new Date().toISOString(),
      };
      setDraftForm(saved);
      await onSaveForm(saved);
      setIsDirty(false);
      showToast(`Form "${saved.title}" saved as draft`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmPublish = async () => {
    setIsSaving(true);
    try {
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
      await onSaveForm(published);
      setIsDirty(false);
      setShowPublishModal(false);
      showToast(`Published as ${privacyChoice} form`);
    } finally {
      setIsSaving(false);
    }
  };

  const showInitialPrompts = chatMode === 'form' && !hasSentAnyUserMessage;
  const showWorkflowPrompts = chatMode === 'workflow' && !hasSentWorkflowMessage;

  return (
    <div className="flex h-[calc(100vh-8.5rem)] min-h-[580px] flex-col gap-4 lg:flex-row">
      {/* Left Pane: Smarty AI Chat */}
      <div className="flex w-full flex-col rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:w-[42%]">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <SmartyAvatar className="h-9 w-9 shrink-0" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Smarty
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {chatMode === 'workflow'
                  ? 'Configuring approval workflow'
                  : 'AI Form & Workflow Architect'}
              </p>
            </div>
          </div>

          {hasCreatedForm && (
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
              <button
                type="button"
                onClick={handleBackToFormMode}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  chatMode === 'form'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                Form
              </button>
              <button
                type="button"
                onClick={handleEnterWorkflowMode}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  chatMode === 'workflow'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                Workflow
              </button>
            </div>
          )}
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
                    : ''
                }`}
              >
                {m.role === 'user' ? (
                  <UserIcon className="h-3.5 w-3.5" />
                ) : (
                  <SmartyAvatar className="h-7 w-7" />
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

          {isThinking && (
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
              Smarty is thinking...
            </div>
          )}
        </div>

        {/* Suggested prompts (only before first message in current mode) */}
        {(showInitialPrompts || showWorkflowPrompts) && (
          <div className="border-t border-slate-100 px-4 pt-2.5 pb-1 dark:border-slate-800">
            <p className="mb-1.5 text-[11px] font-medium text-slate-400 dark:text-slate-500">
              Try asking Smarty:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(showWorkflowPrompts ? workflowSuggestions : INITIAL_FORM_PROMPTS).map(
                (q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={isThinking}
                    onClick={() => handleSend(q)}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-left text-[11px] font-medium text-slate-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-blue-600 dark:hover:bg-blue-950/60 dark:hover:text-blue-300 transition-colors"
                  >
                    {q}
                  </button>
                ),
              )}
            </div>
          </div>
        )}

        {/* Input bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2 border-t border-slate-100 p-3 dark:border-slate-800"
        >
          <input
            type="text"
            value={input}
            disabled={isThinking}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              chatMode === 'workflow'
                ? 'Describe approval steps & conditions...'
                : 'Describe a form or ask Smarty to edit fields...'
            }
            className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-950 dark:focus:ring-blue-900/40"
          />
          <button
            type="submit"
            disabled={isThinking || !input.trim()}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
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
            {hasCreatedForm && (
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
            )}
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

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onNewForm}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-all duration-150 hover:bg-slate-50 active:scale-[0.97] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              New
            </button>
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0 || isThinking}
              title="Undo last AI edit and sync chat"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-all duration-150 hover:bg-slate-50 active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Undo2 className="h-3.5 w-3.5" />
              Undo
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={redoStack.length === 0 || isThinking}
              title="Redo AI edit and sync chat"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-all duration-150 hover:bg-slate-50 active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Redo2 className="h-3.5 w-3.5" />
              Redo
            </button>
            {hasCreatedForm && (
              <button
                type="button"
                onClick={handleEnterWorkflowMode}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <GitBranch className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                Create Workflow
              </button>
            )}
            <button
              type="button"
              disabled={isSaving || !hasCreatedForm}
              title={!hasCreatedForm ? 'Create a form with Smarty first' : 'Save as draft'}
              onClick={handleSaveDraft}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-all duration-150 hover:bg-slate-50 active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Save className="h-3.5 w-3.5" />
              Save Draft
            </button>
            <button
              type="button"
              disabled={isSaving || !hasCreatedForm}
              title={!hasCreatedForm ? 'Create a form with Smarty first' : 'Publish form'}
              onClick={() => setShowPublishModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white transition-all duration-150 hover:bg-blue-700 active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed"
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
                disabled={isSaving}
                onClick={handleConfirmPublish}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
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
