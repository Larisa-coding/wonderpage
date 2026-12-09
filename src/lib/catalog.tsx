import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { defaultOrderTerms, defaultProductionTime, resolveAddons, resolveCatalog, studio, type Addon, type Product } from "../../shared/catalog";
import { publicConfigSchema } from "../../shared/public";

export type PaymentInfo = {
  method: string;
  requisites: string;
  comment: string;
  confirmationContact: string;
};
type Review = { name: string; text: string; city: string };

type CatalogState = {
  status: "loading" | "remote" | "fallback";
  products: Product[];
  addons: Addon[];
  contacts: { telegram: string; vk: string; email: string; phone: string };
  payment: PaymentInfo | null;
  reviews: Review[];
  productionTime: string;
  orderTerms: string;
  slogan: string;
};

const emptyContacts = { telegram: "", vk: "", email: "", phone: "" };

const CatalogContext = createContext<CatalogState | null>(null);

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<CatalogState>({
    status: "loading",
    products: [],
    addons: [],
    contacts: emptyContacts,
    payment: null,
    reviews: [],
    productionTime: defaultProductionTime,
    orderTerms: defaultOrderTerms,
    slogan: studio.slogan,
  });

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/config", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("config");
        const parsed = publicConfigSchema.safeParse(await response.json());
        if (!parsed.success) throw new Error("config");
        setState({
          status: "remote",
          products: parsed.data.products,
          addons: parsed.data.addons,
          contacts: parsed.data.contacts,
          payment: parsed.data.payment,
          reviews: parsed.data.reviews,
          productionTime: parsed.data.productionTime,
          orderTerms: parsed.data.orderTerms,
          slogan: parsed.data.studio.slogan,
        });
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setState({
          status: "fallback",
          products: resolveCatalog(null),
          addons: resolveAddons(null),
          contacts: emptyContacts,
          payment: null,
          reviews: [],
          productionTime: defaultProductionTime,
          orderTerms: defaultOrderTerms,
          slogan: studio.slogan,
        });
      });
    return () => controller.abort();
  }, []);

  const value = useMemo(() => state, [state]);
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog(): CatalogState {
  const value = useContext(CatalogContext);
  if (!value) throw new Error("catalog missing");
  return value;
}
