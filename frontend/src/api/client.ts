import type { FormSubmission, SmartForm, SmartWorkflowStep, User } from '../types/form';

const TOKEN_KEY = 'smartformer-token';
const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (typeof errBody?.detail === 'string') {
        message = errBody.detail;
      } else if (errBody?.detail?.message) {
        message = errBody.detail.message;
      }
    } catch {
      // ignore non-JSON error
    }
    throw new Error(message);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

export interface AIChatResponse {
  reply: string;
  updatedForm?: SmartForm | null;
  updatedWorkflow?: SmartWorkflowStep[] | null;
}

export interface AIChatRequest {
  mode: 'form' | 'workflow';
  message: string;
  history: { role: 'user' | 'assistant'; content: string }[];
  currentForm?: SmartForm;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export const api = {
  // Auth
  login: (email: string, password: string) =>
    request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (name: string, email: string, password: string) =>
    request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    }),

  me: () => request<User>('/api/auth/me'),

  demoUsers: () => request<User[]>('/api/auth/demo-users'),

  // Forms
  listForms: (scope: 'public' | 'private' | 'mine', q = '') =>
    request<SmartForm[]>(
      `/api/forms?scope=${encodeURIComponent(scope)}&q=${encodeURIComponent(q)}`,
    ),

  createForm: (form: SmartForm) =>
    request<SmartForm>('/api/forms', {
      method: 'POST',
      body: JSON.stringify(form),
    }),

  updateForm: (formId: string, form: Partial<SmartForm>) =>
    request<SmartForm>(`/api/forms/${encodeURIComponent(formId)}`, {
      method: 'PUT',
      body: JSON.stringify(form),
    }),

  // Submissions
  submitForm: (formId: string, data: Record<string, unknown>) =>
    request<FormSubmission>(`/api/forms/${encodeURIComponent(formId)}/submit`, {
      method: 'POST',
      body: JSON.stringify({ data }),
    }),

  listFormSubmissions: (formId: string) =>
    request<FormSubmission[]>(`/api/forms/${encodeURIComponent(formId)}/submissions`),

  listPendingActions: () => request<FormSubmission[]>('/api/submissions/pending'),

  listMySubmissions: () => request<FormSubmission[]>('/api/submissions/mine'),

  actOnSubmission: (
    submissionId: string,
    decision: 'approved' | 'rejected',
    comment?: string,
  ) =>
    request<FormSubmission>(`/api/submissions/${encodeURIComponent(submissionId)}/action`, {
      method: 'POST',
      body: JSON.stringify({ decision, comment }),
    }),

  // AI Agent (Smarty)
  aiChat: (payload: AIChatRequest) =>
    request<AIChatResponse>('/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
