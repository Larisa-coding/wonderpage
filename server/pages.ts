import { z } from "zod";
import { certificateGift, giftDataSchema, type GiftData } from "../shared/gift";
import { isOrderId, isPublicId, randomId } from "../shared/ids";
import { FILE_LIMITS, limitForRole, roleForMime, sniffMime } from "../shared/mime";
import { isRetentionDays, isExpired, addDays, extendExpiry, type RetentionDays } from "../shared/retention";
import { randomToken, safeFilename } from "../shared/security";
import { num, str } from "../shared/text";
import { loadSettings } from "./catalog";
import type { AppDeps } from "./deps";
import { HttpError } from "./http";
import { strOrNull } from "./rows";

const unavailableMessage = {
  missing: "Такой страницы нет.",
  draft: "Подарок ещё готовится.",
  hidden: "Этот подарок сейчас спрятан.",
  archived: "Этот подарок в архиве.",
  expired: "Срок этого подарка закончился.",
} as const;

type Reason = keyof typeof unavailableMessage;

export function unavailableCopy(reason: Reason): string {
  return unavailableMessage[reason];
}

export async function createPage(deps: AppDeps, body: unknown) {
  const parsed = z.object({ data: giftDataSchema, orderId: z.string().optional() }).safeParse(body);
  if (!parsed.success) throw new HttpError(400, "validation", "Проверьте тексты страницы.");
  const orderId = await linkedOrder(deps, parsed.data.orderId);
  const settings = await loadSettings(deps.db);
  const days = parsed.data.data.settings.retentionDays ?? settings.defaultRetentionDays;
  const id = await freshPublicId(deps);
  const now = deps.now().toISOString();
  await deps.db.run(
    `INSERT INTO gift_pages (id, created_at, updated_at, template, recipient_name, data_json, status, published_at, expires_at, retention_days, order_id)
     VALUES (?, ?, ?, ?, ?, ?, 'draft', NULL, NULL, ?, ?)`,
    [id, now, now, parsed.data.data.template, parsed.data.data.recipient.name, JSON.stringify(parsed.data.data), days, orderId],
  );
  if (orderId) await deps.db.run(`INSERT INTO order_events (id, order_id, created_at, kind, message) VALUES (?, ?, ?, 'page', ?)`, [
    randomId(12),
    orderId,
    now,
    `Создан черновик страницы ${id}.`,
  ]);
  return getPage(deps, id);
}

export async function listPages(deps: AppDeps) {
  const rows = await deps.db.all(
    `SELECT id, template, recipient_name, status, published_at, expires_at, retention_days, order_id, updated_at FROM gift_pages ORDER BY updated_at DESC LIMIT 200`,
  );
  return rows.map(summary);
}

export async function getPage(deps: AppDeps, id: string) {
  const row = await mustPage(deps, id);
  return {
    ...summary(row),
    data: parseGift(str(row, "data_json")),
    media: await mediaList(deps, id),
  };
}

export async function updatePage(deps: AppDeps, id: string, body: unknown) {
  await mustPage(deps, id);
  const parsed = z.object({ data: giftDataSchema }).safeParse(body);
  if (!parsed.success) throw new HttpError(400, "validation", "Проверьте тексты страницы.");
  assertJsonSize(parsed.data.data);
  const days = parsed.data.data.settings.retentionDays;
  await deps.db.run(
    `UPDATE gift_pages SET template = ?, recipient_name = ?, data_json = ?, updated_at = ?, retention_days = COALESCE(?, retention_days) WHERE id = ?`,
    [
      parsed.data.data.template,
      parsed.data.data.recipient.name,
      JSON.stringify(parsed.data.data),
      deps.now().toISOString(),
      days ?? null,
      id,
    ],
  );
  return getPage(deps, id);
}

