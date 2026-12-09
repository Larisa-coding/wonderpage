import { z } from "zod";
import { defaultOrderTerms, defaultProductionTime, studio } from "./catalog";

export const reviewSchema = z.object({
  name: z.string().trim().min(1).max(80),
  text: z.string().trim().min(1).max(400),
  city: z.string().trim().max(80).optional(),
  real: z.boolean(),
});

export const settingsSchema = z.object({
  slogan: z.string().trim().max(180).optional(),
  telegram: z.string().trim().max(80).optional(),
  vk: z.string().trim().max(120).optional(),
  email: z.string().trim().max(120).optional(),
  phone: z.string().trim().max(40).optional(),
  productionTime: z.string().trim().max(400).optional(),
  orderTerms: z.string().trim().max(800).optional(),
  defaultRetentionDays: z.union([z.literal(30), z.literal(90), z.literal(180), z.literal(365)]),
  payment: z.object({
    show: z.boolean(),
    method: z.string().trim().max(120),
    requisites: z.string().trim().max(1000),
    comment: z.string().trim().max(500),
    confirmationContact: z.string().trim().max(120),
  }),
  reviews: z.array(reviewSchema).max(30),
});

export type SiteSettings = z.infer<typeof settingsSchema>;
export type PublicReview = { name: string; text: string; city: string };

export const defaultSettings: SiteSettings = {
  slogan: "",
  telegram: "",
  vk: "",
  email: "",
  phone: "",
  productionTime: "",
  orderTerms: "",
  defaultRetentionDays: 90,
  payment: { show: false, method: "", requisites: "", comment: "", confirmationContact: "" },
  reviews: [],
};

export type PublicContacts = { telegram: string; vk: string; email: string; phone: string };
export type PublicPayment = { method: string; requisites: string; comment: string; confirmationContact: string } | null;

export function presentSettings(settings: SiteSettings, seed: PublicContacts) {
  const contacts: PublicContacts = {
    telegram: settings.telegram || seed.telegram || "",
    vk: settings.vk || seed.vk || "",
    email: settings.email || seed.email || "",
    phone: settings.phone || seed.phone || "",
  };
  const payment: PublicPayment =
    settings.payment.show && settings.payment.requisites.trim()
      ? {
          method: settings.payment.method,
          requisites: settings.payment.requisites,
          comment: settings.payment.comment,
          confirmationContact: settings.payment.confirmationContact,
        }
      : null;
  const reviews: PublicReview[] = settings.reviews
    .filter((review) => review.real && review.name.trim() && review.text.trim())
    .map((review) => ({ name: review.name, text: review.text, city: review.city ?? "" }));
  return {
    contacts,
    payment,
    reviews,
    productionTime: (settings.productionTime ?? "").trim() || defaultProductionTime,
    orderTerms: (settings.orderTerms ?? "").trim() || defaultOrderTerms,
    slogan: (settings.slogan ?? "").trim() || studio.slogan,
    defaultRetentionDays: settings.defaultRetentionDays,
  };
}
