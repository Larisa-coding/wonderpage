import { useEffect, useState, type FormEvent } from "react";
import { Link, NavLink, Route, Routes, useNavigate, useParams, useSearchParams } from "react-router-dom";
import QRCode from "qrcode";
import { templateCatalog, type Addon, type Product } from "../../shared/catalog";
import { blankGift, exampleFor } from "../../shared/demos";
import { giftDataSchema, TEMPLATE_IDS, type GiftData, type TemplateId } from "../../shared/gift";
import {
  FULFILLMENT_STATUSES,
  PAYMENT_STATUSES,
  fulfillmentStatusLabel,
  pageStatusLabel,
  paymentStatusLabel,
  type FulfillmentStatus,
  type PageStatus,
  type PaymentStatus,
} from "../../shared/order";
import { RETENTION_DAYS, type RetentionDays } from "../../shared/retention";
import { defaultSettings, type SiteSettings } from "../../shared/settings";
import { formatDateTime, formatDay, formatQuote } from "../../shared/text";
import { Seo } from "../components/seo";
import { Button, Container, Field, Modal, controlClass } from "../components/ui";
import { GiftExperience } from "../engines/experience";
import { ApiError, apiSend, copyText, uploadFile } from "../lib/api";

type OrderRow = {
  id: string;
  createdAt: string;
  buyerName: string;
  contactType: string;
  contactValue: string;
  productName: string;
  priceRub: number;
  priceIsFrom: boolean;
  recipientName: string;
  desiredDate: string;
  paymentStatus: PaymentStatus;
  fulfillmentStatus: FulfillmentStatus;
  dueDate: string | null;
  comment: string;
  adminComment: string;
  greetingText: string;
  wishes: string;
  questionnaire: unknown;
  addons: { name: string; priceRub: number }[];
  files?: { id: string; name: string; mime: string; size: number; role: string }[];
  events?: { id: string; createdAt: string; message: string }[];
  pages?: { id: string; status: string; template: string }[];
};

type PageRow = {
  id: string;
  template: string;
  recipientName: string;
  status: PageStatus;
  publishedAt: string | null;
  expiresAt: string | null;
  retentionDays: number;
  orderId: string | null;
  updatedAt: string;
  data?: GiftData;
  media?: { id: string; mime: string; size: number }[];
};

function AnswerList({ value }: { value: unknown }) {
  if (!value || typeof value !== "object") return null;
  return (
    <dl className="mt-4 grid gap-2 text-sm">
      {Object.entries(value as Record<string, unknown>).map(([key, item]) => (
        <div key={key}>
          <dt className="text-ice">{key}</dt>
          <dd className="whitespace-pre-wrap">{String(item)}</dd>
        </div>
      ))}
    </dl>
  );
}

function errorText(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return "Сервер не ответил. Ничего не изменено.";
}

export default function AdminApp() {
  const [state, setState] = useState<"loading" | "in" | "out" | "down">("loading");
  useEffect(() => {
    apiSend("/api/admin/me")
      .then(() => setState("in"))
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 401) setState("out");
        else if (error instanceof ApiError && error.status === 503) setState("out");
        else setState("down");
      });
  }, []);
  return (
    <div className="min-h-screen">
      <Seo />
      {state === "loading" ? <p className="p-8 text-ice">Проверяем вход…</p> : null}
      {state === "down" ? <p className="p-8 text-gold">Сервер админки не отвечает. Войти нельзя, и это не экран «доступ запрещён».</p> : null}
      {state === "out" ? <Login onSuccess={() => setState("in")} /> : null}
      {state === "in" ? <Shell onLogout={() => setState("out")} /> : null}
    </div>
  );
}

function Login({ onSuccess }: { onSuccess: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      await apiSend("/api/admin/login", "POST", { password });
      setPassword("");
      onSuccess();
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setPending(false);
    }
  };
  return (
    <Container className="py-20">
      <form className="mx-auto grid max-w-md gap-4" onSubmit={handleSubmit}>
        <p className="kicker">Служебный вход</p>
        <h1 className="display text-5xl">Админка</h1>
        <p className="text-sm text-ice">Пароль берётся из переменной окружения сервера ADMIN_PASSWORD. На странице его нет и в браузер он не сохраняется.</p>
        <Field id="admin-password" label="Пароль" error={error}>
          <input id="admin-password" type="password" className={controlClass} value={password} autoComplete="current-password" onChange={(event) => setPassword(event.target.value)} />
        </Field>
        <Button type="submit" disabled={pending}>{pending ? "Проверяем…" : "Войти"}</Button>
      </form>
    </Container>
  );
}

