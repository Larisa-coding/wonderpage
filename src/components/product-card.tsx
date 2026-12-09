import { formatQuote } from "../../shared/text";
import type { Product } from "../../shared/catalog";
import { Badge, Button } from "./ui";

const demos: Record<string, string> = {
  "pismo-ded-moroz": "/demo/letter",
  "personalnyj-kvest": "/demo/quest",
  "bolshoe-priklyuchenie": "/demo/advent",
  "video-stranica": "/demo/letter",
  "novogodnee-priklyuchenie": "/demo/romantic",
  "volshebnaya-otkrytka": "/demo/romantic",
  "nastoyashchee-chudo": "/demo/quest",
  "kviz-20": "/demo/quiz",
  "kviz-50": "/demo/quiz",
  "kviz-kompanii": "/demo/quiz",
  "itogi-goda": "/demo/year-review",
  "korporativnyj-kvest": "/demo/quest",
};

export function ProductCard({ product }: { product: Product }) {
  return (
    <article className="glass flex h-full flex-col rounded-3xl p-5">
      <div className="flex flex-wrap items-center gap-2">
        {product.popular ? <Badge>Популярный</Badge> : null}
        <p className="text-lg font-semibold text-gold">{formatQuote(product.priceRub, product.priceFrom)}</p>
      </div>
      <h3 className="display mt-3 text-3xl">{product.name}</h3>
      <p className="mt-2 flex-1 text-sm text-ice">{product.description}</p>
      <ul className="mt-4 grid gap-1 text-sm text-snow/90">
        {product.composition.slice(0, 4).map((item) => (
          <li key={item}>· {item}</li>
        ))}
      </ul>
      <div className="mt-5 flex flex-wrap gap-2">
        <Button to={demos[product.id] ?? "/demos"} variant="ghost">
          Посмотреть
        </Button>
        <Button to={`/order?product=${product.id}`}>Заказать</Button>
      </div>
    </article>
  );
}

export function PriceSkeleton() {
  return <div className="glass h-64 animate-pulse rounded-3xl" aria-hidden="true" />;
}
