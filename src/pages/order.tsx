import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { quote, QuoteError, type Product } from "../../shared/catalog";
import { FILE_LIMITS, type FileRole } from "../../shared/mime";
import { orderCreatedSchema } from "../../shared/public";
import { fallbackTelegramText, successTelegramText, telegramHref } from "../../shared/telegram";
import { formatQuote } from "../../shared/text";
import { ApiError, apiSend, uploadFile } from "../lib/api";
import { useCatalog } from "../lib/catalog";
import { Button, Container, Field, controlClass } from "../components/ui";

const draftKey = "wp-order-draft";

type ContactType = "telegram" | "phone" | "vk" | "email";
type LocalFile = { key: string; file: File; role: FileRole; progress: number; error: string };

type Draft = {
  productId: string;
  buyerName: string;
  contactType: ContactType;
  contactValue: string;
  recipientName: string;
  desiredDate: string;
  comment: string;
  greetingText: string;
  wishes: string;
  addonIds: string[];
  age: string;
  interests: string;
  achievements: string;
  characters: string;
  parentWishes: string;
  parentConfirmed: boolean;
  relation: string;
  character: string;
  memories: string;
  jokes: string;
  wishText: string;
  finalGift: string;
  companyName: string;
  headcount: string;
  departments: string;
  teamNotes: string;
  yearEvents: string;
  rounds: string;
  brandNotes: string;
};

const emptyDraft: Draft = {
  productId: "",
  buyerName: "",
  contactType: "telegram",
  contactValue: "",
  recipientName: "",
  desiredDate: "",
  comment: "",
  greetingText: "",
  wishes: "",
  addonIds: [],
  age: "",
  interests: "",
  achievements: "",
  characters: "",
  parentWishes: "",
  parentConfirmed: false,
  relation: "",
  character: "",
  memories: "",
  jokes: "",
  wishText: "",
  finalGift: "",
  companyName: "",
  headcount: "",
  departments: "",
  teamNotes: "",
  yearEvents: "",
  rounds: "",
  brandNotes: "",
};

const demoProduct: Record<string, string> = {
  "/demo/letter": "pismo-ded-moroz",
  "/demo/romantic": "novogodnee-priklyuchenie",
  "/demo/family": "novogodnee-priklyuchenie",
  "/demo/friends": "novogodnee-priklyuchenie",
  "/demo/advent": "bolshoe-priklyuchenie",
  "/demo/quest": "personalnyj-kvest",
  "/demo/quiz": "kviz-20",
  "/demo/year-review": "itogi-goda",
  "/demo/secret-santa": "kviz-20",
  "/demo/marathon": "kviz-20",
};

