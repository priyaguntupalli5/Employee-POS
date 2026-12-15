import { storage } from './storage';

/**
 * The POS backend: the same server the POS website uses. The app signs in as the employee
 * (their own POS username and password) and calls the POS's existing endpoints, so every
 * photo and move is saved straight into the POS under that employee's login and store.
 */
export const POS_URL = (process.env.EXPO_PUBLIC_POS_URL ?? 'http://localhost:5000').replace(/\/$/, '');

const TOKEN_KEY = 'evergreen-staff.token';

let token: string | null = null;
let onSignedOut: (() => void) | null = null;

export class PosError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
  }
}

export const posSession = {
  async load() {
    token = await storage.get(TOKEN_KEY);
    return token;
  },
  async save(next: string) {
    token = next;
    await storage.set(TOKEN_KEY, next);
  },
  async clear() {
    token = null;
    await storage.remove(TOKEN_KEY);
  },
  onSignedOut(fn: () => void) {
    onSignedOut = fn;
  },
};

/** Full address of a POS image ("/uploads/jewelry/R123-1.jpg" → "https://pos.../uploads/..."). */
export function imageUrl(url: string | undefined | null) {
  if (!url) return undefined;
  if (/^(https?:|data:|blob:|file:)/.test(url)) return url;
  return `${POS_URL}${url.startsWith('/') ? '' : '/'}${url}`;
}

/** Turns the POS's answers into words an employee on the shop floor can act on. */
function friendly(status: number, body: any): PosError {
  const code = body?.code as string | undefined;
  if (code === 'STORE_CLOSED')
    return new PosError(status, 'The store is closed in the POS, so changes are paused. Open the store on the POS website, then try again.', code);
  if (code === 'PASSWORD_CHANGE_REQUIRED')
    return new PosError(status, 'Your POS password needs to be changed. Sign in on the POS website once to set a new one, then come back.', code);
  if (status === 401) return new PosError(status, body?.error === 'Invalid credentials' ? 'That username or password is not right.' : 'Please sign in again.', code);
  if (status === 403) return new PosError(status, body?.error ?? 'Your POS role is not allowed to do this. Ask a manager.', code);
  if (status === 404) return new PosError(status, body?.error ?? 'Not found in the POS.', code);
  if (status === 429) return new PosError(status, body?.error ?? 'Too many tries. Wait a minute and try again.', code);
  return new PosError(status, body?.error ?? 'The POS had a problem. Try again in a moment.', code);
}

type Init = { method?: string; body?: unknown; form?: FormData };

export async function pos<T = any>(path: string, init: Init = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (init.body !== undefined) headers['Content-Type'] = 'application/json';

  let res: Response;
  try {
    res = await fetch(`${POS_URL}/api${path}`, {
      method: init.method ?? (init.body !== undefined || init.form ? 'POST' : 'GET'),
      headers,
      body: init.form ?? (init.body === undefined ? undefined : JSON.stringify(init.body)),
    });
  } catch {
    throw new PosError(0, 'Cannot reach the POS. Check the Wi-Fi and try again.');
  }

  // The POS hands back a fresh login on busy sessions; keep it so the employee stays signed in.
  const refreshed = res.headers.get('X-Refreshed-Token');
  if (refreshed) posSession.save(refreshed);

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = friendly(res.status, body);
    if (res.status === 401 && token && !path.startsWith('/auth/')) {
      await posSession.clear();
      onSignedOut?.();
    }
    throw error;
  }
  return body as T;
}
