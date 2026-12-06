import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileText,
  FolderKanban,
  Globe,
  Home,
  Inbox,
  Info,
  Lock,
  LogOut,
  Moon,
  Plus,
  Search,
  Sparkles,
  Sun,
  XCircle,
} from 'lucide-react';
import { api, getStoredToken, setStoredToken } from './api/client';
import { AboutPage } from './components/AboutPage';
import { BuilderWorkspace } from './components/BuilderWorkspace';
import { FormRenderer } from './components/FormRenderer';
import { type AppNavTab, HomePage } from './components/HomePage';
import { LoginScreen } from './components/LoginScreen';
import { SmartyAvatar } from './components/SmartyAvatar';
import { WorkflowVisualizer } from './components/WorkflowVisualizer';
import type { FormSubmission, SmartForm, User } from './types/form';

function createBlankForm(userEmail: string): SmartForm {
  return {
    id: `form-${Date.now()}`,
    title: 'Untitled Form',
    description: 'Describe what you want to build in Smarty chat on the left.',
    status: 'draft',
    privacy: 'public',
    allowedUsers: [],
    createdBy: userEmail,
    pages: [
      {
        id: 'page-1',
        name: 'Page 1',
        title: 'General Information',
        fields: [
          {
            id: 'full_name',
            label: 'Full Name',
            input: 'text',
            placeholder: 'Enter your name',
            validation: { required: true, minLength: 2 },
          },
        ],
      },
    ],
    workflow: [],
  };
}