function Shell({ onLogout }: { onLogout: () => void }) {
  const links = [
    ["/admin", "Сводка"],
    ["/admin/orders", "Заявки"],
    ["/admin/pages", "Страницы"],
    ["/admin/products", "Цены"],
    ["/admin/settings", "Настройки"],
  ];
  return (
    <div>
      <header className="no-print border-b border-white/10">
        <Container className="flex flex-wrap items-center justify-between gap-3 py-4">
          <p className="display text-2xl text-gold">WonderPage</p>
          <nav className="flex flex-wrap gap-3 text-sm" aria-label="Админка">
            {links.map(([to, label]) => (
              <NavLink key={to} to={to} end={to === "/admin"} className={({ isActive }) => (isActive ? "text-gold" : "text-ice")}>
                {label}
              </NavLink>
            ))}
          </nav>
          <Button
            variant="ghost"
            onClick={() => {
              void apiSend("/api/admin/logout", "POST").finally(onLogout);
            }}
          >
            Выйти
          </Button>
        </Container>
      </header>
      <Routes>
        <Route index element={<Dashboard />} />
        <Route path="orders" element={<Orders />} />
        <Route path="orders/:id" element={<OrderCard />} />
        <Route path="pages" element={<Pages />} />
        <Route path="pages/new" element={<Editor />} />
        <Route path="pages/:id" element={<Editor />} />
        <Route path="products" element={<Products />} />
        <Route path="settings" element={<Settings />} />
      </Routes>
    </div>
  );
}

function Dashboard() {
  const [stats, setStats] = useState<Record<string, number> | null>(null);
  const [expiring, setExpiring] = useState<PageRow[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    apiSend("/api/admin/stats")
      .then((data) => setStats(data as Record<string, number>))
      .catch((reason: unknown) => setError(errorText(reason)));
    apiSend("/api/admin/expiring?within=14")
      .then((data) => {
        const pages = (data as { pages?: PageRow[] }).pages ?? [];
        setExpiring(pages);
      })
      .catch(() => setExpiring([]));
  }, []);
  const cards = [
    ["Всего", stats?.total],
    ["Новые", stats?.new],
    ["Ждут договорённости", stats?.awaitingAgreement],
    ["Ждут оплату", stats?.awaitingPayment],
    ["Оплачены", stats?.paid],
    ["В работе", stats?.inProgress],
    ["Готово", stats?.ready],
    ["Передано", stats?.delivered],
    ["Выручка по отметке «оплачен», ₽", stats?.revenueRub],
  ];
  return (
    <Container className="py-8">
      <h1 className="display text-5xl">Сводка</h1>
      {error ? <p className="mt-4 text-gold">{error}</p> : null}
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map(([label, value]) => (
          <article key={String(label)} className="glass rounded-3xl p-4">
            <p className="text-sm text-ice">{label}</p>
            <p className="display text-4xl">{value ?? "…"}</p>
          </article>
        ))}
      </div>
      <p className="mt-4 text-sm text-ice">Выручка — сумма заказов, которые вы сами отметили оплаченными. Сайт оплату не проверяет.</p>
      <h2 className="display mt-10 text-3xl">Срок в ближайшие 14 дней</h2>
      <ul className="mt-3 grid gap-2">
        {expiring.length ? expiring.map((page) => (
          <li key={page.id}>
            <Link className="text-gold" to={`/admin/pages/${page.id}`}>{page.recipientName}</Link>
            <span className="text-ice"> · до {page.expiresAt ? formatDateTime(page.expiresAt) : "без даты"}</span>
          </li>
        )) : <li className="text-ice">Нет страниц с близким сроком. Просроченные тоже попадают в этот список, пока их не продлили: сами они не удаляются.</li>}
      </ul>
    </Container>
  );
}

