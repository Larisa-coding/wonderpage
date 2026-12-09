import { z } from "zod";
import { studio } from "../shared/catalog";
import type { Db } from "../shared/db";
import { retentionOptions } from "../shared/public";
import { defaultSettings, presentSettings, settingsSchema, type SiteSettings } from "../shared/settings";
import { num } from "../shared/text";
import type { AppDeps } from "./deps";
import { HttpError } from "./http";
import { mapAddon, mapProduct } from "./rows";

const productPatchSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(600),
  priceRub: z.number().int().min(0).max(10_000_000),
  priceFrom: z.boolean(),
  composition: z.array(z.string().trim().min(1).max(120)).min(1).max(16),
  popular: z.boolean(),
  enabled: z.boolean(),
  sortOrder: z.number().int().min(0).max(10_000).optional(),
});

const addonPatchSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(400),
  priceRub: z.number().int().min(0).max(10_000_000),
  enabled: z.boolean(),
});

export async function loadSettings(db: Db): Promise<SiteSettings> {
  const row = await db.get(`SELECT value_json FROM admin_settings WHERE key = 'site'`);
  if (!row) return defaultSettings;
  try {
    const parsed = settingsSchema.safeParse(JSON.parse(String(row.value_json ?? "")));
    return parsed.success ? parsed.data : defaultSettings;
  } catch {
    return defaultSettings;
  }
}

export async function listProducts(db: Db, includeHidden: boolean) {
  const rows = await db.all(`SELECT * FROM products ORDER BY sort_order ASC, name ASC`);
  return rows.map((row) => mapProduct(row)).filter((item) => includeHidden || item.enabled);
}

export async function listAddons(db: Db, includeHidden: boolean) {
  const rows = await db.all(`SELECT * FROM addons ORDER BY sort_order ASC, name ASC`);
  return rows.map((row) => mapAddon(row)).filter((item) => includeHidden || item.enabled);
}

export async function publicConfig(deps: AppDeps) {
  const [products, addons, settings] = await Promise.all([
    listProducts(deps.db, false),
    listAddons(deps.db, false),
    loadSettings(deps.db),
  ]);
  const view = presentSettings(settings, deps.env.seedContacts);
  return {
    studio: {
      name: studio.name,
      slogan: view.slogan,
      extra: studio.extra,
      collection: studio.collection,
    },
    contacts: view.contacts,
    products,
    addons,
    payment: view.payment,
    reviews: view.reviews,
    productionTime: view.productionTime,
    orderTerms: view.orderTerms,
    retentionOptions,
  };
}

export async function adminSettings(deps: AppDeps) {
  return loadSettings(deps.db);
}

export async function saveSettings(deps: AppDeps, body: unknown) {
  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) throw new HttpError(400, "validation", "Проверьте настройки.");
  await deps.db.run(
    `INSERT INTO admin_settings (key, value_json, updated_at) VALUES ('site', ?, ?)
     ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`,
    [JSON.stringify(parsed.data), deps.now().toISOString()],
  );
  return parsed.data;
}

export async function updateProduct(deps: AppDeps, id: string, body: unknown) {
  const existing = await deps.db.get(`SELECT id FROM products WHERE id = ?`, [id]);
  if (!existing) throw new HttpError(404, "not_found", "Формат не найден.");
  const parsed = productPatchSchema.safeParse(body);
  if (!parsed.success) throw new HttpError(400, "validation", "Проверьте поля формата.");
  const current = await deps.db.get(`SELECT sort_order FROM products WHERE id = ?`, [id]);
  const sortOrder = parsed.data.sortOrder ?? num(current?.sort_order);
  await deps.db.run(
    `UPDATE products
     SET name = ?, description = ?, price_rub = ?, price_from = ?, composition_json = ?, popular = ?, enabled = ?, sort_order = ?, updated_at = ?
     WHERE id = ?`,
    [
      parsed.data.name,
      parsed.data.description,
      parsed.data.priceRub,
      parsed.data.priceFrom ? 1 : 0,
      JSON.stringify(parsed.data.composition),
      parsed.data.popular ? 1 : 0,
      parsed.data.enabled ? 1 : 0,
      sortOrder,
      deps.now().toISOString(),
      id,
    ],
  );
  const row = await deps.db.get(`SELECT * FROM products WHERE id = ?`, [id]);
  if (!row) throw new HttpError(404, "not_found", "Формат не найден.");
  return mapProduct(row);
}

export async function updateAddon(deps: AppDeps, id: string, body: unknown) {
  const existing = await deps.db.get(`SELECT id FROM addons WHERE id = ?`, [id]);
  if (!existing) throw new HttpError(404, "not_found", "Дополнение не найдено.");
  const parsed = addonPatchSchema.safeParse(body);
  if (!parsed.success) throw new HttpError(400, "validation", "Проверьте дополнение.");
  await deps.db.run(
    `UPDATE addons SET name = ?, description = ?, price_rub = ?, enabled = ?, updated_at = ? WHERE id = ?`,
    [parsed.data.name, parsed.data.description, parsed.data.priceRub, parsed.data.enabled ? 1 : 0, deps.now().toISOString(), id],
  );
  const row = await deps.db.get(`SELECT * FROM addons WHERE id = ?`, [id]);
  if (!row) throw new HttpError(404, "not_found", "Дополнение не найдено.");
  return mapAddon(row);
}

export async function stats(deps: AppDeps) {
  const row = await deps.db.get(
    `SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN fulfillment_status = 'new' THEN 1 ELSE 0 END) AS new_count,
      SUM(CASE WHEN payment_status = 'awaiting_agreement' THEN 1 ELSE 0 END) AS awaiting_agreement,
      SUM(CASE WHEN payment_status = 'awaiting_payment' THEN 1 ELSE 0 END) AS awaiting_payment,
      SUM(CASE WHEN payment_status = 'paid' THEN 1 ELSE 0 END) AS paid,
      SUM(CASE WHEN payment_status = 'partial' THEN 1 ELSE 0 END) AS partial,
      SUM(CASE WHEN payment_status = 'refund' THEN 1 ELSE 0 END) AS refunded,
      SUM(CASE WHEN fulfillment_status = 'in_progress' THEN 1 ELSE 0 END) AS in_progress,
      SUM(CASE WHEN fulfillment_status = 'ready' THEN 1 ELSE 0 END) AS ready,
      SUM(CASE WHEN fulfillment_status = 'delivered' THEN 1 ELSE 0 END) AS delivered,
      SUM(CASE WHEN fulfillment_status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled,
      SUM(CASE WHEN payment_status = 'paid' THEN price_rub ELSE 0 END) AS revenue
    FROM orders`,
  );
  const source = row ?? {};
  return {
    total: num(source.total),
    new: num(source.new_count),
    awaitingAgreement: num(source.awaiting_agreement),
    awaitingPayment: num(source.awaiting_payment),
    paid: num(source.paid),
    partial: num(source.partial),
    refunded: num(source.refunded),
    inProgress: num(source.in_progress),
    ready: num(source.ready),
    delivered: num(source.delivered),
    cancelled: num(source.cancelled),
    revenueRub: num(source.revenue),
  };
}

export async function listTemplates(db: Db) {
  const rows = await db.all(`SELECT id, name, description, direction FROM templates ORDER BY name ASC`);
  return rows.map((row) => ({
    id: String(row.id),
    name: String(row.name),
    description: String(row.description),
    direction: String(row.direction),
  }));
}