export function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('smartformer-theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('smartformer-theme', theme);
  }, [theme]);

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState(true);

  const [activeTab, setActiveTab] = useState<AppNavTab>('home');
  const [publicForms, setPublicForms] = useState<SmartForm[]>([]);
  const [privateForms, setPrivateForms] = useState<SmartForm[]>([]);
  const [myForms, setMyForms] = useState<SmartForm[]>([]);
  const [pendingActions, setPendingActions] = useState<FormSubmission[]>([]);
  const [mySubmissions, setMySubmissions] = useState<FormSubmission[]>([]);
  const [builderForm, setBuilderForm] = useState<SmartForm | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFillForm, setActiveFillForm] = useState<SmartForm | null>(null);
  const [inspectForm, setInspectForm] = useState<SmartForm | null>(null);
  const [inspectSubmissions, setInspectSubmissions] = useState<FormSubmission[]>([]);
  const [actionComments, setActionComments] = useState<Record<string, string>>({});
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  const showBanner = (msg: string) => {
    setBannerMessage(msg);
    setTimeout(() => setBannerMessage(null), 4000);
  };

  const refreshData = useCallback(async () => {
    if (!currentUser) return;
    try {
      const [pub, priv, mine, pending, mySubs] = await Promise.all([
        api.listForms('public', searchQuery),
        api.listForms('private'),
        api.listForms('mine'),
        api.listPendingActions(),
        api.listMySubmissions(),
      ]);
      setPublicForms(pub);
      setPrivateForms(priv);
      setMyForms(mine);
      setPendingActions(pending);
      setMySubmissions(mySubs);
    } catch (err) {
      showBanner(err instanceof Error ? err.message : 'Failed to load data from server.');
    }
  }, [currentUser, searchQuery]);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setAuthChecking(false);
      return;
    }
    api
      .me()
      .then((user) => {
        setCurrentUser(user);
        setBuilderForm((prev) => prev ?? createBlankForm(user.email));
      })
      .catch(() => {
        setStoredToken(null);
      })
      .finally(() => setAuthChecking(false));
  }, []);

  useEffect(() => {
    if (currentUser) {
      refreshData();
    }
  }, [currentUser, refreshData]);

  const handleAuthenticated = (user: User) => {
    setCurrentUser(user);
    setBuilderForm(createBlankForm(user.email));
    setActiveTab('home');
  };

  const handleLogout = () => {
    setStoredToken(null);
    setCurrentUser(null);
    setBuilderForm(null);
    setActiveFillForm(null);
    setInspectForm(null);
  };

  const handleSaveForm = async (saved: SmartForm) => {
    try {
      const existsInMine = myForms.some((f) => f.id === saved.id);
      const persisted = existsInMine
        ? await api.updateForm(saved.id, saved)
        : await api.createForm(saved);
      setBuilderForm(persisted);
      await refreshData();
      showBanner(
        persisted.status === 'published'
          ? `Published "${persisted.title}" (${persisted.privacy}).`
          : `Saved draft "${persisted.title}".`,
      );
    } catch (err) {
      showBanner(err instanceof Error ? err.message : 'Failed to save form.');
    }
  };

  const handleFormSubmit = async (form: SmartForm, data: Record<string, unknown>) => {
    try {
      const created = await api.submitForm(form.id, data);
      setActiveFillForm(null);
      setActiveTab('status');
      await refreshData();
      showBanner(
        created.status === 'approved'
          ? `Submitted "${form.title}" — auto-approved.`
          : `Submitted "${form.title}" — routed to ${
              created.history[created.currentStepIndex!]?.approverEmail ?? 'approver'
            }.`,
      );
    } catch (err) {
      showBanner(err instanceof Error ? err.message : 'Submission failed.');
    }
  };

  const handleApprovalDecision = async (
    submissionId: string,
    decision: 'approved' | 'rejected',
  ) => {
    try {
      const comment = actionComments[submissionId]?.trim() || undefined;
      await api.actOnSubmission(submissionId, decision, comment);
      await refreshData();
      showBanner(
        decision === 'approved'
          ? 'Submission approved and advanced.'
          : 'Submission rejected.',
      );
    } catch (err) {
      showBanner(err instanceof Error ? err.message : 'Failed to record decision.');
    }
  };

  const handleInspectForm = async (form: SmartForm) => {
    setInspectForm(form);
    try {
      const subs = await api.listFormSubmissions(form.id);
      setInspectSubmissions(subs);
    } catch (err) {
      showBanner(err instanceof Error ? err.message : 'Failed to load submissions.');
    }
  };

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm text-slate-500 dark:bg-slate-950 dark:text-slate-400">
        Loading SmartFormer...
      </div>
    );
  }

  if (!currentUser) {
    return (
      <LoginScreen
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  const navItems: {
    id: AppNavTab;
    label: string;
    icon: typeof Sparkles;
    badge?: number;
  }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'create', label: 'Create Form & Workflow', icon: Sparkles },
    { id: 'public', label: 'Public Forms', icon: Globe },
    { id: 'private', label: 'Private Forms', icon: Lock },
    { id: 'mine', label: 'My Forms', icon: FolderKanban },
    {
      id: 'pending',
      label: 'Pending Actions',
      icon: Inbox,
      badge: pendingActions.length > 0 ? pendingActions.length : undefined,
    },
    { id: 'status', label: 'Workflow Status', icon: Activity },
    { id: 'about', label: 'About', icon: Info },
  ];

  const navigateTo = (tab: AppNavTab) => {
    setActiveTab(tab);
    setActiveFillForm(null);
    setInspectForm(null);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-slate-900 dark:bg-slate-950 dark:text-slate-100 md:flex-row">
      {/* Sidebar */}
      <aside className="flex w-full shrink-0 flex-col border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 md:w-64 md:border-r md:border-b-0">
        <div className="flex h-14 items-center justify-between border-b border-slate-100 px-5 dark:border-slate-800">
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="flex items-center gap-2.5 text-left transition-opacity hover:opacity-85"
          >
            <SmartyAvatar className="h-8 w-8 shrink-0" />
            <div>
              <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100">
                SmartFormer
              </span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                AI Forms & Workflows
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            title={theme === 'light' ? 'Switch to night mode' : 'Switch to day mode'}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white transition-colors"
          >
            {theme === 'light' ? (
              <Moon className="h-4 w-4" />
            ) : (
              <Sun className="h-4 w-4 text-amber-400" />
            )}
          </button>
        </div>

        <nav className="flex gap-1 overflow-x-auto p-3 md:flex-col">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`flex items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 ${
                      active
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  />
                  {item.label}
                </span>
                {item.badge !== undefined && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Authenticated User Footer */}
        <div className="mt-auto border-t border-slate-100 p-4 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                {currentUser.name}
              </p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {currentUser.email}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-6">
        {bannerMessage && (
          <div className="mb-4 flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm text-blue-900 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-200">
            <span>{bannerMessage}</span>
            <button
              type="button"
              onClick={() => setBannerMessage(null)}
              className="text-xs font-medium text-blue-700 hover:underline dark:text-blue-300"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeTab === 'home' && (
          <HomePage
            user={currentUser}
            counts={{
              publicForms: publicForms.length,
              privateForms: privateForms.length,
              myForms: myForms.length,
              pendingActions: pendingActions.length,
              mySubmissions: mySubmissions.length,
            }}
            onNavigate={navigateTo}
          />
        )}

        {activeTab === 'about' && <AboutPage onNavigate={navigateTo} />}

        {activeTab === 'create' && builderForm && (
          <BuilderWorkspace
            key={builderForm.id}
            initialForm={builderForm}
            onSaveForm={handleSaveForm}
          />
        )}

        {/* Public or Private Forms Filling View */}
        {(activeTab === 'public' || activeTab === 'private') && activeFillForm && (
          <div className="mx-auto max-w-2xl">
            <button
              type="button"
              onClick={() => setActiveFillForm(null)}
              className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to {activeTab === 'public' ? 'Public Forms' : 'Private Forms'}
            </button>
            <FormRenderer
              form={activeFillForm}
              mode="fill"
              onSubmit={(data) => handleFormSubmit(activeFillForm, data)}
            />
          </div>
        )}

        {/* Public Forms Catalog */}
        {activeTab === 'public' && !activeFillForm && (
          <div className="mx-auto max-w-5xl space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                  Public Forms
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Open forms anyone can discover and submit.
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search public forms..."
                  className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-blue-900/40"
                />
              </div>
            </div>

            <FormCardGrid
              forms={publicForms}
              emptyText="No public forms match your search."
              actionLabel="Fill form"
              onSelect={setActiveFillForm}
            />
          </div>
        )}

        {/* Private Forms Catalog */}
        {activeTab === 'private' && !activeFillForm && (
          <div className="mx-auto max-w-5xl space-y-5">
            <div>
              <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                Private Forms
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Forms explicitly shared with{' '}
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  {currentUser.email}
                </span>
                .
              </p>
            </div>
            <FormCardGrid
              forms={privateForms}
              emptyText="No private forms have been shared with your account."
              actionLabel="Fill form"
              onSelect={setActiveFillForm}
            />
          </div>
        )}

        {/* My Forms */}
        {activeTab === 'mine' && (
          <div className="mx-auto max-w-5xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                  My Forms
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Drafts and published forms created by {currentUser.name}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setBuilderForm(createBlankForm(currentUser.email));
                  setActiveTab('create');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" />
                New Form
              </button>
            </div>

            {inspectForm ? (
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => setInspectForm(null)}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to My Forms
                </button>
                <div className="grid gap-6 lg:grid-cols-2">
                  <div>
                    <h2 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                      Workflow Configuration
                    </h2>
                    <WorkflowVisualizer form={inspectForm} />
                  </div>
                  <div>
                    <h2 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                      Submissions ({inspectSubmissions.length})
                    </h2>
                    <div className="space-y-3">
                      {inspectSubmissions.map((sub) => (
                        <div
                          key={sub.id}
                          className="rounded-xl border border-slate-200 bg-white p-4 text-sm dark:border-slate-800 dark:bg-slate-900"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-slate-900 dark:text-slate-100">
                              {sub.submittedBy}
                            </span>
                            <StatusBadge status={sub.status} />
                          </div>
                          <pre className="mt-2 max-h-40 overflow-auto rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700 dark:bg-slate-950 dark:text-slate-300">
                            {JSON.stringify(sub.data, null, 2)}
                          </pre>
                        </div>
                      ))}
                      {inspectSubmissions.length === 0 && (
                        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
                          No submissions yet for this form.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {myForms.map((f) => (
                  <div
                    key={f.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            f.status === 'published'
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                          }`}
                        >
                          {f.status === 'published' ? 'Published' : 'Draft'}
                        </span>
                        <span className="text-xs text-slate-400 dark:text-slate-500">
                          {f.privacy === 'public' ? 'Public' : 'Private'}
                        </span>
                      </div>
                      <h3 className="mt-2.5 text-base font-semibold text-slate-900 dark:text-slate-100">
                        {f.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {f.pages.length} {f.pages.length === 1 ? 'page' : 'pages'} ·{' '}
                        {f.workflow.length} workflow steps
                      </p>
                    </div>
                    <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          setBuilderForm(f);
                          setActiveTab('create');
                        }}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        Open in Builder
                      </button>
                      <button
                        type="button"
                        onClick={() => handleInspectForm(f)}
                        className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700"
                      >
                        View Responses
                      </button>
                    </div>
                  </div>
                ))}
                {myForms.length === 0 && (
                  <div className="col-span-full rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
                    You haven't created any forms yet.
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Pending Actions */}
        {activeTab === 'pending' && (
          <div className="mx-auto max-w-4xl space-y-5">
            <div>
              <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                Pending Actions
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Submissions waiting for approval from{' '}
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  {currentUser.email}
                </span>
                .
              </p>
            </div>

            {pendingActions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
                No approvals pending with you right now.
              </div>
            ) : (
              <div className="space-y-4">
                {pendingActions.map((sub) => {
                  const currentStep = sub.history[sub.currentStepIndex!];
                  return (
                    <div
                      key={sub.id}
                      className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-950/70 dark:text-blue-300">
                            Step: {currentStep.stepName}
                          </span>
                          <h3 className="mt-1.5 text-base font-semibold text-slate-900 dark:text-slate-100">
                            {sub.formTitle}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Submitted by {sub.submittedBy}
                          </p>
                        </div>
                        <StatusBadge status={sub.status} />
                      </div>

                      <div className="mt-4 grid gap-2 rounded-lg bg-slate-50 p-3.5 dark:bg-slate-950 sm:grid-cols-2">
                        {Object.entries(sub.data).map(([k, v]) => (
                          <div key={k} className="text-xs">
                            <span className="font-mono text-slate-500 dark:text-slate-400">
                              {k}:{' '}
                            </span>
                            <span className="font-medium text-slate-900 dark:text-slate-100">
                              {Array.isArray(v) ? v.join(', ') : String(v)}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
                        <input
                          type="text"
                          value={actionComments[sub.id] ?? ''}
                          onChange={(e) =>
                            setActionComments((prev) => ({
                              ...prev,
                              [sub.id]: e.target.value,
                            }))
                          }
                          placeholder="Optional review comment..."
                          className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleApprovalDecision(sub.id, 'rejected')}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-950"
                          >
                            <XCircle className="h-4 w-4" />
                            Reject
                          </button>
                          <button
                            type="button"
                            onClick={() => handleApprovalDecision(sub.id, 'approved')}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            Approve
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Workflow Status */}
        {activeTab === 'status' && (
          <div className="mx-auto max-w-4xl space-y-5">
            <div>
              <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                Workflow Status
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Track forms submitted by{' '}
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  {currentUser.email}
                </span>
                .
              </p>
            </div>

            {mySubmissions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
                No submissions found for your account yet.
              </div>
            ) : (
              <div className="space-y-4">
                {mySubmissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                          {sub.formTitle}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Submission ID: <span className="font-mono">{sub.id}</span>
                        </p>
                      </div>
                      <StatusBadge status={sub.status} />
                    </div>

                    {sub.history.length > 0 && (
                      <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                        {sub.history.map((step, idx) => (
                          <div
                            key={step.stepId}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs dark:bg-slate-950"
                          >
                            <div className="flex items-center gap-2">
                              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-[11px] font-semibold text-slate-700 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                                {idx + 1}
                              </span>
                              <span className="font-medium text-slate-900 dark:text-slate-100">
                                {step.stepName}
                              </span>
                              <span className="text-slate-500 dark:text-slate-400">
                                ({step.approverEmail})
                              </span>
                            </div>
                            <span
                              className={`font-semibold capitalize ${
                                step.decision === 'approved'
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : step.decision === 'rejected'
                                    ? 'text-rose-700 dark:text-rose-400'
                                    : step.decision === 'skipped'
                                      ? 'text-slate-400 dark:text-slate-500'
                                      : 'text-amber-700 dark:text-amber-400'
                              }`}
                            >
                              {step.decision}
                              {step.comment ? ` — "${step.comment}"` : ''}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

function FormCardGrid({
  forms,
  emptyText,
  actionLabel,
  onSelect,
}: {
  forms: SmartForm[];
  emptyText: string;
  actionLabel: string;
  onSelect: (form: SmartForm) => void;
}) {
  if (forms.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
        {emptyText}
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {forms.map((form) => (
        <div
          key={form.id}
          className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
                <FileText className="h-4 w-4" />
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {form.pages.length} {form.pages.length === 1 ? 'page' : 'pages'}
              </span>
            </div>
            <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-slate-100">
              {form.title}
            </h3>
            {form.description && (
              <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                {form.description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onSelect(form)}
            className="mt-4 w-full rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            {actionLabel}
          </button>
        </div>
      ))}
    </div>
  );
}

function StatusBadge({ status }: { status: FormSubmission['status'] }) {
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

export default App;
