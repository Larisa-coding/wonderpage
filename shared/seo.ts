import { escapeHtml } from "./text";

export type SeoEntry = {
  title: string;
  description: string;
  robots?: string;
};

const INDEX = "index,follow";
const HIDDEN = "noindex,nofollow";

const pages: Record<string, SeoEntry> = {
  "/": {
    title: "Подарки, которые открываются по ссылке — WonderPage",
    description:
      "Персональные цифровые подарки к Новому году. Страница открывается по одной ссылке из любого города: письмо Деда Мороза, квест, адвент и поздравление для своих.",
  },
  "/catalog": {
    title: "Каталог цифровых подарков — WonderPage",
    description: "Открытка, новогоднее приключение, детские форматы и корпоративный квиз. У каждого формата одна цена.",
  },
  "/kids": {
    title: "Письмо Деда Мороза и детские квесты — WonderPage",
    description: "Письмо от Деда Мороза, персональный квест и новогоднее приключение для ребёнка. Открывается по ссылке, без приложения.",
  },
  "/loved": {
    title: "Подарки для любимых — WonderPage",
    description: "Интерактивный подарок для любимого человека: история, фото, квиз и финальный сюрприз по одной ссылке.",
  },
  "/friends": {
    title: "Подарки для семьи и друзей — WonderPage",
    description: "Новогоднее поздравление для семьи и друзей, которое можно открыть в другом городе с телефона.",
  },
  "/corporate": {
    title: "Новогодний корпоратив онлайн — WonderPage",
    description: "Корпоративный квиз, итоги года, тайный Санта и марафон. Ведущий на одном экране или соло, без притворной синхронизации.",
  },
  "/demos": {
    title: "Примеры подарков — WonderPage",
    description: "Живые примеры: письмо Деда Мороза, приключение, адвент, квест и корпоративный квиз. Имена вымышлены.",
  },
  "/demo/letter": {
    title: "Пример: письмо Деда Мороза — WonderPage",
    description: "Пример письма: конверт, добрые дела, три игры и сертификат помощника. Имена вымышлены.",
  },
  "/demo/romantic": {
    title: "Пример: приключение для любимого человека — WonderPage",
    description: "Пример подарка: шкатулка, история, квиз «насколько ты меня знаешь» и финальный сюрприз.",
  },
  "/demo/family": {
    title: "Пример: семейное поздравление — WonderPage",
    description: "Тот же сценарий подарка, собранный для семьи. Имена вымышлены.",
  },
  "/demo/friends": {
    title: "Пример: подарок другу — WonderPage",
    description: "Тот же сценарий подарка, собранный для друга. Имена вымышлены.",
  },
  "/demo/advent": {
    title: "Пример: адвент из 12 подарков — WonderPage",
    description: "Пример адвента: текст, загадка, задание и сюрприз. По умолчанию можно открыть любую дверцу.",
  },
  "/demo/quest": {
    title: "Пример: новогодний квест — WonderPage",
    description: "Пример онлайн-квеста: сюжет, загадки, тайное слово и поиск предмета.",
  },
  "/demo/quiz": {
    title: "Пример: корпоративный квиз — WonderPage",
    description: "Пример квиза для компании: раунды, таймер, счёт и режим ведущего. Компания вымышленная.",
  },
  "/demo/year-review": {
    title: "Пример: итоги года — WonderPage",
    description: "Пример страницы итогов года: цифры, события, номинации и слово руководителя. Факты вымышлены.",
  },
  "/demo/secret-santa": {
    title: "Пример: тайный Санта — WonderPage",
    description: "Жеребьёвка на одном устройстве. Каждый участник видит только своего получателя.",
  },
  "/demo/marathon": {
    title: "Пример: марафон заданий — WonderPage",
    description: "Пример марафона. Прогресс остаётся в этом браузере, общей таблицы между людьми нет.",
  },
  "/how": {
    title: "Как это работает — WonderPage",
    description: "Четыре шага: выбрать формат, рассказать о человеке, дождаться историю и отправить одну ссылку.",
  },
  "/pricing": {
    title: "Цены — WonderPage",
    description: "Открытка 990 ₽, приключения, детские письма и корпоративные форматы. Оплата только после договорённости, без списания на сайте.",
  },
  "/order": {
    title: "Заказать подарок — WonderPage",
    description: "Заявка на персональный подарок. Если сервер недоступен, заказ не считается сохранённым.",
  },
  "/contacts": {
    title: "Контакты — WonderPage",
    description: "Как написать студии WonderPage. Кнопки контактов появляются, когда владелец их указал.",
  },
  "/privacy": {
    title: "Конфиденциальность — WonderPage",
    description: "Черновик политики конфиденциальности. Нужна проверка юристом перед публикацией.",
  },
  "/terms": {
    title: "Условия заказа — WonderPage",
    description: "Черновик условий заказа. Это не заявление о юридическом соответствии.",
  },
  "/consent": {
    title: "Согласие на данные — WonderPage",
    description: "Черновик согласия на обработку данных заявки. Нужна проверка юристом.",
  },
  "/retention": {
    title: "Хранение страниц — WonderPage",
    description: "Срок страницы: 30, 90, 180 или 365 дней. Продление отдельно. Удаления без предупреждения нет.",
  },
};

