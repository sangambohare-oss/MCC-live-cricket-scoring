import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Session secret from env or ephemeral in-memory fallback (never written to disk)
const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET && process.env.ADMIN_SESSION_SECRET.length >= 16
    ? process.env.ADMIN_SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const DATA_DIR = path.resolve(process.cwd(), '.data');
const CREDS_FILE = path.resolve(DATA_DIR, 'admin-auth.json');

interface StoredAdminHash {
  username: string;
  salt: string;
  hash: string;
  createdAtMs: number;
}

interface SessionPayload {
  sub: string;
  src: 'env' | 'claimed';
  jti: string;
  exp: number;
}

let claimedAdmin: StoredAdminHash | null = loadClaimedAdmin();
const revokedJtis = new Set<string>();

// Simple in-memory login rate limiter (10 attempts per 5 minutes per IP)
const LOGIN_WINDOW_MS = 5 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 10;
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function loadClaimedAdmin(): StoredAdminHash | null {
  try {
    if (!fs.existsSync(CREDS_FILE)) return null;
    const raw = fs.readFileSync(CREDS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoredAdminHash>;
    if (
      typeof parsed.username === 'string' &&
      typeof parsed.salt === 'string' &&
      typeof parsed.hash === 'string'
    ) {
      return {
        username: parsed.username,
        salt: parsed.salt,
        hash: parsed.hash,
        createdAtMs: typeof parsed.createdAtMs === 'number' ? parsed.createdAtMs : Date.now(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function saveClaimedAdmin(creds: StoredAdminHash): void {
  claimedAdmin = creds;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
    }
    fs.writeFileSync(CREDS_FILE, JSON.stringify(creds), { encoding: 'utf8', mode: 0o600 });
  } catch {
    // Keep in-memory copy even if filesystem is read-only
  }
}

function hashPassword(password: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function safeEqualString(a: string, b: string): boolean {
  const aBuf = Buffer.from(a, 'utf8');
  const bBuf = Buffer.from(b, 'utf8');
  if (aBuf.length !== bBuf.length) {
    // Compare against dummy buffer of same length to avoid timing leak
    crypto.timingSafeEqual(aBuf, aBuf);
    return false;
  }
  return crypto.timingSafeEqual(aBuf, bBuf);
}

function safeEqualHex(a: string, b: string): boolean {
  try {
    const aBuf = Buffer.from(a, 'hex');
    const bBuf = Buffer.from(b, 'hex');
    if (aBuf.length !== bBuf.length || aBuf.length === 0) return false;
    return crypto.timingSafeEqual(aBuf, bBuf);
  } catch {
    return false;
  }
}

function getEnvAdmin(): { username: string; password: string } | null {
  const envPass = process.env.ADMIN_PASSWORD?.trim();
  if (!envPass) return null;
  const envUser = process.env.ADMIN_USERNAME?.trim() || 'admin';
  return { username: envUser, password: envPass };
}

function signSession(username: string, src: 'env' | 'claimed'): { token: string; expiresAt: number } {
  const payload: SessionPayload = {
    sub: username,
    src,
    jti: crypto.randomBytes(16).toString('hex'),
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return { token: `${encoded}.${sig}`, expiresAt: payload.exp };
}

function verifySession(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  if (!safeEqualString(sig, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!payload.sub || !payload.jti || typeof payload.exp !== 'number') return null;
    if (Date.now() > payload.exp) return null;
    if (revokedJtis.has(payload.jti)) return null;
    return payload;
  } catch {
    return null;
  }
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token.length > 0 ? token : null;
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    return true;
  }
  if (entry.count >= LOGIN_MAX_ATTEMPTS) return false;
  entry.count += 1;
  return true;
}

function clearRateLimit(ip: string): void {
  loginAttempts.delete(ip);
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  const session = verifySession(token);
  if (!session) {
    res.status(401).json({ error: 'Admin session expired or invalid.' });
    return;
  }
  (req as Request & { adminSession?: SessionPayload }).adminSession = session;
  next();
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use('/api', express.json({ limit: '16kb' }));

  // Public status (never leaks credentials or hashes)
  app.get('/api/admin/status', (_req, res) => {
    const envAdmin = getEnvAdmin();
    if (envAdmin) {
      res.json({ configured: true, source: 'env' });
      return;
    }
    if (claimedAdmin) {
      res.json({ configured: true, source: 'claimed' });
      return;
    }
    res.json({ configured: false, source: 'unconfigured' });
  });

  // One-time first-run setup when env password is not configured and no hash exists yet
  app.post('/api/admin/setup', (req, res) => {
    if (getEnvAdmin() || claimedAdmin) {
      res.status(409).json({ error: 'Admin account is already configured. Please sign in.' });
      return;
    }
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (username.length < 2 || username.length > 40) {
      res.status(400).json({ error: 'Username must be between 2 and 40 characters.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const { salt, hash } = hashPassword(password);
    saveClaimedAdmin({ username, salt, hash, createdAtMs: Date.now() });

    const { token, expiresAt } = signSession(username, 'claimed');
    res.status(201).json({ token, username, source: 'claimed', expiresAt });
  });

  // Verify credentials on server only
  app.post('/api/admin/login', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Too many sign-in attempts. Please wait a few minutes.' });
      return;
    }

    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!username || !password) {
      res.status(400).json({ error: 'Username and password are required.' });
      return;
    }

    const envAdmin = getEnvAdmin();
    if (envAdmin) {
      const userOk = safeEqualString(username.toLowerCase(), envAdmin.username.toLowerCase());
      const passOk = safeEqualString(password, envAdmin.password);
      if (!userOk || !passOk) {
        res.status(401).json({ error: 'Invalid admin username or password.' });
        return;
      }
      clearRateLimit(ip);
      const { token, expiresAt } = signSession(envAdmin.username, 'env');
      res.json({ token, username: envAdmin.username, source: 'env', expiresAt });
      return;
    }

    if (!claimedAdmin) {
      res.status(409).json({ error: 'Admin account is not set up yet.' });
      return;
    }

    const userOk = safeEqualString(username.toLowerCase(), claimedAdmin.username.toLowerCase());
    const { hash: candidateHash } = hashPassword(password, claimedAdmin.salt);
    const passOk = safeEqualHex(candidateHash, claimedAdmin.hash);

    if (!userOk || !passOk) {
      res.status(401).json({ error: 'Invalid admin username or password.' });
      return;
    }

    clearRateLimit(ip);
    const { token, expiresAt } = signSession(claimedAdmin.username, 'claimed');
    res.json({ token, username: claimedAdmin.username, source: 'claimed', expiresAt });
  });

  app.get('/api/admin/verify', requireAdmin, (req, res) => {
    const session = (req as Request & { adminSession: SessionPayload }).adminSession;
    res.json({
      authenticated: true,
      username: session.sub,
      source: session.src,
      expiresAt: session.exp,
    });
  });

  app.post('/api/admin/change-password', requireAdmin, (req, res) => {
    if (getEnvAdmin()) {
      res.status(400).json({
        error: 'Admin password is managed by environment secrets. Update ADMIN_PASSWORD in Settings -> Secrets.',
      });
      return;
    }
    if (!claimedAdmin) {
      res.status(404).json({ error: 'No admin account configured.' });
      return;
    }
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const { hash: currentHash } = hashPassword(currentPassword, claimedAdmin.salt);
    if (!safeEqualHex(currentHash, claimedAdmin.hash)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }
    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'New password must be at least 6 characters.' });
      return;
    }
    const { salt, hash } = hashPassword(newPassword);
    saveClaimedAdmin({
      username: claimedAdmin.username,
      salt,
      hash,
      createdAtMs: claimedAdmin.createdAtMs,
    });
    res.json({ ok: true });
  });

  app.post('/api/admin/logout', (req, res) => {
    const token = extractBearerToken(req);
    if (token) {
      const session = verifySession(token);
      if (session) revokedJtis.add(session.jti);
    }
    res.json({ ok: true });
  });

  // Catch-all for unknown API routes
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MCC Karutola server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
