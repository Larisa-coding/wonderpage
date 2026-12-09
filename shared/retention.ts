export const RETENTION_DAYS = [30, 90, 180, 365] as const;
export type RetentionDays = (typeof RETENTION_DAYS)[number];

export function isRetentionDays(value: number): value is RetentionDays {
  return (RETENTION_DAYS as readonly number[]).includes(value);
}

export function addDays(from: Date, days: number): Date {
  const next = new Date(from.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

export function isExpired(expiresAt: string | null, now: Date): boolean {
  if (!expiresAt) return false;
  const time = Date.parse(expiresAt);
  if (Number.isNaN(time)) return false;
  return time <= now.getTime();
}

export function extendExpiry(current: string | null, days: number, now: Date): string {
  const parsed = current ? Date.parse(current) : Number.NaN;
  const base = new Date(Math.max(now.getTime(), Number.isNaN(parsed) ? now.getTime() : parsed));
  return addDays(base, days).toISOString();
}

export function isDesiredDateOk(value: string, now: Date): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const chosen = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (Number.isNaN(chosen)) return false;
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const min = today - 24 * 60 * 60 * 1000;
  const max = today + 366 * 2 * 24 * 60 * 60 * 1000;
  return chosen >= min && chosen <= max;
}

export function todayKey(now = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
