import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api, getStoredToken, setStoredToken } from './client';

describe('api client', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('stores and clears JWT token in localStorage', () => {
    expect(getStoredToken()).toBeNull();
    setStoredToken('abc.123');
    expect(getStoredToken()).toBe('abc.123');
    setStoredToken(null);
    expect(getStoredToken()).toBeNull();
  });

  it('attaches Authorization header and parses JSON responses', async () => {
    setStoredToken('tok-1');
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ id: 'u1', email: 'a@b.com', name: 'A' }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const user = await api.me();
    expect(user.email).toBe('a@b.com');
    const [, init] = fetchMock.mock.calls[0];
    expect((init.headers as Headers).get('Authorization')).toBe('Bearer tok-1');
  });

  it('clears token and dispatches unauthorized event on 401 for non-auth routes', async () => {
    setStoredToken('expired-tok');
    const handler = vi.fn();
    window.addEventListener('smartformer:unauthorized', handler);

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        json: async () => ({ detail: 'Invalid or expired authentication token.' }),
      }),
    );

    await expect(api.listForms('public')).rejects.toThrow(
      'Invalid or expired authentication token.',
    );
    expect(getStoredToken()).toBeNull();
    expect(handler).toHaveBeenCalledTimes(1);

    window.removeEventListener('smartformer:unauthorized', handler);
  });

  it('covers auth, forms, submissions, ai, and settings endpoints', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({}),
    });
    vi.stubGlobal('fetch', fetchMock);

    await api.login('a@b.com', 'pass');
    await api.register('A', 'a@b.com', 'pass');
    await api.demoUsers();
    await api.listForms('mine', 'abc');
    await api.createForm({
      id: 'f1',
      title: 'T',
      pages: [],
      workflow: [],
      status: 'draft',
      privacy: 'public',
      allowedUsers: [],
    });
    await api.updateForm('f1', { title: 'T2' });
    await api.submitForm('f1', { x: 1 });
    await api.listFormSubmissions('f1');
    await api.listPendingActions();
    await api.listMySubmissions();
    await api.actOnSubmission('s1', 'approved', 'ok');
    await api.aiChat({ mode: 'form', message: 'hi', history: [] });
    await api.getAgentSettings();
    await api.updateAgentSettings({ baseUrl: 'https://x', modelName: 'm' });
    await api.resetAgentSettings();
    await api.testAgentConnection({ baseUrl: 'https://x', modelName: 'm' });

    expect(fetchMock).toHaveBeenCalledTimes(16);
  });
});
