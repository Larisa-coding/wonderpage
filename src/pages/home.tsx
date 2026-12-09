import { useState } from "react";
import { Link } from "react-router-dom";
import { studio, type Direction, type Product } from "../../shared/catalog";
import type { QuizQuestion } from "../../shared/gift";
import { formatQuote } from "../../shared/text";
import { HeroArt } from "../components/hero-art";
import { ProductCard, PriceSkeleton } from "../components/product-card";
import { Badge, Button, Container } from "../components/ui";
import { benefits, faq, sampleReviews, steps } from "../data/site";
import { ChoiceQuiz } from "../engines/games";
import { useCatalog } from "../lib/catalog";

const wonders: { to: string; title: string; text: string; direction: Direction }[] = [
  { to: "/kids", title: "Детям", text: "Письмо Деда Мороза, квест и календарь заданий.", direction: "kids" },
  { to: "/loved", title: "Близким", text: "История, фото и финал, который открывается по ссылке.", direction: "personal" },
  { to: "/friends", title: "Семье и друзьям", text: "Тот же подарок для мамы, друга или всей семьи.", direction: "personal" },
  { to: "/corporate", title: "Компаниям", text: "Квиз, итоги года, Санта и марафон.", direction: "corporate" },
];

function floorLabel(products: Product[], direction: Direction): string | null {
  const list = products.filter((item) => item.direction === direction);
  if (!list.length) return null;
  const min = Math.min(...list.map((item) => item.priceRub));
  const several = list.length > 1 || list.some((item) => item.priceFrom);
  return formatQuote(min, several);
}

const porchQuiz: QuizQuestion[] = [
  {
    id: "porch-1",
    prompt: "Что в России почти всегда пахнет новым годом?",
    choices: [
      { id: "mandarin", label: "Мандарин" },
      { id: "cinnamon", label: "Корица" },
      { id: "vanilla", label: "Ваниль" },
    ],
    answerId: "mandarin",
    explanation: "Мандарин. Хвоя тоже, но в этом квизе побеждает мандарин.",
  },
  {
    id: "porch-2",
    prompt: "Кто приносит подарки в новогоднюю ночь?",
    choices: [
      { id: "frost", label: "Дед Мороз" },
      { id: "cat", label: "Йоульский кот" },
      { id: "post", label: "Почтальон" },
    ],
    answerId: "frost",
    explanation: "Дед Мороз. Снегурочка обычно рядом, но мешок его.",
  },
  {
    id: "porch-3",
    prompt: "Сколько дверец в примере адвента на этом сайте?",
    choices: [
      { id: "seven", label: "7" },
      { id: "twelve", label: "12" },
      { id: "thirty", label: "31" },
    ],
    answerId: "twelve",
    explanation: "Двенадцать. Каждую можно открыть сразу.",
  },
  {
    id: "porch-4",
    prompt: "Что вешают на самую макушку ёлки?",
    choices: [
      { id: "star", label: "Звезду" },
      { id: "clock", label: "Будильник" },
      { id: "key", label: "Ключ от почты" },
    ],
    answerId: "star",
    explanation: "Звезду. Иногда и шпиль, но звезда привычнее.",
  },
];

const playNow = [
  { to: "/demo/letter", title: "Три игры", text: "Пары, снежинки и загадки." },
  { to: "/demo/quest", title: "Квест", text: "Слово, предмет и финал." },
  { to: "/demo/advent", title: "Адвент", text: "12 дверец." },
  { to: "/demo/quiz", title: "Квиз зала", text: "Вопросы с таймером." },
];

const demoCards = [
  { to: "/demo/letter", title: "Письмо Деда Мороза", text: "Пары, снежинки, загадки и сертификат." },
  { to: "/demo/romantic", title: "Приключение для любимого человека", text: "Квиз, история и финал. Страница открыта сразу." },
  { to: "/demo/advent", title: "Адвент", text: "Двенадцать дверец: текст, загадка, задание." },
  { to: "/demo/quest", title: "Новогодний квест", text: "Сюжет, тайное слово и поиск предмета." },
  { to: "/demo/quiz", title: "Корпоративный квиз", text: "Раунды на одном экране или соло." },
];

