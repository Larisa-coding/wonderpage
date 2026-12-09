import { lazy, Suspense } from "react";
import { Route, Routes, useParams } from "react-router-dom";
import { SiteLayout } from "./components/layout";
import { CatalogProvider } from "./lib/catalog";

const HomePage = lazy(() => import("./pages/home"));
const CatalogPage = lazy(() => import("./pages/catalog"));
const DirectionPage = lazy(() => import("./pages/direction"));
const DemosPage = lazy(() => import("./pages/demos"));
const PlayPage = lazy(() => import("./pages/play"));
const OrderPage = lazy(() => import("./pages/order"));
const GiftPage = lazy(() => import("./pages/gift"));
const AdminApp = lazy(() => import("./pages/admin"));
const HowPage = lazy(() => import("./pages/simple").then((mod) => ({ default: mod.HowPage })));
const PricingPage = lazy(() => import("./pages/simple").then((mod) => ({ default: mod.PricingPage })));
const ContactsPage = lazy(() => import("./pages/simple").then((mod) => ({ default: mod.ContactsPage })));
const LegalPage = lazy(() => import("./pages/simple").then((mod) => ({ default: mod.LegalPage })));
const NotFoundPage = lazy(() => import("./pages/simple").then((mod) => ({ default: mod.NotFoundPage })));

function DemoRoute() {
  const { slug = "" } = useParams();
  return <PlayPage slug={slug} />;
}

export default function App() {
  return (
    <CatalogProvider>
      <Suspense fallback={<p className="p-8 text-ice">Открываем…</p>}>
        <Routes>
          <Route element={<SiteLayout />}>
            <Route index element={<HomePage />} />
            <Route path="catalog" element={<CatalogPage />} />
            <Route path="kids" element={<DirectionPage kind="kids" />} />
            <Route path="loved" element={<DirectionPage kind="loved" />} />
            <Route path="friends" element={<DirectionPage kind="friends" />} />
            <Route path="corporate" element={<DirectionPage kind="corporate" />} />
            <Route path="demos" element={<DemosPage />} />
            <Route path="demo/:slug" element={<DemoRoute />} />
            <Route path="how" element={<HowPage />} />
            <Route path="pricing" element={<PricingPage />} />
            <Route path="order" element={<OrderPage />} />
            <Route path="contacts" element={<ContactsPage />} />
            <Route path="privacy" element={<LegalPage id="privacy" />} />
            <Route path="terms" element={<LegalPage id="terms" />} />
            <Route path="consent" element={<LegalPage id="consent" />} />
            <Route path="retention" element={<LegalPage id="retention" />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
          <Route path="p/:publicId" element={<GiftPage />} />
          <Route path="admin/*" element={<AdminApp />} />
        </Routes>
      </Suspense>
    </CatalogProvider>
  );
}
