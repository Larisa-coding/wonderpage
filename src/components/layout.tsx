import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { studio } from "../../shared/catalog";
import { nav } from "../data/site";
import { useCatalog } from "../lib/catalog";
import { MusicToggle } from "./music-toggle";
import { Seo } from "./seo";
import { Snow } from "./snow";
import { Button, Container } from "./ui";

export function SiteLayout() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const catalog = useCatalog();
  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  return (
    <div className="relative min-h-screen">
      <Seo />
      <Snow />
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-gold focus:px-3 focus:py-2 focus:text-navy">
        К содержанию
      </a>
      <header className="no-print sticky top-0 z-40 border-b border-white/10 bg-navy/80 backdrop-blur">
        <Container className="flex items-center justify-between gap-3 py-3">
          <NavLink to="/" className="display text-2xl text-gold" aria-label="WonderPage, на главную">
            WonderPage
          </NavLink>
          <nav className="hidden items-center gap-4 lg:flex" aria-label="Разделы">
            {nav.map((item) => (
              <NavLink key={item.to} to={item.to} className={({ isActive }) => `text-sm ${isActive ? "text-gold" : "text-ice hover:text-snow"}`}>
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <MusicToggle />
            <Button to="/order" className="max-sm:!hidden">
              Заказать
            </Button>
            <button
              type="button"
              className="grid h-11 w-11 place-items-center rounded-full border border-white/15 lg:hidden"
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label={open ? "Закрыть меню" : "Открыть меню"}
              onClick={() => setOpen((value) => !value)}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </Container>
        {open ? (
          <nav id="mobile-nav" className="border-t border-white/10 lg:hidden" aria-label="Разделы">
            <Container className="grid gap-1 py-3">
              {nav.map((item) => (
                <NavLink key={item.to} to={item.to} className="rounded-xl px-3 py-3 text-ice hover:bg-white/5">
                  {item.label}
                </NavLink>
              ))}
              <NavLink to="/how" className="rounded-xl px-3 py-3 text-ice hover:bg-white/5">Как это работает</NavLink>
              <NavLink to="/contacts" className="rounded-xl px-3 py-3 text-ice hover:bg-white/5">Контакты</NavLink>
              <Button to="/order">Заказать</Button>
            </Container>
          </nav>
        ) : null}
        <div className="garland" aria-hidden="true">
          {Array.from({ length: 28 }, (_, index) => (
            <i key={index} style={{ animationDelay: `${(index % 5) * 0.18}s` }} />
          ))}
        </div>
      </header>
      <main id="content">
        <Outlet />
      </main>
      <footer className="no-print border-t border-white/10 py-12">
        <Container className="grid gap-8 md:grid-cols-3">
          <div>
            <p className="display text-3xl text-gold">WonderPage</p>
            <p className="mt-2 text-ice">{catalog.slogan || studio.slogan}</p>
            <p className="mt-2 text-sm text-ice/80">{studio.extra}</p>
            <p className="kicker mt-4">{studio.collection}</p>
          </div>
          <div className="grid gap-2 text-sm">
            {nav.map((item) => (
              <NavLink key={item.to} to={item.to} className="text-ice hover:text-snow">
                {item.label}
              </NavLink>
            ))}
            <NavLink to="/how" className="text-ice hover:text-snow">Как это работает</NavLink>
            <NavLink to="/contacts" className="text-ice hover:text-snow">Контакты</NavLink>
          </div>
          <div className="grid gap-2 text-sm">
            <Contacts />
            <NavLink to="/privacy" className="text-ice hover:text-snow">Конфиденциальность</NavLink>
            <NavLink to="/terms" className="text-ice hover:text-snow">Условия</NavLink>
            <NavLink to="/consent" className="text-ice hover:text-snow">Согласие</NavLink>
            <NavLink to="/retention" className="text-ice hover:text-snow">Хранение</NavLink>
            <p className="text-ice/70">Черновики документов не заменяют проверку юристом.</p>
          </div>
        </Container>
      </footer>
    </div>
  );
}

function Contacts() {
  const { contacts } = useCatalog();
  const items = [
    contacts.telegram ? { href: `https://t.me/${contacts.telegram.replace(/^@/, "")}`, label: "Telegram" } : null,
    contacts.vk ? { href: contacts.vk.startsWith("http") ? contacts.vk : `https://${contacts.vk}`, label: "ВКонтакте" } : null,
    contacts.email ? { href: `mailto:${contacts.email}`, label: contacts.email } : null,
    contacts.phone ? { href: `tel:${contacts.phone}`, label: contacts.phone } : null,
  ].filter((item): item is { href: string; label: string } => Boolean(item));
  if (!items.length) return <p className="text-ice/70">Контакты студия добавит перед запуском.</p>;
  return (
    <div className="grid gap-2">
      {items.map((item) => (
        <a key={item.href} href={item.href} className="text-gold" target={item.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer">
          {item.label}
        </a>
      ))}
    </div>
  );
}
