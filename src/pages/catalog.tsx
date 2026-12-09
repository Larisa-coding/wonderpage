import { directionMeta } from "../../shared/catalog";
import { ProductCard, PriceSkeleton } from "../components/product-card";
import { Container } from "../components/ui";
import { useCatalog } from "../lib/catalog";

export default function CatalogPage() {
  const catalog = useCatalog();
  const groups = ["personal", "kids", "corporate"] as const;
  return (
    <Container className="py-12">
      <p className="kicker">Каталог</p>
      <h1 className="display mt-3 text-5xl sm:text-6xl">Форматы и цены</h1>
      <p className="mt-4 max-w-2xl text-ice">У каждого формата одна цена. Дополнения меняют сумму сразу в заявке. Если сервер цен недоступен, показываем базовый прайс и не даём отправить заявку как сохранённую.</p>
      {groups.map((direction) => (
        <section key={direction} className="mt-10">
          <h2 className="display text-4xl">{directionMeta[direction].label}</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {catalog.status === "loading" ? (
              <>
                <PriceSkeleton />
                <PriceSkeleton />
              </>
            ) : catalog.products.filter((item) => item.direction === direction).length ? (
              catalog.products.filter((item) => item.direction === direction).map((product) => <ProductCard key={product.id} product={product} />)
            ) : (
              <p className="text-ice">Сейчас в этом разделе нет открытых форматов.</p>
            )}
          </div>
        </section>
      ))}
    </Container>
  );
}