function shiftDate(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function loadDraft(): Draft {
  try {
    const raw = sessionStorage.getItem(draftKey);
    if (!raw) return emptyDraft;
    const parsed = JSON.parse(raw) as Partial<Draft>;
    return { ...emptyDraft, ...parsed, addonIds: Array.isArray(parsed.addonIds) ? parsed.addonIds.filter((item) => typeof item === "string") : [] };
  } catch {
    return emptyDraft;
  }
}

export default function OrderPage() {
  const catalog = useCatalog();
  const [params] = useSearchParams();
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [ready, setReady] = useState(false);
  const [step, setStep] = useState(0);
  const [hp, setHp] = useState("");
  const [files, setFiles] = useState<LocalFile[]>([]);
  const [health, setHealth] = useState<"unknown" | "ok" | "down">("unknown");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState<{ id: string; productName: string; priceRub: number; priceIsFrom: boolean; uploadNote: string } | null>(null);

  useEffect(() => {
    const stored = loadDraft();
    const fromProduct = params.get("product") ?? "";
    const fromDemo = demoProduct[params.get("demo") ?? ""] ?? "";
    const productId = fromProduct || fromDemo || stored.productId;
    setDraft({ ...stored, productId });
    setReady(true);
  }, [params]);

  useEffect(() => {
    if (!ready) return;
    const { addonIds, ...rest } = draft;
    sessionStorage.setItem(draftKey, JSON.stringify({ ...rest, addonIds }));
  }, [draft, ready]);

  useEffect(() => {
    fetch("/api/health")
      .then((response) => setHealth(response.ok ? "ok" : "down"))
      .catch(() => setHealth("down"));
  }, []);

  const product = catalog.products.find((item) => item.id === draft.productId) ?? null;
  const priced = useMemo(() => {
    if (!product) return null;
    try {
      return quote(product, catalog.addons, draft.addonIds);
    } catch (reason) {
      if (reason instanceof QuoteError) return null;
      return null;
    }
  }, [catalog.addons, draft.addonIds, product]);

  const patch = (partial: Partial<Draft>) => setDraft((current) => ({ ...current, ...partial }));

  const handleFiles = (list: FileList | null) => {
    if (!list) return;
    const next: LocalFile[] = [];
    for (const file of Array.from(list)) {
      if (files.length + next.length >= FILE_LIMITS.maxFiles) break;
      const role = guessRole(file);
      const limit = role === "video" ? FILE_LIMITS.video : role === "audio" ? FILE_LIMITS.audio : role === "brand" ? FILE_LIMITS.brand : FILE_LIMITS.photo;
      next.push({
        key: `${file.name}-${file.size}-${file.lastModified}`,
        file,
        role,
        progress: 0,
        error: file.size > limit ? "Файл больше допустимого размера и не будет отправлен." : "",
      });
    }
    setFiles((current) => [...current, ...next].slice(0, FILE_LIMITS.maxFiles));
  };

  const handleSubmit = async () => {
    if (!product || sending) return;
    setSending(true);
    setError("");
    setFields({});
    const questionnaire = buildQuestionnaire(product, draft);
    if (!questionnaire) {
      setSending(false);
      setError("Для детского заказа нужно подтверждение родителя. Заявка не отправлена.");
      setFields({ "questionnaire.parentConfirmed": "Нужно подтверждение родителя" });
      return;
    }
    const body = {
      buyerName: draft.buyerName,
      contactType: draft.contactType,
      contactValue: draft.contactValue,
      productId: product.id,
      recipientName: draft.recipientName,
      desiredDate: draft.desiredDate,
      comment: draft.comment,
      greetingText: draft.greetingText,
      wishes: draft.wishes,
      addonIds: draft.addonIds,
      questionnaire,
      hp,
    };
    try {
      const raw = await apiSend("/api/orders", "POST", body);
      const parsed = orderCreatedSchema.safeParse(raw);
      if (!parsed.success) {
        setError("Сервер ответил неожиданно. Номер заявки не показываем: непонятно, сохранилась ли она.");
        setSending(false);
        return;
      }
      const order = parsed.data.order;
      const notes: string[] = [];
      for (const item of files) {
        if (item.error) {
          notes.push(`${item.file.name}: ${item.error}`);
          continue;
        }
        try {
          await uploadFile(`/api/orders/${order.id}/files`, item.file, item.role, order.uploadToken, (ratio) => {
            setFiles((current) => current.map((file) => (file.key === item.key ? { ...file, progress: ratio } : file)));
          });
        } catch (reason) {
          const message = reason instanceof ApiError ? reason.message : "Файл не загрузился.";
          notes.push(`${item.file.name}: ${message}`);
        }
      }
      sessionStorage.removeItem(draftKey);
      setSaved({
        id: order.id,
        productName: order.productName,
        priceRub: order.priceRub,
        priceIsFrom: order.priceIsFrom,
        uploadNote: notes.length ? notes.join(" ") : files.length ? "Файлы прикреплены к заявке." : "",
      });
    } catch (reason) {
      const message = reason instanceof ApiError ? reason.message : "Сервер не ответил. Заявка не сохранена.";
      setError(message);
      if (reason instanceof ApiError && reason.fields) setFields(reason.fields);
    } finally {
      setSending(false);
    }
  };

  if (saved) {
    const href = telegramHref(catalog.contacts.telegram, successTelegramText(saved.id, saved.productName));
    return (
      <Container className="py-16">
        <p className="kicker">Заявка</p>
        <h1 className="display mt-3 text-5xl">Спасибо! Ваша заявка принята. Мы свяжемся с вами для уточнения деталей и подтверждения заказа.</h1>
        <p className="mt-4 text-ice">Номер {saved.id}. Формат «{saved.productName}». Сумма к подтверждению: {formatQuote(saved.priceRub, saved.priceIsFrom)}. Деньги на сайте не списываются.</p>
        {saved.uploadNote ? <p className="mt-3 text-gold">{saved.uploadNote}</p> : null}
        <ol className="mt-6 grid gap-2 text-ice">
          <li>1. Мы читаем заявку.</li>
          <li>2. Пишем в контакт, который вы указали.</li>
          <li>3. Подтверждаем срок и цену.</li>
          <li>4. Собираем страницу после договорённости и присылаем ссылку.</li>
        </ol>
        {catalog.payment ? (
          <p className="mt-4 whitespace-pre-wrap">{catalog.payment.requisites}</p>
        ) : (
          <p className="mt-4 text-ice">Способ оплаты пришлём лично после подтверждения заказа.</p>
        )}
        <div className="mt-6">
          <Button href={href} variant="ghost">Написать в Telegram номер заявки</Button>
        </div>
      </Container>
    );
  }

  const fallbackHref = telegramHref(
    catalog.contacts.telegram,
    fallbackTelegramText({
      buyerName: draft.buyerName || "не указано",
      contactType: draft.contactType,
      contactValue: draft.contactValue || "не указан",
      productName: product?.name || draft.productId || "не выбран",
      recipientName: draft.recipientName || "не указан",
      desiredDate: draft.desiredDate || "не указана",
      comment: draft.comment || "без комментария",
    }),
  );

  return (
    <Container className="py-12">
      <p className="kicker">Заявка</p>
      <h1 className="display mt-3 text-5xl">Расскажите, кому подарок</h1>
      <p className="mt-3 max-w-2xl text-ice">Аккаунт не нужен. Оплата на сайте не проходит. Если сервер не сохранит заявку, мы так и напишем и не придумаем номер.</p>
      {health === "down" ? (
        <p className="mt-4 rounded-2xl border border-gold/40 p-4 text-gold" role="status">
          Сервер заявок сейчас не отвечает. Форму можно заполнить, но сохранить заказ не получится, пока он молчит.
        </p>
      ) : null}
      {catalog.status === "fallback" ? <p className="mt-4 text-ice">Сервер цен не ответил. Показан базовый прайс. Сохранение проверим только в момент отправки.</p> : null}
      <ol className="mt-6 flex flex-wrap gap-3 text-sm text-ice" aria-label="Шаги заявки">
        {["Формат", "Контакт", "Получатель", "Детали"].map((label, index) => (
          <li key={label} className={index === step ? "text-gold" : ""}>
            {index + 1}. {label}
          </li>
        ))}
      </ol>

      <form
        className="mt-8 grid max-w-2xl gap-5"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (step < 3) setStep((value) => value + 1);
          else void handleSubmit();
        }}
      >
        <div className="absolute -left-[9999px] h-0 overflow-hidden" aria-hidden="true">
          <label>
            Не заполняйте
            <input tabIndex={-1} autoComplete="off" value={hp} onChange={(event) => setHp(event.target.value)} />
          </label>
        </div>

        {step === 0 ? (
          <fieldset className="grid gap-3">
            <legend className="text-lg">Формат</legend>
            {catalog.status === "loading" ? <p className="text-ice">Загружаем цены…</p> : null}
            {catalog.products.map((item) => (
              <label key={item.id} className="glass flex items-start gap-3 rounded-2xl p-4">
                <input type="radio" name="product" checked={draft.productId === item.id} onChange={() => patch({ productId: item.id, addonIds: [] })} />
                <span>
                  <span className="block font-semibold">{item.name}</span>
                  <span className="block text-sm text-ice">{item.description}</span>
                  <span className="text-gold">{formatQuote(item.priceRub, item.priceFrom)}</span>
                </span>
              </label>
            ))}
            {fields.productId ? <p className="text-gold" role="alert">{fields.productId}</p> : null}
          </fieldset>
        ) : null}

        {step === 1 ? (
          <div className="grid gap-4">
            <Field id="buyer" label="Как к вам обращаться" error={fields.buyerName}>
              <input id="buyer" className={controlClass} value={draft.buyerName} autoComplete="name" onChange={(event) => patch({ buyerName: event.target.value })} />
            </Field>
            <Field id="contact-type" label="Куда писать">
              <select id="contact-type" className={controlClass} value={draft.contactType} onChange={(event) => patch({ contactType: event.target.value as ContactType })}>
                <option value="telegram">Telegram</option>
                <option value="phone">Телефон</option>
                <option value="vk">ВКонтакте</option>
                <option value="email">Почта</option>
              </select>
            </Field>
            <Field id="contact" label="Контакт" error={fields.contactValue}>
              <input id="contact" className={controlClass} value={draft.contactValue} autoComplete="on" onChange={(event) => patch({ contactValue: event.target.value })} />
            </Field>
          </div>
        ) : null}

        {step === 2 && product ? <Questionnaire product={product} draft={draft} fields={fields} onChange={patch} /> : null}
        {step === 2 && !product ? <p className="text-ice">Сначала выберите формат.</p> : null}

        {step === 3 ? (
          <div className="grid gap-4">
            <Field id="comment" label="Комментарий" error={fields.comment} hint="Пара слов, без которых мы не поймём задачу.">
              <textarea id="comment" className={`${controlClass} min-h-28`} value={draft.comment} onChange={(event) => patch({ comment: event.target.value })} />
            </Field>
            <Field id="greeting" label="Текст поздравления, если уже есть">
              <textarea id="greeting" className={`${controlClass} min-h-24`} value={draft.greetingText} onChange={(event) => patch({ greetingText: event.target.value })} />
            </Field>
            <Field id="wishes" label="Пожелания к тону">
              <textarea id="wishes" className={`${controlClass} min-h-24`} value={draft.wishes} onChange={(event) => patch({ wishes: event.target.value })} />
            </Field>
            <fieldset>
              <legend className="text-sm">Дополнения</legend>
              <div className="mt-2 grid gap-2">
                {catalog.addons.map((addon) => (
                  <label key={addon.id} className="flex items-start gap-3 rounded-2xl border border-white/10 px-3 py-3">
                    <input
                      type="checkbox"
                      checked={draft.addonIds.includes(addon.id)}
                      onChange={(event) => {
                        patch({
                          addonIds: event.target.checked ? [...draft.addonIds, addon.id] : draft.addonIds.filter((id) => id !== addon.id),
                        });
                      }}
                    />
                    <span>
                      {addon.name}
                      <span className="block text-sm text-ice">{addon.description}</span>
                      <span className="text-gold">{formatQuote(addon.priceRub)}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <Field id="files" label="Файлы" hint="jpg, png, webp, mp4, webm, mp3, wav, m4a. Тип проверим по содержимому, не по названию.">
              <input
                id="files"
                className={controlClass}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,audio/mpeg,audio/wav,audio/mp4"
                onChange={(event) => {
                  handleFiles(event.target.files);
                  event.target.value = "";
                }}
              />
            </Field>
            <ul className="grid gap-2">
              {files.map((item) => (
                <li key={item.key} className="rounded-2xl border border-white/10 px-3 py-3 text-sm">
                  <span className="flex flex-wrap items-center justify-between gap-2">
                    <span>{item.file.name}</span>
                    <button type="button" className="text-gold" onClick={() => setFiles((current) => current.filter((file) => file.key !== item.key))}>
                      Убрать
                    </button>
                  </span>
                  <label className="mt-2 grid gap-1">
                    Что это
                    <select
                      className={controlClass}
                      value={item.role}
                      onChange={(event) => setFiles((current) => current.map((file) => (file.key === item.key ? { ...file, role: event.target.value as FileRole } : file)))}
                    >
                      <option value="photo">Фото</option>
                      <option value="video">Видео</option>
                      <option value="audio">Аудио</option>
                      <option value="brand">Логотип</option>
                    </select>
                  </label>
                  {item.progress > 0 && item.progress < 1 ? <progress className="mt-2 w-full" value={item.progress} max={1} /> : null}
                  {item.error ? <p className="text-gold">{item.error}</p> : null}
                </li>
              ))}
            </ul>
            {priced && product ? <p className="text-lg text-gold">К подтверждению: {formatQuote(priced.priceRub, priced.priceIsFrom)}. Это не списание.</p> : null}
          </div>
        ) : null}

        {error ? (
          <div role="alert" className="rounded-2xl border border-gold/40 p-4">
            <p>{error}</p>
            <p className="mt-2 text-sm text-ice">Заявка не сохранена. Данные формы на месте. Файлы в Telegram не прикладываются.</p>
            <Button href={fallbackHref} className="mt-3" variant="ghost">
              Отправить текст заявки в Telegram
            </Button>
          </div>
        ) : null}
        {Object.entries(fields).filter(([key]) => !["buyerName", "contactValue", "comment", "productId"].includes(key)).map(([key, message]) => (
          <p key={key} className="text-sm text-gold">{message}</p>
        ))}

        <div className="flex flex-wrap gap-3">
          {step > 0 ? (
            <Button variant="ghost" onClick={() => setStep((value) => value - 1)}>
              Назад
            </Button>
          ) : null}
          <Button type="submit" disabled={sending || (step === 0 && !draft.productId) || catalog.status === "loading"}>
            {step < 3 ? "Дальше" : sending ? "Отправляем…" : "Отправить заявку"}
          </Button>
        </div>
      </form>
    </Container>
  );
}

function Questionnaire({
  product,
  draft,
  fields,
  onChange,
}: {
  product: Product;
  draft: Draft;
  fields: Record<string, string>;
  onChange: (partial: Partial<Draft>) => void;
}) {
  return (
    <div className="grid gap-4">
      <Field id="recipient" label={product.questionnaire === "company" ? "Кому адресована страница" : "Как зовут получателя"} error={fields.recipientName}>
        <input id="recipient" className={controlClass} value={draft.recipientName} onChange={(event) => onChange({ recipientName: event.target.value })} />
      </Field>
      <Field id="date" label="Желаемая дата" error={fields.desiredDate}>
        <input id="date" type="date" className={controlClass} min={shiftDate(-1)} max={shiftDate(366 * 2)} value={draft.desiredDate} onChange={(event) => onChange({ desiredDate: event.target.value })} />
      </Field>
      {product.questionnaire === "kids" ? (
        <>
          <Field id="age" label="Возраст" error={fields["questionnaire.age"]}>
            <input id="age" className={controlClass} value={draft.age} onChange={(event) => onChange({ age: event.target.value })} />
          </Field>
          <Field id="interests" label="Интересы" error={fields["questionnaire.interests"]}>
            <textarea id="interests" className={`${controlClass} min-h-24`} value={draft.interests} onChange={(event) => onChange({ interests: event.target.value })} />
          </Field>
          <Field id="achievements" label="Чем гордится">
            <textarea id="achievements" className={`${controlClass} min-h-20`} value={draft.achievements} onChange={(event) => onChange({ achievements: event.target.value })} />
          </Field>
          <Field id="characters" label="Любимые герои, если есть">
            <input id="characters" className={controlClass} value={draft.characters} onChange={(event) => onChange({ characters: event.target.value })} />
          </Field>
          <Field id="parent-wishes" label="Что важно родителю">
            <textarea id="parent-wishes" className={`${controlClass} min-h-20`} value={draft.parentWishes} onChange={(event) => onChange({ parentWishes: event.target.value })} />
          </Field>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" checked={draft.parentConfirmed} onChange={(event) => onChange({ parentConfirmed: event.target.checked })} />
            <span>Я родитель или законный представитель и разрешаю использовать эти материалы для подарка ребёнку.</span>
          </label>
        </>
      ) : null}
      {product.questionnaire === "close" ? (
        <>
          <Field id="relation" label="Кто это для вас" error={fields["questionnaire.relation"]}>
            <input id="relation" className={controlClass} value={draft.relation} onChange={(event) => onChange({ relation: event.target.value })} />
          </Field>
          <Field id="character" label="Характер">
            <textarea id="character" className={`${controlClass} min-h-20`} value={draft.character} onChange={(event) => onChange({ character: event.target.value })} />
          </Field>
          <Field id="memories" label="Воспоминания">
            <textarea id="memories" className={`${controlClass} min-h-24`} value={draft.memories} onChange={(event) => onChange({ memories: event.target.value })} />
          </Field>
          <Field id="jokes" label="Шутки, которые поймёте только вы">
            <textarea id="jokes" className={`${controlClass} min-h-20`} value={draft.jokes} onChange={(event) => onChange({ jokes: event.target.value })} />
          </Field>
          <Field id="wish-text" label="Что сказать в финале">
            <textarea id="wish-text" className={`${controlClass} min-h-20`} value={draft.wishText} onChange={(event) => onChange({ wishText: event.target.value })} />
          </Field>
          <Field id="final-gift" label="Финальный сюрприз, если уже знаете">
            <input id="final-gift" className={controlClass} value={draft.finalGift} onChange={(event) => onChange({ finalGift: event.target.value })} />
          </Field>
        </>
      ) : null}
      {product.questionnaire === "company" ? (
        <>
          <Field id="company" label="Компания" error={fields["questionnaire.companyName"]}>
            <input id="company" className={controlClass} value={draft.companyName} onChange={(event) => onChange({ companyName: event.target.value })} />
          </Field>
          <Field id="headcount" label="Сколько человек" error={fields["questionnaire.headcount"]}>
            <input id="headcount" className={controlClass} value={draft.headcount} onChange={(event) => onChange({ headcount: event.target.value })} />
          </Field>
          <Field id="departments" label="Отделы">
            <input id="departments" className={controlClass} value={draft.departments} onChange={(event) => onChange({ departments: event.target.value })} />
          </Field>
          <Field id="team" label="Как общается команда">
            <textarea id="team" className={`${controlClass} min-h-20`} value={draft.teamNotes} onChange={(event) => onChange({ teamNotes: event.target.value })} />
          </Field>
          <Field id="events" label="События года">
            <textarea id="events" className={`${controlClass} min-h-20`} value={draft.yearEvents} onChange={(event) => onChange({ yearEvents: event.target.value })} />
          </Field>
          <Field id="rounds" label="Какие раунды нужны">
            <input id="rounds" className={controlClass} value={draft.rounds} onChange={(event) => onChange({ rounds: event.target.value })} />
          </Field>
          <Field id="brand" label="Как представлять название">
            <textarea id="brand" className={`${controlClass} min-h-20`} value={draft.brandNotes} onChange={(event) => onChange({ brandNotes: event.target.value })} />
          </Field>
        </>
      ) : null}
    </div>
  );
}

function buildQuestionnaire(product: Product, draft: Draft) {
  if (product.questionnaire === "kids") {
    if (!draft.parentConfirmed) return null;
    return {
      kind: "kids" as const,
      age: draft.age,
      interests: draft.interests,
      achievements: draft.achievements,
      characters: draft.characters,
      parentWishes: draft.parentWishes,
      parentConfirmed: true as const,
    };
  }
  if (product.questionnaire === "company") {
    return {
      kind: "company" as const,
      companyName: draft.companyName,
      headcount: draft.headcount,
      departments: draft.departments,
      teamNotes: draft.teamNotes,
      yearEvents: draft.yearEvents,
      rounds: draft.rounds,
      brandNotes: draft.brandNotes,
    };
  }
  return {
    kind: "close" as const,
    relation: draft.relation,
    character: draft.character,
    memories: draft.memories,
    jokes: draft.jokes,
    wishText: draft.wishText,
    finalGift: draft.finalGift,
  };
}

function guessRole(file: File): FileRole {
  if (file.type.startsWith("video/")) return "video";
  if (file.type.startsWith("audio/")) return "audio";
  return "photo";
}
