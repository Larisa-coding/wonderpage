import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { quote, QuoteError, resolveAddons, resolveCatalog, seedAddons, seedProducts } from "../shared/catalog";
import { checkQuestAnswer } from "../shared/quest";
import { isExpired, extendExpiry, isDesiredDateOk } from "../shared/retention";
import { applySeo, resolveSeo } from "../shared/seo";
import { schemaSql } from "../shared/schema";
import { safeEqual } from "../shared/security";
import { derange, drawNames } from "../shared/santa";
import { sniffMime } from "../shared/mime";
import { safeUrl } from "../shared/url";
import { orderId, isOrderId, isPublicId, randomId } from "../shared/ids";

const now = new Date("2026-12-09T03:00:00.000Z");

describe("domain", () => {
  it("keeps the migration file and the bundled schema identical", () => {
    expect(readFileSync("migrations/0001_init.sql", "utf8").trim()).toBe(schemaSql.trim());
  });

  it("quotes addons without trusting a client price", () => {
    const product = seedProducts[0];
    if (!product) throw new Error("missing product");
    const rush = seedAddons.find((item) => item.id === "rush");
    if (!rush) throw new Error("missing addon");
    const result = quote(product, seedAddons, ["rush", "rush"]);
    expect(result.priceRub).toBe(product.priceRub + rush.priceRub);
    expect(result.addons).toHaveLength(1);
    expect(() => quote(product, seedAddons, ["nope"])).toThrow(QuoteError);
  });

  it("does not merge a failed catalog with a live empty one", () => {
    expect(resolveCatalog(null).some((item) => item.id === "pismo-ded-moroz")).toBe(true);
    expect(resolveCatalog([])).toEqual([]);
    expect(resolveAddons(null).length).toBeGreaterThan(0);
  });

  it("normalizes quest answers and keeps choice ids exact", () => {
    expect(checkQuestAnswer("code", "Ёлка", " елка ")).toBe(true);
    expect(checkQuestAnswer("choice", "fir", "Fir")).toBe(false);
    expect(checkQuestAnswer("find", "key", "key")).toBe(true);
  });

  it("extends retention from the later of now and the current end", () => {
    expect(isExpired("2026-12-01T00:00:00.000Z", now)).toBe(true);
    expect(isExpired("2026-12-20T00:00:00.000Z", now)).toBe(false);
    expect(extendExpiry("2026-12-01T00:00:00.000Z", 30, now)).toBe("2027-01-08T03:00:00.000Z");
    expect(extendExpiry("2026-12-20T00:00:00.000Z", 30, now)).toBe("2027-01-19T00:00:00.000Z");
    expect(isDesiredDateOk("2026-12-09", now)).toBe(true);
    expect(isDesiredDateOk("2020-01-01", now)).toBe(false);
  });

  it("draws a derangement and refuses duplicate names", () => {
    const names = ["Ника", "Глеб", "Марта", "Олег"];
    for (let i = 0; i < 30; i += 1) {
      const drawn = drawNames(names);
      if ("error" in drawn) throw new Error(drawn.error);
      expect(new Set(drawn.pairs.map((pair) => pair.receiver)).size).toBe(4);
      expect(drawn.pairs.every((pair) => pair.giver !== pair.receiver)).toBe(true);
    }
    expect(derange([1, 2]).every((value, index) => value !== [1, 2][index])).toBe(true);
    expect("error" in drawNames(["Аня", "аня"])).toBe(true);
  });

  it("sniffs real signatures and rejects a renamed executable", () => {
    const png = Uint8Array.from(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64"));
    expect(sniffMime(png)).toBe("image/png");
    expect(sniffMime(Uint8Array.from([0xff, 0xd8, 0xff, 0x00, 0x11, 0x22]))).toBe("image/jpeg");
    expect(sniffMime(Uint8Array.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00, 0x04, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]))).toBeNull();
  });

  it("rejects unsafe links and compares secrets without length shortcuts that skip the check", () => {
    expect(safeUrl("javascript:alert(1)")).toBeNull();
    expect(safeUrl("/demo/letter")).toBe("/demo/letter");
    expect(safeUrl("https://example.com/a")).toBe("https://example.com/a");
    expect(safeEqual("same", "same")).toBe(true);
    expect(safeEqual("same", "same ")).toBe(false);
    expect(safeEqual("short", "much-longer-value")).toBe(false);
  });

  it("keeps personal pages out of the title and index", () => {
    const html = `<html><head><title>Old</title><meta name="description" content="old" /><meta name="robots" content="index,follow" /><link rel="canonical" href="http://old/" /><meta property="og:title" content="old" /><meta property="og:description" content="old" /><meta property="og:url" content="http://old/" /><meta property="og:image" content="http://old/og.svg" /></head><body>Мира</body></html>`;
    const next = applySeo(html, "/p/abcdefghjkmnpq", "https://gifts.example");
    expect(next).toContain("noindex");
    expect(next).toContain("Персональный подарок");
    expect(next).not.toContain("Секретная история");
    expect(resolveSeo("/p/abcdefghjkmnpq").description).toBe("Страница по персональной ссылке.");
    expect(resolveSeo("/admin").robots).toContain("noindex");
    expect(resolveSeo("/kids").title).toContain("Деда Мороза");
  });

  it("issues order ids that match the public pattern", () => {
    const id = orderId(now);
    expect(isOrderId(id)).toBe(true);
    expect(isPublicId(randomId(12))).toBe(true);
    expect(id.includes("@")).toBe(false);
  });
});