export async function publishPage(deps: AppDeps, id: string) {
  const row = await mustPage(deps, id);
  const data = parseGift(str(row, "data_json"));
  const now = deps.now();
  const days = Number(data.settings.retentionDays ?? row.retention_days ?? 90);
  const currentExpiry = strOrNull(row, "expires_at");
  const keep = str(row, "status") === "published" && currentExpiry && !isExpired(currentExpiry, now);
  const expiresAt = keep ? currentExpiry : addDays(now, days).toISOString();
  await deps.db.run(
    `UPDATE gift_pages SET status = 'published', published_at = COALESCE(published_at, ?), expires_at = ?, retention_days = ?, updated_at = ? WHERE id = ?`,
    [now.toISOString(), expiresAt, days, now.toISOString(), id],
  );
  return getPage(deps, id);
}

export async function setPageStatus(deps: AppDeps, id: string, status: "hidden" | "archived" | "draft") {
  await mustPage(deps, id);
  await deps.db.run(`UPDATE gift_pages SET status = ?, updated_at = ? WHERE id = ?`, [status, deps.now().toISOString(), id]);
  return getPage(deps, id);
}

export async function extendPage(deps: AppDeps, id: string, days: number) {
  if (!isRetentionDays(days)) throw new HttpError(400, "validation", "Срок продления: 30, 90, 180 или 365 дней.");
  const row = await mustPage(deps, id);
  const status = str(row, "status");
  if (status === "archived" || status === "draft") {
    throw new HttpError(409, "status", "Продление доступно для открытой или скрытой страницы. Черновик и архив сначала публикуют или возвращают.");
  }
  const expiresAt = extendExpiry(strOrNull(row, "expires_at"), days, deps.now());
  await deps.db.run(`UPDATE gift_pages SET expires_at = ?, retention_days = ?, updated_at = ? WHERE id = ?`, [
    expiresAt,
    days,
    deps.now().toISOString(),
    id,
  ]);
  return getPage(deps, id);
}

export async function deletePage(deps: AppDeps, id: string) {
  await mustPage(deps, id);
  const media = await deps.db.all(`SELECT storage_key FROM page_media WHERE page_id = ?`, [id]);
  for (const item of media) await deps.files.delete(str(item, "storage_key"));
  await deps.db.run(`DELETE FROM gift_pages WHERE id = ?`, [id]);
}

export async function addPageMedia(deps: AppDeps, id: string, file: { bytes: Uint8Array; name: string }) {
  await mustPage(deps, id);
  const count = await deps.db.get(`SELECT COUNT(*) AS total FROM page_media WHERE page_id = ?`, [id]);
  if (num(count?.total) >= FILE_LIMITS.maxPageMedia) throw new HttpError(400, "files", "На странице уже максимум файлов.");
  const stored = await storeMedia(deps, file.bytes, file.name);
  const mediaId = randomId(12);
  await deps.db.run(`INSERT INTO page_media (id, page_id, mime, size_bytes, storage_key, created_at) VALUES (?, ?, ?, ?, ?, ?)`, [
    mediaId,
    id,
    stored.mime,
    file.bytes.byteLength,
    stored.key,
    deps.now().toISOString(),
  ]);
  return { id: mediaId, mime: stored.mime, name: stored.name, size: file.bytes.byteLength };
}

export async function attachOrderFile(deps: AppDeps, pageId: string, orderFileId: string) {
  await mustPage(deps, pageId);
  if (!/^[a-hj-kmnp-z2-9]{12}$/.test(orderFileId)) throw new HttpError(404, "not_found", "Файл заявки не найден.");
  const row = await deps.db.get(`SELECT original_name, mime, storage_key, size_bytes FROM order_files WHERE id = ?`, [orderFileId]);
  if (!row) throw new HttpError(404, "not_found", "Файл заявки не найден.");
  const blob = await deps.files.get(str(row, "storage_key"));
  if (!blob) throw new HttpError(404, "not_found", "Файл заявки не найден на диске.");
  const key = randomToken(18);
  await deps.files.put(key, blob.bytes, str(row, "mime") || blob.mime);
  const mediaId = randomId(12);
  await deps.db.run(`INSERT INTO page_media (id, page_id, mime, size_bytes, storage_key, created_at) VALUES (?, ?, ?, ?, ?, ?)`, [
    mediaId,
    pageId,
    str(row, "mime") || blob.mime,
    num(row.size_bytes) || blob.bytes.byteLength,
    key,
    deps.now().toISOString(),
  ]);
  return { id: mediaId, mime: str(row, "mime") || blob.mime, name: str(row, "original_name"), size: blob.bytes.byteLength };
}