function Orders() {
  const [q, setQ] = useState("");
  const [fulfillment, setFulfillment] = useState("");
  const [payment, setPayment] = useState("");
  const [sort, setSort] = useState("desc");
  const [rows, setRows] = useState<OrderRow[]>([]);
  const [error, setError] = useState("");
  const load = () => {
    const query = new URLSearchParams({ q, fulfillment, payment, sort });
    apiSend(`/api/admin/orders?${query.toString()}`)
      .then((data) => setRows((data as { orders: OrderRow[] }).orders))
      .catch((reason: unknown) => setError(errorText(reason)));
  };
  useEffect(load, [q, fulfillment, payment, sort]);
  return (
    <Container className="py-8">
      <h1 className="display text-5xl">Заявки</h1>
      <div className="mt-4 grid gap-3 md:grid-cols-4">
        <input className={controlClass} placeholder="Поиск" aria-label="Поиск" value={q} onChange={(event) => setQ(event.target.value)} />
        <select className={controlClass} aria-label="Производство" value={fulfillment} onChange={(event) => setFulfillment(event.target.value)}>
          <option value="">Все этапы</option>
          {FULFILLMENT_STATUSES.map((status) => <option key={status} value={status}>{fulfillmentStatusLabel[status]}</option>)}
        </select>
        <select className={controlClass} aria-label="Оплата" value={payment} onChange={(event) => setPayment(event.target.value)}>
          <option value="">Все оплаты</option>
          {PAYMENT_STATUSES.map((status) => <option key={status} value={status}>{paymentStatusLabel[status]}</option>)}
        </select>
        <select className={controlClass} aria-label="Сортировка" value={sort} onChange={(event) => setSort(event.target.value)}>
          <option value="desc">Сначала новые</option>
          <option value="asc">Сначала старые</option>
        </select>
      </div>
      {error ? <p className="mt-4 text-gold">{error}</p> : null}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="text-ice">
            <tr>
              <th className="py-2">Номер</th>
              <th>Кто</th>
              <th>Кому</th>
              <th>Формат</th>
              <th>Сумма</th>
              <th>Оплата</th>
              <th>Этап</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-white/10">
                <td className="py-3"><Link className="text-gold" to={`/admin/orders/${row.id}`}>{row.id}</Link></td>
                <td>{row.buyerName}</td>
                <td>{row.recipientName}</td>
                <td>{row.productName}</td>
                <td>{formatQuote(row.priceRub, row.priceIsFrom)}</td>
                <td>{paymentStatusLabel[row.paymentStatus]}</td>
                <td>{fulfillmentStatusLabel[row.fulfillmentStatus]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Container>
  );
}

function OrderCard() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState<OrderRow | null>(null);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [amount, setAmount] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [certificate, setCertificate] = useState("");
  const load = () => {
    apiSend(`/api/admin/orders/${id}`)
      .then((data) => setOrder((data as { order: OrderRow }).order))
      .catch((reason: unknown) => setError(errorText(reason)));
  };
  useEffect(load, [id]);
  if (!order) return <Container className="py-8"><p>{error || "Открываем заявку…"}</p></Container>;
  const save = async (patch: Record<string, unknown>) => {
    setError("");
    try {
      const data = await apiSend(`/api/admin/orders/${order.id}`, "PATCH", patch);
      setOrder((data as { order: OrderRow }).order);
      setNote("Сохранено. Оплата меняется только этой отметкой.");
    } catch (reason) {
      setError(errorText(reason));
    }
  };
  return (
    <Container className="py-8">
      <p className="kicker">{formatDateTime(order.createdAt)}</p>
      <h1 className="display text-5xl">{order.id}</h1>
      <p className="mt-2">{order.buyerName} · {order.contactType}: {order.contactValue}</p>
      <p className="mt-1">Кому: {order.recipientName}. Дата: {formatDay(order.desiredDate)}. {formatQuote(order.priceRub, order.priceIsFrom)}</p>
      <p className="mt-3 whitespace-pre-wrap text-ice">{order.comment}</p>
      {order.greetingText ? <p className="mt-2 whitespace-pre-wrap">{order.greetingText}</p> : null}
      {order.wishes ? <p className="mt-2 text-ice">{order.wishes}</p> : null}
      <AnswerList value={order.questionnaire} />
      <div className="mt-6 grid gap-3 md:grid-cols-2">
        <label className="grid gap-2 text-sm">Этап
          <select className={controlClass} value={order.fulfillmentStatus} onChange={(event) => void save({ fulfillmentStatus: event.target.value })}>
            {FULFILLMENT_STATUSES.map((status) => <option key={status} value={status}>{fulfillmentStatusLabel[status]}</option>)}
          </select>
        </label>
        <label className="grid gap-2 text-sm">Оплата, только вручную
          <select className={controlClass} value={order.paymentStatus} onChange={(event) => void save({ paymentStatus: event.target.value, paymentAmount: amount ? Number(amount) : undefined })}>
            {PAYMENT_STATUSES.map((status) => <option key={status} value={status}>{paymentStatusLabel[status]}</option>)}
          </select>
        </label>
        <Field id="amount" label="Сумма для «частично» и «возврат»" hint="Для «оплачен» можно оставить пустой: запишется цена заказа.">
          <input id="amount" className={controlClass} inputMode="numeric" value={amount} onChange={(event) => setAmount(event.target.value)} />
        </Field>
        <Field id="due" label="Срок сдачи">
          <input id="due" type="date" className={controlClass} value={order.dueDate ?? ""} onChange={(event) => void save({ dueDate: event.target.value || null })} />
        </Field>
        <Field id="price" label="Сумма заказа, ₽">
          <input id="price" className={controlClass} defaultValue={order.priceRub} onBlur={(event) => void save({ priceRub: Number(event.target.value) })} />
        </Field>
        <Field id="admin-comment" label="Служебный комментарий">
          <textarea id="admin-comment" className={`${controlClass} min-h-24`} defaultValue={order.adminComment} onBlur={(event) => void save({ adminComment: event.target.value })} />
        </Field>
      </div>
      {note ? <p className="mt-3 text-ice">{note}</p> : null}
      {error ? <p className="mt-3 text-gold" role="alert">{error}</p> : null}
      <h2 className="mt-8 text-2xl">Файлы</h2>
      <ul className="mt-2 grid gap-2">
        {(order.files ?? []).map((file) => (
          <li key={file.id}><a className="text-gold" href={`/api/admin/files/${file.id}`}>{file.name}</a> · {file.role} · {file.mime}</li>
        ))}
      </ul>
      <Field id="order-file" label="Прикрепить файл">
        <input id="order-file" className={controlClass} type="file" onChange={(event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          void uploadFile(`/api/admin/orders/${order.id}/files`, file, "photo", "", () => undefined).then(load).catch((reason: unknown) => setError(errorText(reason)));
        }} />
      </Field>
      <h2 className="mt-8 text-2xl">Страница</h2>
      <ul className="mt-2">
        {(order.pages ?? []).map((page) => (
          <li key={page.id}><Link className="text-gold" to={`/admin/pages/${page.id}`}>{page.id}</Link> · {pageStatusLabel[page.status as PageStatus] ?? page.status}</li>
        ))}
      </ul>
      <Button to={`/admin/pages/new?order=${order.id}`} className="mt-3">Собрать страницу</Button>
      <h2 className="mt-8 text-2xl">Сертификат</h2>
      {order.paymentStatus === "paid" ? (
        <form className="mt-3 grid gap-3" onSubmit={(event) => {
          event.preventDefault();
          void apiSend(`/api/admin/orders/${order.id}/certificate`, "POST", { note: certificate }).then((data) => {
            const page = data as { path?: string };
            if (page.path) navigate(page.path.replace("/p/", "/admin/pages/"));
          }).catch((reason: unknown) => setError(errorText(reason)));
        }}>
          <textarea className={`${controlClass} min-h-24`} aria-label="Текст сертификата" value={certificate} onChange={(event) => setCertificate(event.target.value)} />
          <Button type="submit">Выпустить сертификат</Button>
        </form>
      ) : (
        <p className="mt-2 text-ice">Сертификат выпускается после вашей отметки «оплачен». Сама кнопка оплату не создаёт.</p>
      )}
      <h2 className="mt-8 text-2xl">История</h2>
      <ul className="mt-2 grid gap-1 text-sm text-ice">
        {(order.events ?? []).map((event) => <li key={event.id}>{formatDateTime(event.createdAt)} · {event.message}</li>)}
      </ul>
      <Button className="mt-8" variant="ghost" onClick={() => setConfirmDelete(true)}>Удалить заявку и файлы</Button>
      {confirmDelete ? (
        <Modal
          title="Удалить заявку?"
          body="Заявка и её файлы будут удалены. Страницы отвяжутся, но сами не сотрутся, пока вы не удалите их отдельно."
          confirmLabel="Удалить"
          onClose={() => setConfirmDelete(false)}
          onConfirm={() => {
            void apiSend(`/api/admin/orders/${order.id}`, "DELETE").then(() => navigate("/admin/orders")).catch((reason: unknown) => setError(errorText(reason)));
          }}
        />
      ) : null}
    </Container>
  );
}