export default function HomePage() {
  const catalog = useCatalog();
  const featured = catalog.products.filter((item) => item.popular).slice(0, 3);
  return (
    <>
      <section className="relative">
        <Container className="grid items-center gap-8 py-8 md:grid-cols-2 md:py-6">
          <div>
            <p className="kicker">{studio.collection}</p>
            <h1 className="hero-title display mt-4 text-5xl leading-none text-snow sm:text-6xl md:text-7xl">{studio.heroTitle}</h1>
            <p className="mt-5 max-w-xl text-lg text-ice">{studio.heroSub}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button to="/catalog">Выбрать подарок</Button>
              <Button to="/demos" variant="ghost">Посмотреть примеры</Button>
            </div>
          </div>
          <HeroArt />
        </Container>
      </section>
      <section className="py-8">
        <Container className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="glass rounded-3xl p-6">
            <p className="kicker">Прямо на главной</p>
            <h2 className="display mt-2 text-4xl sm:text-5xl">Новогодний квиз</h2>
            <p className="mt-2 text-ice">Четыре вопроса. Музыка включается кнопкой «Музыка» в шапке: браузер сам играет Jingle Bells, это не чужая запись.</p>
            <div className="mt-5">
              <ChoiceQuiz questions={porchQuiz} />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            {playNow.map((item) => (
              <Link key={item.to} to={item.to} className="glass rounded-3xl p-5 hover:border-gold/50">
                <h3 className="display text-3xl">{item.title}</h3>
                <p className="mt-1 text-sm text-ice">{item.text}</p>
                <span className="mt-3 inline-block text-sm text-gold">Играть</span>
              </Link>
            ))}
          </div>
        </Container>
      </section>
      <section className="py-8">
        <Container>
          <h2 className="display text-4xl sm:text-5xl">Выбери своё чудо</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {wonders.map((item) => (
              <Link key={item.to} to={item.to} className="glass rounded-3xl p-5 hover:border-gold/50">
                <h3 className="display text-3xl">{item.title}</h3>
                <p className="mt-2 text-sm text-ice">{item.text}</p>
                {catalog.status === "loading" ? null : <p className="mt-4 text-gold">{floorLabel(catalog.products, item.direction) ?? "Цена в каталоге"}</p>}
                <span className="mt-3 inline-block text-sm text-snow">Посмотреть</span>
              </Link>
            ))}
          </div>
        </Container>
      </section>
      <section className="py-8">
        <Container>
          <h2 className="display text-4xl sm:text-5xl">Как это работает</h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-4">
            {steps.map((step, index) => (
              <li key={step.title} className="glass rounded-3xl p-5">
                <p className="text-gold">0{index + 1}</p>
                <h3 className="mt-2 text-lg font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm text-ice">{step.text}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>
      <section className="py-8">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="display text-4xl sm:text-5xl">Примеры</h2>
            <Button to="/demos" variant="quiet">Все примеры</Button>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {demoCards.map((demo) => (
              <article key={demo.to} className="glass rounded-3xl p-5">
                <h3 className="display text-3xl">{demo.title}</h3>
                <p className="mt-2 text-ice">{demo.text}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button to={demo.to} variant="ghost">Открыть демо</Button>
                  <Button to={`/order?demo=${demo.to}`} variant="quiet">Заказать похожий</Button>
                </div>
              </article>
            ))}
          </div>
        </Container>
      </section>
      <section className="py-8">
        <Container className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {benefits.map((item) => (
            <article key={item.title} className="rounded-3xl border border-white/10 p-5">
              <h3 className="text-lg font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm text-ice">{item.text}</p>
            </article>
          ))}
        </Container>
      </section>
      <section className="py-12">
        <Container>
          <blockquote className="display text-3xl leading-snug text-snow sm:text-5xl">{studio.emotional}</blockquote>
        </Container>
      </section>
      <section className="py-8">
        <Container>
          <h2 className="display text-4xl sm:text-5xl">Форматы</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {catalog.status === "loading" ? (
              <>
                <PriceSkeleton />
                <PriceSkeleton />
                <PriceSkeleton />
              </>
            ) : (
              featured.map((product) => <ProductCard key={product.id} product={product} />)
            )}
          </div>
          <div className="mt-6">
            <Button to="/pricing" variant="ghost">Все цены</Button>
          </div>
        </Container>
      </section>
      <section className="py-8">
        <Container>
          <h2 className="display text-4xl">Пример оформления отзыва</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {sampleReviews.map((review) => (
              <article key={review.name} className="rounded-3xl border border-dashed border-gold/40 p-5">
                <Badge>Пример оформления</Badge>
                <p className="mt-3 text-ice">{review.text}</p>
                <p className="mt-3 text-sm text-snow/70">{review.name}</p>
              </article>
            ))}
          </div>
          {catalog.reviews.length ? (
            <div className="mt-8 grid gap-4 md:grid-cols-2">
              {catalog.reviews.map((review) => (
                <article key={`${review.name}-${review.text}`} className="glass rounded-3xl p-5">
                  <p>{review.text}</p>
                  <p className="mt-3 text-sm text-gold">
                    {review.name}
                    {review.city ? `, ${review.city}` : ""}
                  </p>
                </article>
              ))}
            </div>
          ) : null}
        </Container>
      </section>
      <Faq />
    </>
  );
}

function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section className="py-12">
      <Container className="max-w-3xl">
        <h2 className="display text-4xl sm:text-5xl">Вопросы</h2>
        <div className="mt-6 grid gap-3">
          {faq.map((item, index) => {
            const isOpen = open === index;
            return (
              <div key={item.q} className="glass rounded-2xl">
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left"
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : index)}
                >
                  <span>{item.q}</span>
                  <span aria-hidden="true">{isOpen ? "–" : "+"}</span>
                </button>
                {isOpen ? <p className="px-4 pb-4 text-ice">{item.a}</p> : null}
              </div>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
