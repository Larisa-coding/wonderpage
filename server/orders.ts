import { z } from "zod";
import { quote, QuoteError } from "../shared/catalog";
import { isOrderId, orderId, randomId } from "../shared/ids";
import { isFileRole, limitForRole, mimeAllowedForRole, sniffMime } from "../shared/mime";
import {
  FULFILLMENT_STATUSES,
  orderRequestSchema,
  PAYMENT_STATUSES,
  zodFields,
  type FulfillmentStatus,
  type PaymentStatus,
} from "../shared/order";
import { isDesiredDateOk } from "../shared/retention";
import { randomToken, safeEqual, safeFilename, sha256Hex } from "../shared/security";
import { likePattern, num, str } from "../shared/text";
import { loadSettings } from "./catalog";
import type { AppDeps } from "./deps";
import { HttpError } from "./http";
import { mapAddon, mapOrder, mapProduct, type OrderRecord } from "./rows";
import { presentSettings } from "../shared/settings";

const UPLOAD_WINDOW_MS = 2 * 60 * 60 * 1000;

type IncomingFile = { bytes: Uint8Array; name: string; role: string };

const patchSchema = z.object({
  fulfillmentStatus: z.enum(FULFILLMENT_STATUSES).optional(),
  paymentStatus: z.enum(PAYMENT_STATUSES).optional(),
  dueDate: z.union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.null()]).optional(),
  priceRub: z.number().int().min(0).max(10_000_000).optional(),
  paymentAmount: z.number().int().min(0).max(10_000_000).optional(),
  paymentNote: z.string().trim().max(500).optional(),
  adminComment: z.string().trim().max(2000).optional(),
});

export async function createOrder(deps: AppDeps, body: unknown) {
  const parsed = orderRequestSchema.safeParse(body);
  if (!parsed.success) throw new HttpError(400, "validation", "Проверьте поля заявки.", zodFields(parsed.error));
  if (parsed.data.hp?.trim()) throw new HttpError(400, "rejected", "Заявка не принята.");
  const input = parsed.data;
  if (!isDesiredDateOk(input.desiredDate, deps.now())) {
    throw new HttpError(400, "validation", "Проверьте дату.", { desiredDate: "Выберите дату от вчера до двух лет вперёд." });
  }
  const productRow = await deps.db.get(`SELECT * FROM products WHERE id = ?`, [input.productId]);
  if (!productRow) throw new HttpError(400, "validation", "Формат не найден.", { productId: "Выберите формат." });
  const product = mapProduct(productRow);
  if (!product.enabled) throw new HttpError(400, "validation", "Этот формат сейчас скрыт.", { productId: "Выберите другой формат." });
  if (input.questionnaire.kind !== product.questionnaire) {
    throw new HttpError(400, "validation", "Анкета не подходит к выбранному формату.", { questionnaire: "Откройте заявку заново." });
  }
  const addons = (await deps.db.all(`SELECT * FROM addons`)).map((row) => mapAddon(row));
  let priced: ReturnType<typeof quote>;
  try {
    priced = quote(product, addons, input.addonIds ?? []);
  } catch (error) {
    if (error instanceof QuoteError) throw new HttpError(400, "validation", "Неизвестное дополнение.", { addonIds: "Обновите страницу." });
    throw error;
  }
  const now = deps.now().toISOString();
  let id = "";
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const candidate = orderId(deps.now());
    const exists = await deps.db.get(`SELECT id FROM orders WHERE id = ?`, [candidate]);
    if (!exists) {
      id = candidate;
      break;
    }
  }
  if (!id) throw new HttpError(500, "id", "Не удалось выдать номер заявки. Повторите отправку.");
  const uploadToken = randomToken(32);
  const uploadTokenHash = await sha256Hex(uploadToken);
  await deps.db.run(
    `INSERT INTO orders (
      id, created_at, updated_at, buyer_name, contact_type, contact_value, product_id, product_name,
      questionnaire_kind, price_rub, price_is_from, addons_json, recipient_name, desired_date, comment,
      greeting_text, wishes, questionnaire_json, payment_status, fulfillment_status, due_date, admin_comment, upload_token_hash
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'awaiting_agreement', 'new', NULL, '', ?)`,
    [
      id,
      now,
      now,
      input.buyerName,
      input.contactType,
      input.contactValue,
      product.id,
      product.name,
      input.questionnaire.kind,
      priced.priceRub,
      priced.priceIsFrom ? 1 : 0,
      JSON.stringify(priced.addons.map((item) => ({ id: item.id, name: item.name, priceRub: item.priceRub }))),
      input.recipientName,
      input.desiredDate,
      input.comment,
      input.greetingText ?? "",
      input.wishes ?? "",
      JSON.stringify(input.questionnaire),
      uploadTokenHash,
    ],
  );
  await addEvent(deps, id, "created", "Заявка сохранена.");
  const settings = presentSettings(await loadSettings(deps.db), deps.env.seedContacts);
  return {
    id,
    productName: product.name,
    priceRub: priced.priceRub,
    priceIsFrom: priced.priceIsFrom,
    createdAt: now,
    desiredDate: input.desiredDate,
    uploadToken,
    payment: settings.payment,
  };
}

