import { z } from "zod";

const personName = /^[\p{L}\p{M}][\p{L}\p{M}\s.'’-]{1,79}$/u;
const recipientName = /^[\p{L}\p{M}0-9][\p{L}\p{M}0-9\s.'’«»"-]{1,79}$/u;

const kidsQuestionnaire = z.object({
  kind: z.literal("kids"),
  age: z.string().trim().min(1, "Укажите возраст").max(20),
  interests: z.string().trim().min(1, "Расскажите про интересы").max(500),
  achievements: z.string().trim().max(800).optional(),
  characters: z.string().trim().max(300).optional(),
  parentWishes: z.string().trim().max(1000).optional(),
  parentConfirmed: z.literal(true, { errorMap: () => ({ message: "Нужно подтверждение родителя" }) }),
});

const closeQuestionnaire = z.object({
  kind: z.literal("close"),
  relation: z.string().trim().min(1, "Кто получатель для вас?").max(80),
  character: z.string().trim().max(500).optional(),
  memories: z.string().trim().max(1000).optional(),
  jokes: z.string().trim().max(500).optional(),
  wishText: z.string().trim().max(1000).optional(),
  finalGift: z.string().trim().max(300).optional(),
});

const companyQuestionnaire = z.object({
  kind: z.literal("company"),
  companyName: z.string().trim().min(1, "Как называется компания?").max(120),
  headcount: z.string().trim().min(1, "Сколько человек?").max(40),
  departments: z.string().trim().max(300).optional(),
  teamNotes: z.string().trim().max(1000).optional(),
  yearEvents: z.string().trim().max(1000).optional(),
  rounds: z.string().trim().max(300).optional(),
  brandNotes: z.string().trim().max(500).optional(),
});

export const orderRequestSchema = z
  .object({
    buyerName: z.string().trim().min(2, "Как к вам обращаться?").max(80).regex(personName, "В имени нужны буквы"),
    contactType: z.enum(["telegram", "phone", "vk", "email"]),
    contactValue: z.string().trim().min(3, "Нужен контакт").max(80),
    productId: z.string().trim().min(1).max(80),
    recipientName: z.string().trim().min(2, "Как зовут получателя?").max(80).regex(recipientName, "Проверьте имя получателя"),
    desiredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Выберите дату"),
    comment: z.string().trim().min(2, "Напишите хотя бы пару слов").max(2000),
    greetingText: z.string().trim().max(2000).optional(),
    wishes: z.string().trim().max(2000).optional(),
    addonIds: z.array(z.string().min(1).max(80)).max(8).optional(),
    questionnaire: z.discriminatedUnion("kind", [kidsQuestionnaire, closeQuestionnaire, companyQuestionnaire]),
    hp: z.string().max(200).optional(),
  })
  .superRefine((value, ctx) => {
    const message = contactError(value.contactType, value.contactValue);
    if (message) ctx.addIssue({ code: z.ZodIssueCode.custom, message, path: ["contactValue"] });
  });

export type OrderRequest = z.infer<typeof orderRequestSchema>;

function contactError(type: OrderRequest["contactType"], value: string): string | null {
  if (type === "email") return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? null : "Нужна почта вида name@example.com";
  if (type === "phone") {
    const digits = value.replace(/\D/g, "");
    return digits.length >= 10 && digits.length <= 15 ? null : "Нужен телефон, минимум 10 цифр";
  }
  if (type === "telegram") {
    const handle = value.replace(/^https?:\/\/t\.me\//i, "").replace(/^@/, "");
    if (/^[a-zA-Z0-9_]{5,32}$/.test(handle)) return null;
    const digits = value.replace(/\D/g, "");
    if (digits.length >= 10 && digits.length <= 15) return null;
    return "Укажите @username или телефон в Telegram";
  }
  return value.length >= 3 ? null : "Укажите ссылку или id ВКонтакте";
}

export function zodFields(error: z.ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    if (!fields[key]) fields[key] = issue.message;
  }
  return fields;
}

export const PAYMENT_STATUSES = ["awaiting_agreement", "awaiting_payment", "paid", "partial", "refund", "cancelled"] as const;
export const FULFILLMENT_STATUSES = ["new", "awaiting_payment", "in_progress", "ready", "delivered", "cancelled"] as const;
export const PAGE_STATUSES = ["draft", "published", "hidden", "archived"] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export type FulfillmentStatus = (typeof FULFILLMENT_STATUSES)[number];
export type PageStatus = (typeof PAGE_STATUSES)[number];

export const paymentStatusLabel: Record<PaymentStatus, string> = {
  awaiting_agreement: "Ждёт договорённости",
  awaiting_payment: "Ждёт оплату",
  paid: "Оплачен",
  partial: "Частично",
  refund: "Возврат",
  cancelled: "Оплата отменена",
};

export const fulfillmentStatusLabel: Record<FulfillmentStatus, string> = {
  new: "Новая",
  awaiting_payment: "Ждёт оплату",
  in_progress: "В работе",
  ready: "Готово",
  delivered: "Передано",
  cancelled: "Отменено",
};

export const pageStatusLabel: Record<PageStatus, string> = {
  draft: "Черновик",
  published: "Опубликовано",
  hidden: "Скрыто",
  archived: "Архив",
};