export const SITEMAP_PATHS = Object.keys(pages);

export function normalizePath(pathname: string): string {
  if (!pathname) return "/";
  const path = pathname.split("?")[0]?.split("#")[0] || "/";
  if (path.length > 1 && path.endsWith("/")) return path.slice(0, -1);
  return path || "/";
}

export function resolveSeo(pathname: string): SeoEntry {
  const path = normalizePath(pathname);
  if (path.startsWith("/admin")) {
    return { title: "Админка — WonderPage", description: "Закрытый раздел студии.", robots: HIDDEN };
  }
  if (path.startsWith("/p/")) {
    return {
      title: "Персональный подарок — WonderPage",
      description: "Страница по персональной ссылке.",
      robots: HIDDEN,
    };
  }
  const known = pages[path];
  if (known) return { ...known, robots: known.robots ?? INDEX };
  return { title: "Страница не найдена — WonderPage", description: "Такой страницы нет.", robots: HIDDEN };
}

function replaceTag(html: string, pattern: RegExp, tag: string): string {
  if (pattern.test(html)) return html.replace(pattern, tag);
  return html.replace("</head>", `${tag}\n</head>`);
}

export function applySeo(html: string, pathname: string, siteUrl: string): string {
  const seo = resolveSeo(pathname);
  const origin = siteUrl.replace(/\/$/, "");
  const path = normalizePath(pathname);
  const canonical = `${origin}${path === "/" ? "/" : path}`;
  const image = `${origin}/og.svg`;
  let next = html;
  next = replaceTag(next, /<title>[^<]*<\/title>/, `<title>${escapeHtml(seo.title)}</title>`);
  next = replaceTag(next, /<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${escapeHtml(seo.description)}" />`);
  next = replaceTag(next, /<meta name="robots" content="[^"]*"\s*\/?>/, `<meta name="robots" content="${seo.robots ?? INDEX}" />`);
  next = replaceTag(next, /<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${escapeHtml(canonical)}" />`);
  next = replaceTag(next, /<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${escapeHtml(seo.title)}" />`);
  next = replaceTag(
    next,
    /<meta property="og:description" content="[^"]*"\s*\/?>/,
    `<meta property="og:description" content="${escapeHtml(seo.description)}" />`,
  );
  next = replaceTag(next, /<meta property="og:url" content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${escapeHtml(canonical)}" />`);
  next = replaceTag(next, /<meta property="og:image" content="[^"]*"\s*\/?>/, `<meta property="og:image" content="${escapeHtml(image)}" />`);
  return next;
}

export function sitemapXml(siteUrl: string): string {
  const origin = siteUrl.replace(/\/$/, "");
  const body = SITEMAP_PATHS.map((path) => `  <url><loc>${escapeHtml(`${origin}${path === "/" ? "/" : path}`)}</loc></url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

export function robotsTxt(siteUrl: string): string {
  const origin = siteUrl.replace(/\/$/, "");
  return `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nDisallow: /p/\nSitemap: ${origin}/sitemap.xml\n`;
}
