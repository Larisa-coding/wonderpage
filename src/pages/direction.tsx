import { Link } from "react-router-dom";
import { ProductCard, PriceSkeleton } from "../components/product-card";
import { Button, Container } from "../components/ui";
import { directions } from "../data/site";
import { useCatalog } from "../lib/catalog";

const map = {
  kids: { key: "kids" as const, direction: "kids" as const },
  loved: { key: "loved" as const, direction: "personal" as const },
  friends: { key: "friends" as const, direction: "personal" as const },
  corporate: { key: "corporate" as const, direction: "corporate" as const },
};

export default function DirectionPage({ kind }: { kind: keyof typeof map }) {
  const page = directions[map[kind].key];
  const catalog = useCatalog();
  const products = catalog.products.filter((item) => item.direction === map[kind].direction);
  return (
    <div className={page.theme}>
      <Container className="py-12">
        <p className="kicker">{page.eyebrow}</p>
        <h1 className="display mt-3 max-w-3xl text-5xl leading-none sm:text-6xl">{page.title}</h1>
        <p className="mt-4 max-w-2xl text-lg text-ice">{page.lead}</p>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {page.scenarios.map((item) => (
            <article key={item.title} className="glass rounded-3xl p-5">
              <h2 className="display text-3xl">{item.title}</h2>
              <p className="mt-2 text-ice">{item.text}</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Button to={item.to} variant="ghost">Открыть пример</Button>
                <Link to="/order" className="self-center text-sm text-gold">Заказать</Link>
              </div>
            </article>
          ))}
        </div>
        <h2 className="display mt-12 text-4xl">Форматы</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {catalog.status === "loading" ? <PriceSkeleton /> : products.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      </Container>
    </div>
  );
}