export async function readPageMedia(deps: AppDeps, pageId: string, mediaId: string, admin: boolean) {
  if (!isPublicId(pageId) || !isPublicId(mediaId)) throw new HttpError(404, "not_found", "Файл не найден.");
  const page = await deps.db.get(`SELECT status, expires_at FROM gift_pages WHERE id = ?`, [pageId]);
  if (!page) throw new HttpError(404, "not_found", "Файл не найден.");
  if (!admin) {
    if (str(page, "status") !== "published" || isExpired(strOrNull(page, "expires_at"), deps.now())) {
      throw new HttpError(404, "not_found", "Файл не найден.");
    }
  }
  const row = await deps.db.get(`SELECT mime, storage_key FROM page_media WHERE id = ? AND page_id = ?`, [mediaId, pageId]);
  if (!row) throw new HttpError(404, "not_found", "Файл не найден.");
  const blob = await deps.files.get(str(row, "storage_key"));
  if (!blob) throw new HttpError(404, "not_found", "Файл не найден.");
  return { bytes: blob.bytes, mime: str(row, "mime") || blob.mime };
}

export async function publicPage(deps: AppDeps, id: string): Promise<{ ok: false; reason: Reason } | { ok: true; page: { id: string; expiresAt: string | null; data: GiftData } }> {
  if (!isPublicId(id)) return { ok: false, reason: "missing" };
  const row = await deps.db.get(`SELECT * FROM gift_pages WHERE id = ?`, [id]);
  if (!row) return { ok: false, reason: "missing" };
  const status = str(row, "status");
  if (status === "draft") return { ok: false, reason: "draft" };
  if (status === "hidden") return { ok: false, reason: "hidden" };
  if (status === "archived") return { ok: false, reason: "archived" };
  if (status !== "published") return { ok: false, reason: "missing" };
  const expiresAt = strOrNull(row, "expires_at");
  if (isExpired(expiresAt, deps.now())) return { ok: false, reason: "expired" };
  return { ok: true, page: { id, expiresAt, data: parseGift(str(row, "data_json")) } };
}

export async function expiringPages(deps: AppDeps, withinDays = 14) {
  const until = addDays(deps.now(), withinDays).toISOString();
  const rows = await deps.db.all(
    `SELECT id, template, recipient_name, status, expires_at, retention_days, order_id, updated_at, published_at
     FROM gift_pages
     WHERE status = 'published' AND expires_at IS NOT NULL AND expires_at <= ?
     ORDER BY expires_at ASC LIMIT 100`,
    [until],
  );
  return rows.map(summary);
}

export async function issueCertificate(deps: AppDeps, orderIdValue: string, body: unknown) {
  if (!isOrderId(orderIdValue)) throw new HttpError(404, "not_found", "Заявка не найдена.");
  const order = await deps.db.get(`SELECT payment_status, recipient_name FROM orders WHERE id = ?`, [orderIdValue]);
  if (!order) throw new HttpError(404, "not_found", "Заявка не найдена.");
  if (str(order, "payment_status") !== "paid") {
    throw new HttpError(409, "not_paid", "Сертификат выпускается только после отметки «оплачен». Сам он оплату не создаёт.");
  }
  const parsed = z.object({ note: z.string().trim().min(2).max(1000), retentionDays: z.union([z.literal(30), z.literal(90), z.literal(180), z.literal(365)]).optional() }).safeParse(body);
  if (!parsed.success) throw new HttpError(400, "validation", "Напишите текст сертификата.");
  const days: RetentionDays = parsed.data.retentionDays ?? 365;
  const code = `WP-${randomId(8).toUpperCase()}`;
  const data = certificateGift(str(order, "recipient_name"), parsed.data.note, code);
  data.settings.retentionDays = days;
  const id = await freshPublicId(deps);
  const now = deps.now();
  await deps.db.run(
    `INSERT INTO gift_pages (id, created_at, updated_at, template, recipient_name, data_json, status, published_at, expires_at, retention_days, order_id)
     VALUES (?, ?, ?, 'gift-certificate', ?, ?, 'published', ?, ?, ?, ?)`,
    [id, now.toISOString(), now.toISOString(), data.recipient.name, JSON.stringify(data), now.toISOString(), addDays(now, days).toISOString(), days, orderIdValue],
  );
  await deps.db.run(`INSERT INTO order_events (id, order_id, created_at, kind, message) VALUES (?, ?, ?, 'certificate', ?)`, [
    randomId(12),
    orderIdValue,
    now.toISOString(),
    `Выпущен сертификат ${code}, страница ${id}.`,
  ]);
  return { pageId: id, code, path: `/p/${id}` };
}