function Pages() {
  const [pages, setPages] = useState<PageRow[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    apiSend("/api/admin/pages")
      .then((data) => setPages((data as { pages: PageRow[] }).pages))
      .catch((reason: unknown) => setError(errorText(reason)));
  }, []);
  return (
    <Container className="py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="display text-5xl">Страницы</h1>
        <Button to="/admin/pages/new">Новая</Button>
      </div>
      {error ? <p className="mt-4 text-gold">{error}</p> : null}
      <ul className="mt-6 grid gap-3">
        {pages.map((page) => (
          <li key={page.id} className="glass rounded-3xl p-4">
            <Link className="text-gold" to={`/admin/pages/${page.id}`}>{page.recipientName}</Link>
            <p className="text-sm text-ice">{pageStatusLabel[page.status] ?? page.status} · {page.template} · {page.expiresAt ? `до ${formatDateTime(page.expiresAt)}` : "срок ещё не идёт"}</p>
          </li>
        ))}
      </ul>
    </Container>
  );
}

function Editor() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [data, setData] = useState<GiftData>(() => blankGift("romantic-gift"));
  const [orderId, setOrderId] = useState(params.get("order") ?? "");
  const [status, setStatus] = useState<PageStatus | "new">("new");
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [preview, setPreview] = useState(false);
  const [seen, setSeen] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [extendDays, setExtendDays] = useState<RetentionDays>(90);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    apiSend(`/api/admin/pages/${id}`)
      .then((body) => {
        if (!active) return;
        const page = (body as { page: PageRow }).page;
        if (page.data) setData(page.data);
        setStatus(page.status);
        setExpiresAt(page.expiresAt);
        if (page.orderId) setOrderId(page.orderId);
        setDirty(false);
      })
      .catch((reason: unknown) => {
        if (active) setError(errorText(reason));
      });
    return () => {
      active = false;
    };
  }, [id]);

  const change = (next: GiftData) => {
    setData(next);
    setDirty(true);
    setSeen(false);
  };

  const save = async () => {
    const parsed = giftDataSchema.safeParse(tidy(data));
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Проверьте тексты.");
      return;
    }
    try {
      if (!id) {
        const body = await apiSend("/api/admin/pages", "POST", { data: parsed.data, orderId: orderId || undefined });
        const page = (body as { page: PageRow }).page;
        setDirty(false);
        navigate(`/admin/pages/${page.id}`, { replace: true });
        return;
      }
      const body = await apiSend(`/api/admin/pages/${id}`, "PATCH", { data: parsed.data });
      const page = (body as { page: PageRow }).page;
      if (page.data) setData(page.data);
      setDirty(false);
      setNote("Черновик сохранён. Гости его не видят, пока вы не опубликуете.");
      setError("");
    } catch (reason) {
      setError(errorText(reason));
    }
  };

  const act = async (path: string, body?: unknown) => {
    if (!id) return;
    try {
      const response = await apiSend(`/api/admin/pages/${id}/${path}`, "POST", body);
      const page = (response as { page: PageRow }).page;
      setStatus(page.status);
      setExpiresAt(page.expiresAt);
      setNote(page.status === "published" ? "Опубликовано. Ссылка открывается." : "Статус обновлён.");
      setError("");
    } catch (reason) {
      setError(errorText(reason));
    }
  };

  return (
    <Container className="py-8">
      <h1 className="display text-5xl">{id ? "Страница" : "Новая страница"}</h1>
      {id ? <p className="mt-2 text-ice">Статус: {status === "new" ? "ещё не создана" : pageStatusLabel[status]}. {expiresAt ? `Открыта до ${formatDateTime(expiresAt)}.` : "Срок начнётся в момент публикации."}</p> : null}
      <div className="mt-6 grid gap-4">
        {!id ? (
          <Field id="order-link" label="Номер заявки, если есть">
            <input id="order-link" className={controlClass} value={orderId} onChange={(event) => setOrderId(event.target.value)} />
          </Field>
        ) : null}
        <Field id="template" label="Сценарий">
          <select id="template" className={controlClass} value={data.template} onChange={(event) => change({ ...data, template: event.target.value as TemplateId })}>
            {TEMPLATE_IDS.map((template) => <option key={template} value={template}>{templateCatalog.find((item) => item.id === template)?.name ?? template}</option>)}
          </select>
        </Field>
        <Button variant="ghost" onClick={() => {
          if (window.confirm("Подставить пример? Имена вымышленные, их нужно заменить.")) change(exampleFor(data.template));
        }}>Подставить пример</Button>
        <div className="grid gap-4 md:grid-cols-2">
          <Field id="name" label="Имя получателя">
            <input id="name" className={controlClass} value={data.recipient.name} onChange={(event) => change({ ...data, recipient: { ...data.recipient, name: event.target.value } })} />
          </Field>
          <Field id="age" label="Возраст, если нужен">
            <input id="age" className={controlClass} value={data.recipient.age ?? ""} onChange={(event) => {
              const age = Number(event.target.value);
              change({ ...data, recipient: { name: data.recipient.name, ...(event.target.value && Number.isFinite(age) ? { age } : {}) } });
            }} />
          </Field>
        </div>
        <Field id="title" label="Заголовок">
          <input id="title" className={controlClass} value={data.content.title} onChange={(event) => change({ ...data, content: { ...data.content, title: event.target.value } })} />
        </Field>
        <Field id="kicker" label="Маленькая строка сверху">
          <input id="kicker" className={controlClass} value={data.content.kicker ?? ""} onChange={(event) => change({ ...data, content: { ...data.content, kicker: event.target.value } })} />
        </Field>
        <Field id="message" label="Главный текст">
          <textarea id="message" className={`${controlClass} min-h-32`} value={data.content.message} onChange={(event) => change({ ...data, content: { ...data.content, message: event.target.value } })} />
        </Field>
        <Field id="letter" label="Письмо">
          <textarea id="letter" className={`${controlClass} min-h-32`} value={data.content.letter ?? ""} onChange={(event) => change({ ...data, content: { ...data.content, letter: event.target.value } })} />
        </Field>
        <Field id="wish" label="Финал">
          <textarea id="wish" className={`${controlClass} min-h-24`} value={data.content.finale?.wish ?? ""} onChange={(event) => change({ ...data, content: { ...data.content, finale: { title: data.content.finale?.title || "Финал", wish: event.target.value } } })} />
        </Field>
        <Field id="lines" label="Причины или добрые дела, по строке">
          <textarea id="lines" className={`${controlClass} min-h-24`} value={(data.content.reasons ?? data.content.goodDeeds ?? []).join("\n")} onChange={(event) => {
            const list = event.target.value.split("\n");
            const content = data.template === "christmas-kids" ? { ...data.content, goodDeeds: list } : { ...data.content, reasons: list };
            change({ ...data, content });
          }} />
        </Field>
        <div className="grid gap-4 md:grid-cols-2">
          <Field id="retention" label="Срок, дни">
            <select id="retention" className={controlClass} value={data.settings.retentionDays ?? 90} onChange={(event) => change({ ...data, settings: { ...data.settings, retentionDays: Number(event.target.value) as RetentionDays } })}>
              {RETENTION_DAYS.map((days) => <option key={days} value={days}>{days}</option>)}
            </select>
          </Field>
          <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={Boolean(data.settings.snow)} onChange={(event) => change({ ...data, settings: { ...data.settings, snow: event.target.checked } })} />Снег</label>
          <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={Boolean(data.settings.music)} onChange={(event) => change({ ...data, settings: { ...data.settings, music: event.target.checked } })} />Кнопка Jingle Bells на странице</label>
        </div>
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button onClick={() => void save()}>Сохранить</Button>
        <Button variant="ghost" onClick={() => { setPreview(true); setSeen(true); }}>Предпросмотр</Button>
        <Button variant="ghost" disabled={!id || !seen || dirty || status === "published"} onClick={() => void act("publish")}>Опубликовать</Button>
      </div>
      <p className="mt-2 text-sm text-ice">{!seen || dirty ? "Сначала сохраните и откройте предпросмотр. Черновик гости не видят." : "Предпросмотр открыт для текущих текстов."}</p>
      {note ? <p className="mt-2">{note}</p> : null}
      {error ? <p className="mt-2 text-gold" role="alert">{error}</p> : null}
      {id ? (
        <div className="mt-6 flex flex-wrap gap-3">
          <Button variant="ghost" onClick={() => void act("hide")}>Скрыть</Button>
          <Button variant="ghost" onClick={() => void act("archive")}>В архив</Button>
          <Button variant="ghost" onClick={() => void act("restore")}>Вернуть в черновик</Button>
          <label className="flex items-center gap-2 text-sm">Продлить
            <select className={controlClass} value={extendDays} onChange={(event) => setExtendDays(Number(event.target.value) as RetentionDays)}>
              {RETENTION_DAYS.map((days) => <option key={days} value={days}>{days}</option>)}
            </select>
          </label>
          <Button variant="ghost" onClick={() => void act("extend", { days: extendDays })}>Продлить срок</Button>
          <Button variant="quiet" onClick={() => setConfirmDelete(true)}>Удалить страницу</Button>
        </div>
      ) : null}
      {id ? <MediaBox pageId={id} onError={setError} /> : null}
      {id ? <ShareBox id={id} status={status} recipient={data.recipient.name} wish={data.content.finale?.wish || data.content.message} /> : null}
      {preview ? (
        <div className="mt-10 rounded-3xl border border-white/10 p-4">
          <p className="text-sm text-gold">Это предпросмотр, не живая ссылка.</p>
          <div className="mt-4">
            <GiftExperience data={tidy(data)} mediaBase={id ? `/api/admin/pages/${id}/media` : undefined} storageKey={id ?? "preview"} />
          </div>
        </div>
      ) : null}
      {confirmDelete && id ? (
        <Modal title="Удалить страницу?" body="Страница и её файлы будут удалены. Ссылка перестанет открываться." confirmLabel="Удалить" onClose={() => setConfirmDelete(false)} onConfirm={() => {
          void apiSend(`/api/admin/pages/${id}`, "DELETE").then(() => navigate("/admin/pages")).catch((reason: unknown) => setError(errorText(reason)));
        }} />
      ) : null}
    </Container>
  );
}

