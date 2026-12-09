import { z } from "zod";
import { safeUrl } from "./url";

export const TEMPLATE_IDS = [
  "christmas-kids",
  "romantic-gift",
  "family-greeting",
  "friends-gift",
  "advent-calendar",
  "christmas-quest",
  "corporate-quiz",
  "corporate-year-review",
  "secret-santa",
  "team-marathon",
  "gift-certificate",
] as const;

export type TemplateId = (typeof TEMPLATE_IDS)[number];

const linkSchema = z
  .string()
  .max(300)
  .optional()
  .refine((value) => value === undefined || value === "" || safeUrl(value) !== null, "Ссылка должна быть обычным адресом");

export const quizQuestionSchema = z
  .object({
    id: z.string().min(1).max(40),
    prompt: z.string().min(1).max(400),
    choices: z.array(z.object({ id: z.string().min(1).max(40), label: z.string().min(1).max(200) })).min(2).max(8),
    answerId: z.string().min(1).max(40),
    explanation: z.string().max(400).optional(),
    timerSec: z.number().int().min(5).max(120).optional(),
    scored: z.boolean().optional(),
  })
  .superRefine((question, ctx) => {
    if (question.scored === false) return;
    if (!question.choices.some((choice) => choice.id === question.answerId)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Укажите верный вариант", path: ["answerId"] });
    }
  });

export const questTaskSchema = z.object({
  id: z.string().min(1).max(40),
  title: z.string().min(1).max(120),
  prompt: z.string().min(1).max(600),
  type: z.enum(["choice", "code", "find"]),
  hint: z.string().min(1).max(300),
  success: z.string().min(1).max(300),
  answer: z.string().min(1).max(80),
  choices: z.array(z.object({ id: z.string().min(1).max(40), label: z.string().min(1).max(200) })).max(8).optional(),
  objects: z
    .array(z.object({ id: z.string().min(1).max(40), label: z.string().min(1).max(80), emoji: z.string().min(1).max(8) }))
    .max(8)
    .optional(),
});

export const adventBoxSchema = z.object({
  id: z.string().min(1).max(40),
  title: z.string().min(1).max(80),
  kind: z.enum(["text", "photo", "riddle", "compliment", "task", "audio", "video", "link", "surprise"]),
  body: z.string().min(1).max(800),
  riddleAnswer: z.string().max(80).optional(),
  linkLabel: z.string().max(80).optional(),
  linkUrl: linkSchema,
  mediaId: z.string().max(40).optional(),
  openDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export const giftDataSchema = z.object({
  template: z.enum(TEMPLATE_IDS),
  recipient: z.object({
    name: z.string().trim().min(1).max(80),
    age: z.number().int().min(0).max(120).optional(),
  }),
  content: z.object({
    kicker: z.string().max(120).optional(),
    title: z.string().trim().min(1).max(160),
    message: z.string().trim().min(1).max(5000),
    achievements: z.array(z.string().max(200)).max(12).optional(),
    goodDeeds: z.array(z.string().max(240)).max(8).optional(),
    photos: z
      .array(
        z.object({
          id: z.string().max(40).optional(),
          caption: z.string().max(200).optional(),
          alt: z.string().max(200).optional(),
          date: z.string().max(40).optional(),
          memory: z.string().max(500).optional(),
        }),
      )
      .max(24)
      .optional(),
    reasons: z.array(z.string().max(240)).max(10).optional(),
    quiz: z.array(quizQuestionSchema).max(20).optional(),
    letter: z.string().max(8000).optional(),
    finalMessage: z.string().max(2000).optional(),
    finale: z
      .object({
        title: z.string().max(160),
        invitation: z.string().max(600).optional(),
        certificate: z.string().max(300).optional(),
        secret: z.string().max(600).optional(),
        wish: z.string().max(400).optional(),
        linkLabel: z.string().max(80).optional(),
        linkUrl: linkSchema,
      })
      .optional(),
    tasks: z.array(questTaskSchema).max(20).optional(),
    boxes: z.array(adventBoxSchema).max(24).optional(),
    rounds: z
      .array(
        z.object({
          id: z.string().min(1).max(40),
          title: z.string().min(1).max(120),
          questions: z.array(quizQuestionSchema).min(1).max(12),
        }),
      )
      .max(12)
      .optional(),
    company: z.string().max(120).optional(),
    parentMessage: z.string().max(1200).optional(),
    secretNote: z.string().max(600).optional(),
    certificateTitle: z.string().max(160).optional(),
    videoMediaId: z.string().max(40).optional(),
    audioMediaId: z.string().max(40).optional(),
    stats: z.array(z.object({ label: z.string().max(80), value: z.string().max(40) })).max(8).optional(),
    events: z.array(z.string().max(240)).max(12).optional(),
    nominations: z
      .array(z.object({ title: z.string().max(80), name: z.string().max(80), note: z.string().max(200).optional() }))
      .max(12)
      .optional(),
    thanks: z.array(z.string().max(240)).max(12).optional(),
    plans: z.array(z.string().max(240)).max(12).optional(),
    leaderMessage: z.string().max(2000).optional(),
    participants: z.array(z.object({ name: z.string().min(1).max(80), wish: z.string().max(300).optional() })).max(40).optional(),
    days: z
      .array(
        z.object({
          id: z.string().min(1).max(40),
          title: z.string().min(1).max(80),
          task: z.string().min(1).max(500),
          reward: z.string().max(200),
          openDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
        }),
      )
      .max(31)
      .optional(),
    dateLock: z.boolean().optional(),
    code: z.string().max(40).optional(),
  }),
  settings: z.object({
    snow: z.boolean().optional(),
    music: z.boolean().optional(),
    accent: z.enum(["gold", "ice", "lavender", "rose"]).optional(),
    retentionDays: z.union([z.literal(30), z.literal(90), z.literal(180), z.literal(365)]).optional(),
  }),
});

export type GiftData = z.infer<typeof giftDataSchema>;
export type QuizQuestion = z.infer<typeof quizQuestionSchema>;

export function certificateGift(recipient: string, note: string, code: string): GiftData {
  return {
    template: "gift-certificate",
    recipient: { name: recipient },
    content: {
      kicker: "Сертификат WonderPage",
      title: `Сертификат для ${recipient}`,
      message: note,
      certificateTitle: "Именной сертификат студии",
      code,
      finalMessage: "Сертификат активируется вручную. Это не банковское обязательство и не электронные деньги.",
    },
    settings: { snow: true, accent: "gold", retentionDays: 365 },
  };
}
