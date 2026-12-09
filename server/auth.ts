import type { Db } from "../shared/db";
import { randomToken, safeEqual } from "../shared/security";
import type { AppDeps } from "./deps";
import { HttpError } from "./http";

const WINDOW_MS = 15 * 60 * 1000;
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;

export type Session = { id: string; csrfToken: string };

export async function login(deps: AppDeps, ip: string, password: string): Promise<Session> {
  const secret = deps.env.adminPassword?.trim();
  if (!secret) {
    throw new HttpError(503, "admin_not_configured", "Пароль администратора не задан. Укажите ADMIN_PASSWORD в окружении сервера и перезапустите его.");
  }
  await assertLoginAllowed(deps.db, ip, deps.now());
  if (password.length === 0 || password.length > 200 || !safeEqual(password, secret)) {
    await deps.db.run(`INSERT INTO login_attempts (ip, created_at) VALUES (?, ?)`, [ip, deps.now().toISOString()]);
    throw new HttpError(401, "unauthorized", "Неверный пароль.");
  }
  const now = deps.now();
  const session = { id: randomToken(32), csrfToken: randomToken(32) };
  await deps.db.run(`DELETE FROM sessions WHERE expires_at <= ?`, [now.toISOString()]);
  await deps.db.run(`INSERT INTO sessions (id, csrf_token, created_at, expires_at) VALUES (?, ?, ?, ?)`, [
    session.id,
    session.csrfToken,
    now.toISOString(),
    new Date(now.getTime() + SESSION_MS).toISOString(),
  ]);
  return session;
}

export async function readSession(db: Db, sessionId: string | undefined, now: Date): Promise<Session | null> {
  if (!sessionId || sessionId.length < 32) return null;
  const row = await db.get(`SELECT id, csrf_token, expires_at FROM sessions WHERE id = ?`, [sessionId]);
  if (!row) return null;
  const expires = String(row.expires_at ?? "");
  if (!expires || Date.parse(expires) <= now.getTime()) {
    await db.run(`DELETE FROM sessions WHERE id = ?`, [sessionId]);
    return null;
  }
  return { id: String(row.id), csrfToken: String(row.csrf_token) };
}

export async function logout(db: Db, sessionId: string | undefined): Promise<void> {
  if (!sessionId) return;
  await db.run(`DELETE FROM sessions WHERE id = ?`, [sessionId]);
}

async function assertLoginAllowed(db: Db, ip: string, now: Date): Promise<void> {
  const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
  const since = new Date(now.getTime() - WINDOW_MS).toISOString();
  await db.run(`DELETE FROM login_attempts WHERE created_at < ?`, [dayAgo]);
  const rows = await db.all(`SELECT id FROM login_attempts WHERE ip = ? AND created_at >= ?`, [ip, since]);
  if (rows.length >= 8) throw new HttpError(429, "rate_limit", "Слишком много попыток. Подождите 15 минут.");
}

export function csrfOk(header: string, cookie: string, session: Session): boolean {
  if (!header || !cookie) return false;
  return safeEqual(header, session.csrfToken) && safeEqual(header, cookie);
}
