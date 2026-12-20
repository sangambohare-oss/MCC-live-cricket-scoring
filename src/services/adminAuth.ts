// Client helper for server-verified admin authentication.
// Session Bearer token is kept strictly in JS memory (never localStorage/sessionStorage).

export interface AdminStatus {
  configured: boolean;
  source: 'env' | 'claimed' | 'unconfigured';
}

export interface AdminSession {
  token: string;
  username: string;
  source: 'env' | 'claimed' | 'firebase';
  expiresAt: number;
}

let activeToken: string | null = null;

export function getInMemoryAdminToken(): string | null {
  return activeToken;
}

export function clearInMemoryAdminToken(): void {
  activeToken = null;
}

async function parseJsonSafe(res: Response): Promise<Record<string, unknown>> {
  try {
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export async function fetchAdminStatus(): Promise<AdminStatus> {
  try {
    const res = await fetch('/api/admin/status', { method: 'GET' });
    if (!res.ok) return { configured: false, source: 'unconfigured' };
    const data = await parseJsonSafe(res);
    return {
      configured: Boolean(data.configured),
      source: (data.source === 'env' || data.source === 'claimed'
        ? data.source
        : 'unconfigured'),
    };
  } catch {
    return { configured: false, source: 'unconfigured' };
  }
}

export async function setupAdminAccount(
  username: string,
  password: string
): Promise<{ session?: AdminSession; error?: string }> {
  try {
    const res = await fetch('/api/admin/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      return { error: typeof data.error === 'string' ? data.error : 'Setup failed.' };
    }
    const token = String(data.token || '');
    activeToken = token || null;
    return {
      session: {
        token,
        username: String(data.username || username),
        source: 'claimed',
        expiresAt: Number(data.expiresAt || Date.now()),
      },
    };
  } catch {
    return { error: 'Could not reach server to complete admin setup.' };
  }
}

export async function loginAdminAccount(
  username: string,
  password: string
): Promise<{ session?: AdminSession; error?: string }> {
  try {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      return { error: typeof data.error === 'string' ? data.error : 'Invalid credentials.' };
    }
    const token = String(data.token || '');
    activeToken = token || null;
    return {
      session: {
        token,
        username: String(data.username || username),
        source: data.source === 'env' ? 'env' : 'claimed',
        expiresAt: Number(data.expiresAt || Date.now()),
      },
    };
  } catch {
    return { error: 'Could not reach server to verify admin login.' };
  }
}

export async function verifyAdminSession(): Promise<boolean> {
  if (!activeToken) return false;
  try {
    const res = await fetch('/api/admin/verify', {
      headers: { Authorization: `Bearer ${activeToken}` },
    });
    if (!res.ok) {
      activeToken = null;
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export async function changeAdminPassword(
  currentPassword: string,
  newPassword: string
): Promise<{ ok: boolean; error?: string }> {
  if (!activeToken) {
    return { ok: false, error: 'Please sign in as admin first.' };
  }
  try {
    const res = await fetch('/api/admin/change-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${activeToken}`,
      },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      return { ok: false, error: typeof data.error === 'string' ? data.error : 'Password update failed.' };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Could not reach server.' };
  }
}

export async function logoutAdminAccount(): Promise<void> {
  const token = activeToken;
  activeToken = null;
  if (!token) return;
  try {
    await fetch('/api/admin/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    // Ignore network errors on logout
  }
}