function tidy(data: GiftData): GiftData {
  const content = { ...data.content };
  if (content.goodDeeds) content.goodDeeds = content.goodDeeds.map((item) => item.trim()).filter(Boolean);
  if (content.reasons) content.reasons = content.reasons.map((item) => item.trim()).filter(Boolean);
  if (content.letter === "") delete content.letter;
  if (content.kicker === "") delete content.kicker;
  return { ...data, content, recipient: { ...data.recipient, name: data.recipient.name.trim() } };
}

function MediaBox({ pageId, onError }: { pageId: string; onError: (value: string) => void }) {
  const [mediaId, setMediaId] = useState("");
  return (
    <div className="mt-6">
      <Field id="media" label="Файл страницы" hint={mediaId ? `Идентификатор для вставки в подарок: ${mediaId}` : "После загрузки появится идентификатор. Его можно вписать в фото."}>
        <input id="media" type="file" className={controlClass} onChange={(event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          void uploadFile(`/api/admin/pages/${pageId}/media`, file, "photo", "", () => undefined)
            .then((body) => {
              const media = (body as { media?: { id?: string } }).media;
              if (media?.id) setMediaId(media.id);
            })
            .catch((reason: unknown) => onError(errorText(reason)));
        }} />
      </Field>
    </div>
  );
}

