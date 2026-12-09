import { Button, Container } from "../components/ui";

const demos = [
  { to: "/demo/letter", title: "Письмо Деда Мороза", text: "Для вымышленной Миры, 7 лет." },
  { to: "/demo/romantic", title: "Приключение для любимого человека", text: "Квиз и история для вымышленной Алины." },
  { to: "/demo/family", title: "Семейное поздравление", text: "Семейный квиз, крупный текст." },
  { to: "/demo/friends", title: "Подарок другу", text: "Квиз для Марка, страница открыта сразу." },
  { to: "/demo/advent", title: "Адвент из 12 подарков", text: "Любую дверцу можно открыть сразу." },
  { to: "/demo/quest", title: "Новогодний квест", text: "Загадка, слово и поиск ключа." },
  { to: "/demo/quiz", title: "Корпоративный квиз", text: "Вымышленная мастерская «Северная Лампа»." },
  { to: "/demo/year-review", title: "Итоги года", text: "Цифры, которые мы придумали для примера." },
  { to: "/demo/secret-santa", title: "Тайный Санта", text: "Жеребьёвка на этом устройстве." },
  { to: "/demo/marathon", title: "Марафон", text: "Прогресс остаётся в браузере." },
];

export default function DemosPage() {
  return (
    <Container className="py-12">
      <p className="kicker">Примеры</p>
      <h1 className="display mt-3 text-5xl sm:text-6xl">Можно нажать и пройти</h1>
      <p className="mt-4 max-w-2xl text-ice">Имена вымышлены. Это рабочие страницы, не картинки. Внизу каждого примера есть тихая кнопка «Хочу такой подарок».</p>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {demos.map((demo) => (
          <article key={demo.to} className="glass rounded-3xl p-5">
            <h2 className="display text-3xl">{demo.title}</h2>
            <p className="mt-2 text-ice">{demo.text}</p>
            <div className="mt-4">
              <Button to={demo.to}>Открыть</Button>
            </div>
          </article>
        ))}
      </div>
    </Container>
  );
}
