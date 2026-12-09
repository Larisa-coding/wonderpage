import { Link } from "react-router-dom";
import { formatQuote } from "../../shared/text";
import { Button, Container } from "../components/ui";
import { faq, legalBanner, legalPages, steps } from "../data/site";
import { useCatalog } from "../lib/catalog";

export function HowPage() {
  return (
    <Container className="py-12">
      <p className="kicker">Как это работает</p>
      <h1 className="display mt-3 text-5xl sm:text-6xl">Четыре шага до ссылки</h1>
      <ol className="mt-8 grid gap-4">
        {steps.map((step, index) => (
          <li key={step.title} className="glass rounded-3xl p-5">
            <p className="text-gold">Шаг {index + 1}</p>
            <h2 className="mt-1 text-2xl">{step.title}</h2>
            <p className="mt-2 text-ice">{step.text}</p>
          </li>
        ))}
      </ol>
      <p className="mt-6 max-w-2xl text-ice">Мы не запускаем оплату сами и не обещаем, что страница появится в ту же минуту. Срок называем после заявки.</p>
      <div className="mt-6">
        <Button to="/order">Оставить заявку</Button>
      </div>
    </Container>
  );
}

export function PricingPage() {
  const catalog = useCatalog();
  return (
    <Container className="py-12">
      <p className="kicker">Цены</p>
      <h1 className="display mt-3 text-5xl sm:text-6xl">Одна цена у формата</h1>
      <p className="mt-4 max-w-2xl text-ice">{catalog.productionTime}</p>
      <div className="mt-8 grid gap-3">
        {catalog.status === "loading"
          ? <p className="text-ice">Считаем цены…</p>
          : catalog.products.map((product) => (
            <article key={product.id} className="glass flex flex-col gap-3 rounded-3xl p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl">{product.name}</h2>
                <p className="text-sm text-ice">{product.description}</p>
              </div>
              <div className="flex items-center gap-3">
                <p className="text-gold">{formatQuote(product.priceRub, product.priceFrom)}</p>
                <Button to={`/order?product=${product.id}`}>Заказать</Button>
              </div>
            </article>
          ))}
      </div>
      <h2 className="display mt-12 text-4xl">Дополнения</h2>
      <ul className="mt-4 grid gap-3">
        {catalog.addons.map((addon) => (
          <li key={addon.id} className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 py-3">
            <span>{addon.name}<span className="mt-1 block text-sm text-ice">{addon.description}</span></span>
            <span className="text-gold">{formatQuote(addon.priceRub)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-8 max-w-2xl text-ice">{catalog.orderTerms}</p>
      {catalog.payment ? (
        <div className="glass mt-6 rounded-3xl p-5">
          <h2 className="text-xl">Как оплатить</h2>
          <p className="mt-2">{catalog.payment.method}</p>
          <p className="mt-2 whitespace-pre-wrap">{catalog.payment.requisites}</p>
          {catalog.payment.comment ? <p className="mt-2 text-ice">{catalog.payment.comment}</p> : null}
        </div>
      ) : (
        <p className="mt-6 text-ice">Реквизиты для оплаты студия пришлёт лично после подтверждения заказа.</p>
      )}
    </Container>
  );
}

export function ContactsPage() {
  const { contacts } = useCatalog();
  const links = [
    contacts.telegram ? ["Telegram", `https://t.me/${contacts.telegram.replace(/^@/, "")}`] : null,
    contacts.vk ? ["ВКонтакте", contacts.vk.startsWith("http") ? contacts.vk : `https://${contacts.vk}`] : null,
    contacts.email ? ["Почта", `mailto:${contacts.email}`] : null,
    contacts.phone ? ["Телефон", `tel:${contacts.phone}`] : null,
  ].filter((item): item is [string, string] => Boolean(item));
  return (
    <Container className="py-12">
      <p className="kicker">Контакты</p>
      <h1 className="display mt-3 text-5xl">Написать студии</h1>
      <p className="mt-4 max-w-2xl text-ice">Заявку лучше оставить формой: так она попадает в список заказов. Если сервер молчит, форма предложит Telegram и не притворится, что заказ сохранён.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        {links.map(([label, href]) => (
          <Button key={href} href={href} variant="ghost">{label}</Button>
        ))}
      </div>
      {!links.length ? <p className="mt-6 text-ice">Кнопки контактов появятся, когда владелец укажет Telegram, почту, телефон или ВКонтакте.</p> : null}
      <div className="mt-8">
        <Button to="/order">Оставить заявку</Button>
      </div>
    </Container>
  );
}

export function LegalPage({ id }: { id: keyof typeof legalPages }) {
  const page = legalPages[id];
  return (
    <Container className="py-12">
      <p className="rounded-2xl border border-gold/40 bg-gold/10 p-4 text-sm text-gold">{legalBanner}</p>
      <h1 className="display mt-6 text-5xl">{page.title}</h1>
      <div className="mt-6 grid max-w-3xl gap-4 text-ice">
        {page.blocks.map((block) => (
          <p key={block}>{block}</p>
        ))}
      </div>
    </Container>
  );
}

export function NotFoundPage() {
  return (
    <Container className="py-20">
      <h1 className="display text-5xl">Такой страницы нет</h1>
      <p className="mt-4 text-ice">Проверьте адрес или вернитесь к каталогу.</p>
      <div className="mt-6">
        <Button to="/catalog">В каталог</Button>
      </div>
      <p className="mt-8 text-sm text-ice/70">Если вы искали ответ, вот короткая шпаргалка: {faq[0]?.q}</p>
      <Link to="/how" className="text-gold">Как это работает</Link>
    </Container>
  );
}