function ShareBox({ id, status, recipient, wish }: { id: string; status: PageStatus | "new"; recipient: string; wish: string }) {
  const url = `${window.location.origin}/p/${id}`;
  const [src, setSrc] = useState("");
  const [copied, setCopied] = useState("");
  useEffect(() => {
    let stop = false;
    void QRCode.toDataURL(url, { margin: 1, width: 280, color: { dark: "#10172B", light: "#F7F8FC" } })
      .then((value) => {
        if (!stop) setSrc(value);
      })
      .catch(() => {
        if (!stop) setSrc("");
      });
    return () => {
      stop = true;
    };
  }, [url]);
  const live = status === "published";
  return (
    <section className="mt-8 rounded-3xl border border-gold/30 p-5">
      <h2 className="text-2xl">Ссылка и карточка</h2>
      <p className="mt-2 text-sm text-ice">{live ? "Страница опубликована, ссылка открывается." : "Страница ещё не опубликована. Ссылку можно скопировать, гости её не откроют."}</p>
      <label className="mt-3 grid gap-2 text-sm">Адрес
        <input className={controlClass} readOnly value={url} onFocus={(event) => event.currentTarget.select()} />
      </label>
      <Button className="mt-3" variant="ghost" onClick={() => {
        void copyText(url).then((ok) => setCopied(ok ? "Скопировано" : "Скопируйте из поля выше"));
      }}>Копировать ссылку</Button>
      {copied ? <p className="mt-2" role="status">{copied}. {live ? "" : "Гости пока увидят, что подарок готовится."}</p> : null}
      {src ? <img src={src} alt={`QR-код страницы для ${recipient}`} className="mt-4 h-40 w-40 bg-snow p-2" /> : <p className="mt-4 text-ice">QR не собрался.</p>}
      <div className="mt-4 max-w-sm rounded-3xl border border-white/15 p-4 text-center">
        <p className="display text-3xl">WonderPage</p>
        <p className="mt-2 text-xl">{recipient}</p>
        <p className="mt-2 text-sm text-ice">{wish.slice(0, 180)}</p>
        <p className="mt-2 text-xs">Откройте камерой</p>
      </div>
      <Button className="mt-3" variant="quiet" onClick={() => window.print()}>Карточка для печати</Button>
    </section>
  );
}

