import { z } from "zod";
import { RETENTION_DAYS } from "./retention";

export const productSchema = z.object({
  id: z.string(),
  direction: z.enum(["personal", "kids", "corporate"]),
  questionnaire: z.enum(["close", "kids", "company"]),
  name: z.string(),
  description: z.string(),
  priceRub: z.number(),
  priceFrom: z.boolean(),
  composition: z.array(z.string()),
  popular: z.boolean(),
  enabled: z.boolean(),
  sortOrder: z.number(),
});

export const addonSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  priceRub: z.number(),
  enabled: z.boolean(),
  sortOrder: z.number(),
});

export const paymentSchema = z.object({
  method: z.string(),
  requisites: z.string(),
  comment: z.string(),
  confirmationContact: z.string(),
});

export const publicConfigSchema = z.object({
  studio: z.object({
    name: z.string(),
    slogan: z.string(),
    extra: z.string(),
    collection: z.string(),
  }),
  contacts: z.object({
    telegram: z.string(),
    vk: z.string(),
    email: z.string(),
    phone: z.string(),
  }),
  products: z.array(productSchema),
  addons: z.array(addonSchema),
  payment: paymentSchema.nullable(),
  reviews: z.array(z.object({ name: z.string(), text: z.string(), city: z.string() })),
  productionTime: z.string(),
  orderTerms: z.string(),
  retentionOptions: z.array(z.number()),
});

export const orderCreatedSchema = z.object({
  order: z.object({
    id: z.string(),
    productName: z.string(),
    priceRub: z.number(),
    priceIsFrom: z.boolean(),
    createdAt: z.string(),
    desiredDate: z.string(),
    uploadToken: z.string(),
    payment: paymentSchema.nullable(),
  }),
});

export const retentionOptions = [...RETENTION_DAYS];
