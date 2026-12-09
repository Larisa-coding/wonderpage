import { describe, expect, it } from "vitest";
import { demoGifts, exampleFor } from "../shared/demos";
import { TEMPLATE_IDS, giftDataSchema } from "../shared/gift";

describe("demo gifts", () => {
  it("parses every playable example", () => {
    for (const gift of Object.values(demoGifts)) {
      expect(giftDataSchema.safeParse(gift).success).toBe(true);
    }
    for (const template of TEMPLATE_IDS) {
      expect(giftDataSchema.safeParse(exampleFor(template)).success).toBe(true);
    }
  });
});