function Products() {
  const [products, setProducts] = useState<Product[]>([]);
  const [addons, setAddons] = useState<Addon[]>([]);
  const [error, setError] = useState("");
  const load = () => {
    apiSend("/api/admin/products")
      .then((data) => {
        const body = data as { products: Product[]; addons: Addon[] };
        setProducts(body.products);
        setAddons(body.addons);
      })
      .catch((reason: unknown) => setError(errorText(reason)));
  };
  useEffect(load, []);
  const saveProduct = async (product: Product) => {
    try {
      await apiSend(`/api/admin/products/${product.id}`, "PATCH", {
        name: product.name,
        description: product.description,
        priceRub: product.priceRub,
        priceFrom: product.priceFrom,
        composition: product.composition.length ? product.composition : ["Состав"],
        popular: product.popular,
        enabled: product.enabled,
        sortOrder: product.sortOrder,
      });
      setError("");
      load();
    } catch (reason) {
      setError(errorText(reason));
    }
  };
  return (
    <Container className="py-8">
      <h1 className="display text-5xl">Цены</h1>
      <p className="mt-2 text-ice">На сайте у формата одна цена. Пустой каталог с сервера не смешивается с базовым прайсом.</p>
      {error ? <p className="mt-3 text-gold">{error}</p> : null}
      <div className="mt-6 grid gap-4">
        {products.map((product) => (
          <article key={product.id} className="glass grid gap-3 rounded-3xl p-4">
            <input className={controlClass} aria-label="Название" value={product.name} onChange={(event) => setProducts((current) => current.map((item) => item.id === product.id ? { ...item, name: event.target.value } : item))} />
            <textarea className={`${controlClass} min-h-20`} aria-label="Описание" value={product.description} onChange={(event) => setProducts((current) => current.map((item) => item.id === product.id ? { ...item, description: event.target.value } : item))} />
            <div className="grid gap-3 sm:grid-cols-3">
              <input className={controlClass} aria-label="Цена" inputMode="numeric" value={product.priceRub} onChange={(event) => setProducts((current) => current.map((item) => item.id === product.id ? { ...item, priceRub: Number(event.target.value) } : item))} />
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={product.priceFrom} onChange={(event) => setProducts((current) => current.map((item) => item.id === product.id ? { ...item, priceFrom: event.target.checked } : item))} />Цена «от»</label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={product.popular} onChange={(event) => setProducts((current) => current.map((item) => item.id === product.id ? { ...item, popular: event.target.checked } : item))} />Популярный</label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={product.enabled} onChange={(event) => setProducts((current) => current.map((item) => item.id === product.id ? { ...item, enabled: event.target.checked } : item))} />Показывать</label>
            </div>
            <Button onClick={() => void saveProduct(product)}>Сохранить формат</Button>
          </article>
        ))}
      </div>
      <h2 className="display mt-10 text-4xl">Дополнения</h2>
      <div className="mt-4 grid gap-4">
        {addons.map((addon) => (
          <article key={addon.id} className="grid gap-3 rounded-3xl border border-white/10 p-4">
            <input className={controlClass} aria-label="Название дополнения" value={addon.name} onChange={(event) => setAddons((current) => current.map((item) => item.id === addon.id ? { ...item, name: event.target.value } : item))} />
            <input className={controlClass} aria-label="Цена дополнения" inputMode="numeric" value={addon.priceRub} onChange={(event) => setAddons((current) => current.map((item) => item.id === addon.id ? { ...item, priceRub: Number(event.target.value) } : item))} />
            <Button onClick={() => void apiSend(`/api/admin/addons/${addon.id}`, "PATCH", addon).then(load).catch((reason: unknown) => setError(errorText(reason)))}>Сохранить дополнение</Button>
          </article>
        ))}
      </div>
    </Container>
  );
}