export async function addOrderFile(deps: AppDeps, id: string, token: string | undefined, file: IncomingFile, asAdmin: boolean) {
  if (!isOrderId(id)) throw new HttpError(404, "not_found", "Заявка не найдена.");
  const row = await deps.db.get(`SELECT * FROM orders WHERE id = ?`, [id]);
  if (!row) throw new HttpError(404, "not_found", "Заявка не найдена.");
  if (!asAdmin) {
    const hash = str(row, "upload_token_hash");
    const given = await sha256Hex(token ?? "");
    if (!token || !safeEqual(given, hash)) throw new HttpError(404, "not_found", "Заявка не найдена.");
    const created = Date.parse(str(row, "created_at"));
    const closed = deps.now().getTime() - created > UPLOAD_WINDOW_MS || str(row, "fulfillment_status") !== "new";
    if (closed) {
      throw new HttpError(403, "upload_closed", "Срок загрузки файлов к этой заявке закончился. Напишите нам, мы прикрепим файлы вручную. Сама заявка сохранена.");
    }
  }
  const countRow = await deps.db.get(`SELECT COUNT(*) AS total FROM order_files WHERE order_id = ?`, [id]);
  if (num(countRow?.total) >= 12) throw new HttpError(400, "files", "К заявке уже прикреплено 12 файлов.");
  const stored = await inspectFile(deps, file);
  const fileId = randomId(12);
  await deps.db.run(
    `INSERT INTO order_files (id, order_id, original_name, mime, size_bytes, storage_key, role, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [fileId, id, stored.name, stored.mime, stored.bytes.byteLength, stored.key, stored.role, deps.now().toISOString()],
  );
  return { id: fileId, name: stored.name, mime: stored.mime, size: stored.bytes.byteLength, role: stored.role };
}

export async function orderStatus(deps: AppDeps, id: string, token: string | undefined) {
  if (!isOrderId(id)) throw new HttpError(404, "not_found", "Заявка не найдена.");
  const row = await deps.db.get(`SELECT * FROM orders WHERE id = ?`, [id]);
  if (!row) throw new HttpError(404, "not_found", "Заявка не найдена.");
  const given = await sha256Hex(token ?? "");
  if (!token || !safeEqual(given, str(row, "upload_token_hash"))) throw new HttpError(404, "not_found", "Заявка не найдена.");
  const order = mapOrder(row);
  const countRow = await deps.db.get(`SELECT COUNT(*) AS total FROM order_files WHERE order_id = ?`, [id]);
  return {
    id: order.id,
    productName: order.productName,
    priceRub: order.priceRub,
    priceIsFrom: order.priceIsFrom,
    createdAt: order.createdAt,
    desiredDate: order.desiredDate,
    paymentStatus: order.paymentStatus,
    fulfillmentStatus: order.fulfillmentStatus,
    fileCount: num(countRow?.total),
  };
}

export async function listOrders(deps: AppDeps, query: { q?: string; fulfillment?: string; payment?: string; sort?: string }) {
  const fulfillment = query.fulfillment?.trim() ?? "";
  const payment = query.payment?.trim() ?? "";
  if (fulfillment && !FULFILLMENT_STATUSES.includes(fulfillment as FulfillmentStatus)) {
    throw new HttpError(400, "filter", "Неизвестный статус производства.");
  }
  if (payment && !PAYMENT_STATUSES.includes(payment as PaymentStatus)) throw new HttpError(400, "filter", "Неизвестный статус оплаты.");
  const q = (query.q ?? "").trim().slice(0, 80);
  const like = likePattern(q);
  const direction = query.sort === "asc" ? "ASC" : "DESC";
  const rows = await deps.db.all(
    `SELECT * FROM orders
     WHERE (? = '' OR fulfillment_status = ?)
       AND (? = '' OR payment_status = ?)
       AND (
         ? = ''
         OR id LIKE ? ESCAPE '\\'
         OR buyer_name LIKE ? ESCAPE '\\'
         OR recipient_name LIKE ? ESCAPE '\\'
         OR contact_value LIKE ? ESCAPE '\\'
       )
     ORDER BY created_at ${direction}
     LIMIT 200`,
    [fulfillment, fulfillment, payment, payment, q, like, like, like, like],
  );
  return rows.map((row) => mapOrder(row));
}

export async function getOrder(deps: AppDeps, id: string) {
  const order = await mustOrder(deps, id);
  const files = await deps.db.all(`SELECT id, original_name, mime, size_bytes, role, created_at FROM order_files WHERE order_id = ? ORDER BY created_at ASC`, [id]);
  const events = await deps.db.all(`SELECT id, created_at, kind, message FROM order_events WHERE order_id = ? ORDER BY created_at ASC`, [id]);
  const payments = await deps.db.all(`SELECT id, status, amount_rub, note, created_at FROM payments WHERE order_id = ? ORDER BY created_at ASC`, [id]);
  const pages = await deps.db.all(`SELECT id, template, recipient_name, status, expires_at FROM gift_pages WHERE order_id = ? ORDER BY created_at DESC`, [id]);
  return {
    ...order,
    files: files.map((row) => ({
      id: str(row, "id"),
      name: str(row, "original_name"),
      mime: str(row, "mime"),
      size: num(row.size_bytes),
      role: str(row, "role"),
      createdAt: str(row, "created_at"),
    })),
    events: events.map((row) => ({ id: str(row, "id"), createdAt: str(row, "created_at"), kind: str(row, "kind"), message: str(row, "message") })),
    payments: payments.map((row) => ({
      id: str(row, "id"),
      status: str(row, "status"),
      amountRub: num(row.amount_rub),
      note: str(row, "note"),
      createdAt: str(row, "created_at"),
    })),
    pages: pages.map((row) => ({
      id: str(row, "id"),
      template: str(row, "template"),
      recipientName: str(row, "recipient_name"),
      status: str(row, "status"),
      expiresAt: row.expires_at ? String(row.expires_at) : null,
    })),
  };
}

export async function updateOrder(deps: AppDeps, id: string, body: unknown) {
  const order = await mustOrder(deps, id);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) throw new HttpError(400, "validation", "Проверьте изменения.");
  const patch = parsed.data;
  if (
    patch.fulfillmentStatus === undefined &&
    patch.paymentStatus === undefined &&
    patch.dueDate === undefined &&
    patch.priceRub === undefined &&
    patch.adminComment === undefined
  ) {
    throw new HttpError(400, "validation", "Нет изменений.");
  }
  const now = deps.now().toISOString();
  const nextPrice = patch.priceRub ?? order.priceRub;
  const nextDue = patch.dueDate === undefined ? order.dueDate : patch.dueDate;
  const nextFulfillment = patch.fulfillmentStatus ?? order.fulfillmentStatus;
  const nextPayment = patch.paymentStatus ?? order.paymentStatus;
  const nextComment = patch.adminComment ?? order.adminComment;
  const paymentChanged = Boolean(patch.paymentStatus && patch.paymentStatus !== order.paymentStatus);
  const amount = paymentChanged && patch.paymentStatus ? paymentAmount(patch.paymentStatus, nextPrice, patch.paymentAmount) : 0;
  await deps.db.run(
    `UPDATE orders
     SET updated_at = ?, price_rub = ?, due_date = ?, fulfillment_status = ?, payment_status = ?, admin_comment = ?
     WHERE id = ?`,
    [now, nextPrice, nextDue, nextFulfillment, nextPayment, nextComment, id],
  );
  if (patch.fulfillmentStatus && patch.fulfillmentStatus !== order.fulfillmentStatus) {
    await addEvent(deps, id, "fulfillment", `Статус производства: ${patch.fulfillmentStatus}.`);
  }
  if (paymentChanged && patch.paymentStatus) {
    await deps.db.run(`INSERT INTO payments (id, order_id, status, amount_rub, note, created_at) VALUES (?, ?, ?, ?, ?, ?)`, [
      randomId(12),
      id,
      patch.paymentStatus,
      amount,
      patch.paymentNote ?? "",
      now,
    ]);
    await addEvent(deps, id, "payment", `Статус оплаты: ${patch.paymentStatus}.`);
  }
  if (patch.priceRub !== undefined && patch.priceRub !== order.priceRub) await addEvent(deps, id, "price", `Стоимость изменена на ${patch.priceRub} ₽.`);
  if (patch.dueDate !== undefined && patch.dueDate !== order.dueDate) await addEvent(deps, id, "due", `Срок: ${patch.dueDate ?? "не задан"}.`);
  if (patch.adminComment !== undefined && patch.adminComment !== order.adminComment) await addEvent(deps, id, "comment", patch.adminComment || "Комментарий очищен.");
  return getOrder(deps, id);
}

export async function deleteOrder(deps: AppDeps, id: string) {
  await mustOrder(deps, id);
  const files = await deps.db.all(`SELECT storage_key FROM order_files WHERE order_id = ?`, [id]);
  for (const file of files) await deps.files.delete(str(file, "storage_key"));
  await deps.db.run(`DELETE FROM orders WHERE id = ?`, [id]);
}

export async function readOrderFile(deps: AppDeps, fileId: string) {
  if (!/^[a-hj-kmnp-z2-9]{12}$/.test(fileId)) throw new HttpError(404, "not_found", "Файл не найден.");
  const row = await deps.db.get(`SELECT original_name, mime, storage_key FROM order_files WHERE id = ?`, [fileId]);
  if (!row) throw new HttpError(404, "not_found", "Файл не найден.");
  const blob = await deps.files.get(str(row, "storage_key"));
  if (!blob) throw new HttpError(404, "not_found", "Файл не найден на диске.");
  return { bytes: blob.bytes, mime: str(row, "mime") || blob.mime, name: str(row, "original_name") };
}

async function mustOrder(deps: AppDeps, id: string): Promise<OrderRecord> {
  if (!isOrderId(id)) throw new HttpError(404, "not_found", "Заявка не найдена.");
  const row = await deps.db.get(`SELECT * FROM orders WHERE id = ?`, [id]);
  if (!row) throw new HttpError(404, "not_found", "Заявка не найдена.");
  return mapOrder(row);
}

async function addEvent(deps: AppDeps, orderIdValue: string, kind: string, message: string) {
  await deps.db.run(`INSERT INTO order_events (id, order_id, created_at, kind, message) VALUES (?, ?, ?, ?, ?)`, [
    randomId(12),
    orderIdValue,
    deps.now().toISOString(),
    kind,
    message.slice(0, 500),
  ]);
}

function paymentAmount(status: PaymentStatus, price: number, stated: number | undefined): number {
  if (status === "partial" || status === "refund") {
    if (stated === undefined) throw new HttpError(400, "validation", "Укажите сумму.", { paymentAmount: "Нужна сумма." });
    return stated;
  }
  if (status === "paid") return stated ?? price;
  return 0;
}

async function inspectFile(deps: AppDeps, file: IncomingFile) {
  if (!isFileRole(file.role)) throw new HttpError(400, "file", "Не выбрано, что это за файл: фото, видео, аудио или логотип.");
  if (file.bytes.byteLength < 16) throw new HttpError(400, "file", "Файл пустой или повреждён.");
  if (file.bytes.byteLength > limitForRole(file.role)) throw new HttpError(413, "too_large", "Файл больше допустимого размера.");
  const mime = sniffMime(file.bytes);
  if (!mime || !mimeAllowedForRole(mime, file.role)) {
    throw new HttpError(400, "file", "Файл не подходит. Нужны фото jpg, png или webp, видео mp4 или webm, аудио mp3, wav или m4a.");
  }
  const key = randomToken(18);
  try {
    await deps.files.put(key, file.bytes, mime);
  } catch (error) {
    if (error instanceof Error && error.message === "NO_FILES") {
      throw new HttpError(501, "no_storage", "Хранилище файлов на этом сервере не настроено. Заявка без файла сохранится, сам файл передайте отдельно.");
    }
    throw error;
  }
  return { key, mime, bytes: file.bytes, role: file.role, name: safeFilename(file.name) };
}
