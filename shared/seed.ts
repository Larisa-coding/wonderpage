import { seedAddons, seedProducts, templateCatalog } from "./catalog";
import type { Db } from "./db";
import { schemaSql } from "./schema";
import { defaultSettings } from "./settings";

export async function migrateAndSeed(db: Db, nowIso: string): Promise<void> {
  await db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    id TEXT PRIMARY KEY,
    applied_at TEXT NOT NULL
  )`);
  const applied = await db.get(`SELECT id FROM schema_migrations WHERE id = ?`, ["0001_init"]);
  if (!applied) {
    await db.exec(schemaSql);
    await db.run(`INSERT OR IGNORE INTO schema_migrations (id, applied_at) VALUES (?, ?)`, ["0001_init", nowIso]);
  }
  await seedCatalog(db, nowIso);
}

async function seedCatalog(db: Db, nowIso: string): Promise<void> {
  for (const template of templateCatalog) {
    await db.run(
      `INSERT INTO templates (id, name, description, direction) VALUES (?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET name = excluded.name, description = excluded.description, direction = excluded.direction`,
      [template.id, template.name, template.description, template.direction],
    );
  }
  const seeded = await db.get(`SELECT key FROM admin_settings WHERE key = ?`, ["seeded"]);
  if (!seeded) {
    for (const product of seedProducts) {
      await db.run(
        `INSERT OR IGNORE INTO products
          (id, direction, questionnaire, name, description, price_rub, price_from, composition_json, popular, enabled, sort_order, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          product.id,
          product.direction,
          product.questionnaire,
          product.name,
          product.description,
          product.priceRub,
          product.priceFrom ? 1 : 0,
          JSON.stringify(product.composition),
          product.popular ? 1 : 0,
          product.enabled ? 1 : 0,
          product.sortOrder,
          nowIso,
        ],
      );
    }
    for (const addon of seedAddons) {
      await db.run(
        `INSERT OR IGNORE INTO addons (id, name, description, price_rub, enabled, sort_order, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [addon.id, addon.name, addon.description, addon.priceRub, addon.enabled ? 1 : 0, addon.sortOrder, nowIso],
      );
    }
    await db.run(`INSERT OR IGNORE INTO admin_settings (key, value_json, updated_at) VALUES ('seeded', '1', ?)`, [nowIso]);
  }
  const site = await db.get(`SELECT key FROM admin_settings WHERE key = ?`, ["site"]);
  if (!site) {
    await db.run(`INSERT OR IGNORE INTO admin_settings (key, value_json, updated_at) VALUES ('site', ?, ?)`, [
      JSON.stringify(defaultSettings),
      nowIso,
    ]);
  }
}