function Settings() {
  const [settings, setSettings] = useState<SiteSettings>(defaultSettings);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  useEffect(() => {
    apiSend("/api/admin/settings")
      .then((data) => setSettings((data as { settings: SiteSettings }).settings))
      .catch((reason: unknown) => setError(errorText(reason)));
  }, []);
  const save = async () => {
    try {
      const data = await apiSend("/api/admin/settings", "PUT", settings);
      setSettings((data as { settings: SiteSettings }).settings);
      setNote("Сохранено.");
      setError("");
    } catch (reason) {
      setError(errorText(reason));
    }
  };
  return (
    <Container className="grid max-w-2xl gap-4 py-8">
      <h1 className="display text-5xl">Настройки</h1>
      <Field id="slogan" label="Слоган, если нужен свой">
        <input id="slogan" className={controlClass} value={settings.slogan ?? ""} onChange={(event) => setSettings({ ...settings, slogan: event.target.value })} />
      </Field>
      {(["telegram", "vk", "email", "phone"] as const).map((key) => (
        <Field key={key} id={key} label={key}>
          <input id={key} className={controlClass} value={settings[key] ?? ""} onChange={(event) => setSettings({ ...settings, [key]: event.target.value })} />
        </Field>
      ))}
      <Field id="time" label="Срок изготовления">
        <textarea id="time" className={`${controlClass} min-h-24`} value={settings.productionTime ?? ""} onChange={(event) => setSettings({ ...settings, productionTime: event.target.value })} />
      </Field>
      <Field id="terms" label="Как проходит заказ">
        <textarea id="terms" className={`${controlClass} min-h-24`} value={settings.orderTerms ?? ""} onChange={(event) => setSettings({ ...settings, orderTerms: event.target.value })} />
      </Field>
      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" checked={settings.payment.show} onChange={(event) => setSettings({ ...settings, payment: { ...settings.payment, show: event.target.checked } })} />
        Показывать реквизиты на сайте
      </label>
      <Field id="requisites" label="Реквизиты" hint="Пока поле пустое, блок оплаты на сайте скрыт. Банк мы не выдумываем.">
        <textarea id="requisites" className={`${controlClass} min-h-24`} value={settings.payment.requisites} onChange={(event) => setSettings({ ...settings, payment: { ...settings.payment, requisites: event.target.value } })} />
      </Field>
      <Field id="method" label="Способ">
        <input id="method" className={controlClass} value={settings.payment.method} onChange={(event) => setSettings({ ...settings, payment: { ...settings.payment, method: event.target.value } })} />
      </Field>
      <h2 className="text-2xl">Настоящие отзывы</h2>
      <p className="text-sm text-ice">Образцы на главной подписаны «Пример оформления» и сюда не входят. Отметьте «настоящий», чтобы отзыв появился отдельно.</p>
      {settings.reviews.map((review, index) => (
        <div key={`${review.name}-${index}`} className="grid gap-2 rounded-2xl border border-white/10 p-3">
          <input className={controlClass} aria-label="Имя" value={review.name} onChange={(event) => setSettings({ ...settings, reviews: settings.reviews.map((item, itemIndex) => itemIndex === index ? { ...item, name: event.target.value } : item) })} />
          <textarea className={`${controlClass} min-h-20`} aria-label="Текст" value={review.text} onChange={(event) => setSettings({ ...settings, reviews: settings.reviews.map((item, itemIndex) => itemIndex === index ? { ...item, text: event.target.value } : item) })} />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={review.real} onChange={(event) => setSettings({ ...settings, reviews: settings.reviews.map((item, itemIndex) => itemIndex === index ? { ...item, real: event.target.checked } : item) })} />Настоящий отзыв</label>
        </div>
      ))}
      <Button variant="ghost" onClick={() => setSettings({ ...settings, reviews: [...settings.reviews, { name: "", text: "", city: "", real: true }] })}>Добавить отзыв</Button>
      <Button onClick={() => void save()}>Сохранить настройки</Button>
      {note ? <p>{note}</p> : null}
      {error ? <p className="text-gold">{error}</p> : null}
    </Container>
  );
}

