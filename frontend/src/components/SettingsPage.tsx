import { useEffect, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  PlugZap,
  RotateCcw,
  Save,
  Settings,
} from 'lucide-react';
import { type AgentSettings, api } from '../api/client';

type SettingsSection = 'agent';

export function SettingsPage() {
  const [section, setSection] = useState<SettingsSection>('agent');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  const [baseUrl, setBaseUrl] = useState('');
  const [modelName, setModelName] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);

  const [currentMeta, setCurrentMeta] = useState<AgentSettings | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    api
      .getAgentSettings()
      .then((data) => {
        setCurrentMeta(data);
        setBaseUrl(data.baseUrl);
        setModelName(data.modelName);
      })
      .catch((err) => {
        setErrorMsg(
          err instanceof Error ? err.message : 'Failed to load agent settings.',
        );
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const updated = await api.updateAgentSettings({
        baseUrl: baseUrl.trim(),
        modelName: modelName.trim(),
        apiKey: apiKey.trim() || undefined,
      });
      setCurrentMeta(updated);
      setApiKey('');
      setStatusMsg('Agent configuration saved. Smarty will use these settings on the next message.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const res = await api.testAgentConnection({
        baseUrl: baseUrl.trim(),
        modelName: modelName.trim(),
        apiKey: apiKey.trim() || undefined,
      });
      setStatusMsg(res.message);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Connection test failed.');
    } finally {
      setTesting(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const reset = await api.resetAgentSettings();
      setCurrentMeta(reset);
      setBaseUrl(reset.baseUrl);
      setModelName(reset.modelName);
      setApiKey('');
      setStatusMsg('Reverted to server default (.env) configuration.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to reset settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
          Settings
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Configure your SmartFormer workspace and AI model provider.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-12">
        {/* Settings Sub-menu */}
        <div className="md:col-span-3">
          <div className="rounded-xl border border-slate-200 bg-white p-2 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setSection('agent')}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                section === 'agent'
                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300'
                  : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800'
              }`}
            >
              <Bot className="h-4 w-4" />
              Agent (LLM)
            </button>
          </div>
        </div>

        {/* Agent Panel */}
        <div className="md:col-span-9">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/70 dark:text-blue-400">
                  <Settings className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Smarty Agent Model & Endpoint
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Switch to any OpenAI-compatible endpoint, API key, or model if credits run out.
                  </p>
                </div>
              </div>

              {currentMeta && (
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    currentMeta.usingCustomConfig
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {currentMeta.usingCustomConfig ? 'Custom Override' : 'Server Default (.env)'}
                </span>
              )}
            </div>

            {loading ? (
              <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                Loading agent settings...
              </p>
            ) : (
              <form onSubmit={handleSave} className="mt-5 space-y-4">
                {/* Quick Provider Presets */}
                <div>
                  <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Quick Presets
                  </span>
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setBaseUrl('https://openrouter.ai/api/v1');
                        setModelName('nvidia/nemotron-3-ultra-550b-a55b:free');
                      }}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-blue-600"
                    >
                      OpenRouter (Free Nvidia)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setBaseUrl('https://openrouter.ai/api/v1');
                        setModelName('openai/gpt-4o-mini');
                      }}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-blue-600"
                    >
                      OpenRouter (GPT-4o mini)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setBaseUrl('https://api.openai.com/v1');
                        setModelName('gpt-4o-mini');
                      }}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-blue-600"
                    >
                      OpenAI Direct
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setBaseUrl(
                          'https://generativelanguage.googleapis.com/v1beta/openai/',
                        );
                        setModelName('gemini-2.5-flash');
                      }}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-blue-600"
                    >
                      Google Gemini
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    API Endpoint (Base URL)
                  </label>
                  <input
                    type="url"
                    required
                    value={baseUrl}
                    onChange={(e) => setBaseUrl(e.target.value)}
                    placeholder="https://openrouter.ai/api/v1"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:ring-blue-900/40"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Model Name
                  </label>
                  <input
                    type="text"
                    required
                    value={modelName}
                    onChange={(e) => setModelName(e.target.value)}
                    placeholder="openai/gpt-4o-mini"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 font-mono text-xs text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:ring-blue-900/40"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                      <KeyRound className="h-3.5 w-3.5 text-slate-400" />
                      API Key
                    </label>
                    {currentMeta?.apiKeyPreview && (
                      <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
                        Active: {currentMeta.apiKeyPreview}
                      </span>
                    )}
                  </div>
                  <div className="relative mt-1">
                    <input
                      type={showKey ? 'text' : 'password'}
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      placeholder="Leave blank to keep existing key"
                      className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-10 pl-3.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:ring-blue-900/40"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((s) => !s)}
                      aria-label={showKey ? 'Hide API key' : 'Show API key'}
                      className="absolute top-2.5 right-3 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                      {showKey ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {statusMsg && (
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    {statusMsg}
                  </div>
                )}

                {errorMsg && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300">
                    {errorMsg}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <button
                    type="button"
                    disabled={saving || !currentMeta?.usingCustomConfig}
                    onClick={handleReset}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-all duration-150 hover:bg-slate-50 active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset to Default
                  </button>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={saving || testing}
                      onClick={handleTestConnection}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-all duration-150 hover:bg-slate-50 active:scale-[0.97] disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      <PlugZap className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                      {testing ? 'Testing...' : 'Test Connection'}
                    </button>
                    <button
                      type="submit"
                      disabled={saving || testing}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-all duration-150 hover:bg-blue-700 active:scale-[0.97] disabled:opacity-50"
                    >
                      <Save className="h-3.5 w-3.5" />
                      {saving ? 'Saving...' : 'Save Settings'}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