async function linkedOrder(deps: AppDeps, orderIdValue: string | undefined): Promise<string | null> {
  if (!orderIdValue) return null;
  if (!isOrderId(orderIdValue)) throw new HttpError(400, "validation", "Номер заявки не найден.");
  const row = await deps.db.get(`SELECT id FROM orders WHERE id = ?`, [orderIdValue]);
  if (!row) throw new HttpError(400, "validation", "Номер заявки не найден.");
  return orderIdValue;
}

async function freshPublicId(deps: AppDeps): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const id = randomId(12);
    const exists = await deps.db.get(`SELECT id FROM gift_pages WHERE id = ?`, [id]);
    if (!exists) return id;
  }
  throw new HttpError(500, "id", "Не удалось выдать ссылку. Повторите.");
}

async function mustPage(deps: AppDeps, id: string): Promise<Record<string, unknown>> {
  if (!isPublicId(id)) throw new HttpError(404, "not_found", "Страница не найдена.");
  const row = await deps.db.get(`SELECT * FROM gift_pages WHERE id = ?`, [id]);
  if (!row) throw new HttpError(404, "not_found", "Страница не найдена.");
  return row;
}

function summary(row: Record<string, unknown>) {
  return {
    id: str(row, "id"),
    template: str(row, "template"),
    recipientName: str(row, "recipient_name"),
    status: str(row, "status"),
    publishedAt: strOrNull(row, "published_at"),
    expiresAt: strOrNull(row, "expires_at"),
    retentionDays: num(row.retention_days),
    orderId: strOrNull(row, "order_id"),
    updatedAt: str(row, "updated_at"),
  };
}

async function mediaList(deps: AppDeps, pageId: string) {
  const rows = await deps.db.all(`SELECT id, mime, size_bytes, created_at FROM page_media WHERE page_id = ? ORDER BY created_at ASC`, [pageId]);
  return rows.map((row) => ({ id: str(row, "id"), mime: str(row, "mime"), size: num(row.size_bytes), createdAt: str(row, "created_at") }));
}

function parseGift(json: string): GiftData {
  let raw: unknown;
  try {
    raw = JSON.parse(json) as unknown;
  } catch {
    throw new HttpError(500, "page_data", "Данные страницы повреждены.");
  }
  const parsed = giftDataSchema.safeParse(raw);
  if (!parsed.success) throw new HttpError(500, "page_data", "Данные страницы повреждены.");
  return parsed.data;
}

function assertJsonSize(data: GiftData) {
  if (JSON.stringify(data).length > 180_000) throw new HttpError(413, "too_large", "Слишком много текста для одной страницы.");
}

async function storeMedia(deps: AppDeps, bytes: Uint8Array, name: string) {
  if (bytes.byteLength < 16) throw new HttpError(400, "file", "Файл пустой или повреждён.");
  const mime = sniffMime(bytes);
  const role = mime ? roleForMime(mime) : null;
  if (!mime || !role) throw new HttpError(400, "file", "Файл не подходит. Нужны фото jpg, png или webp, видео mp4 или webm, аудио mp3, wav или m4a.");
  if (bytes.byteLength > limitForRole(role === "photo" ? "photo" : role)) throw new HttpError(413, "too_large", "Файл больше допустимого размера.");
  const key = randomToken(18);
  try {
    await deps.files.put(key, bytes, mime);
  } catch (error) {
    if (error instanceof Error && error.message === "NO_FILES") {
      throw new HttpError(501, "no_storage", "Хранилище файлов на этом сервере не настроено.");
    }
    throw error;
  }
  return { key, mime, name: safeFilename(name) };
}
