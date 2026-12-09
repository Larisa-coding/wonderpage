export type Direction = "personal" | "kids" | "corporate";
export type QuestionnaireKind = "close" | "kids" | "company";

export type Product = {
  id: string;
  direction: Direction;
  questionnaire: QuestionnaireKind;
  name: string;
  description: string;
  priceRub: number;
  priceFrom: boolean;
  composition: string[];
  popular: boolean;
  enabled: boolean;
  sortOrder: number;
};

export type Addon = {
  id: string;
  name: string;
  description: string;
  priceRub: number;
  enabled: boolean;
  sortOrder: number;
};

export const studio = {
  name: "WonderPage",
  slogan: "Подарки, которые открываются по ссылке",
  extra: "Создаём маленькие чудеса для больших эмоций",
  collection: "Почта новогодних чудес",
  heroTitle: "В этом году подари не вещь. Подари эмоцию.",
  heroSub:
    "Создаём персональные интерактивные подарки, волшебные поздравления и новогодние приключения, которые можно открыть по одной ссылке — из любого города мира.",
  emotional:
    "Иногда самые ценные подарки нельзя положить в коробку. Это воспоминания, слова, внимание и моменты, которые хочется сохранить.",
} as const;

export const defaultProductionTime =
  "Открытка и письмо — обычно 2–4 дня. Приключение и квест — 5–10 дней. Корпоратив — от 7 дней. Точный срок называем после заявки.";

export const defaultOrderTerms =
  "Заявка ничего не списывает. Сначала мы уточняем детали и стоимость, затем присылаем способ оплаты. Страницу собираем после договорённости. Файлы не публикуются отдельно от подарка.";

export const seedProducts: Product[] = [
  {
    id: "volshebnaya-otkrytka",
    direction: "personal",
    questionnaire: "close",
    name: "Волшебная открытка",
    description: "Имя, готовое оформление, анимация, текст поздравления, одно фото и персональная ссылка.",
    priceRub: 990,
    priceFrom: false,
    composition: ["Имя получателя", "Готовое оформление", "Анимация открытия", "Текст поздравления", "1 фото", "Персональная ссылка"],
    popular: false,
    enabled: true,
    sortOrder: 10,
  },
  {
    id: "novogodnee-priklyuchenie",
    direction: "personal",
    questionnaire: "close",
    name: "Новогоднее приключение",
    description: "Всё из открытки, до 10 фото, история, квест или квиз, секретные подарки, голос и финальный сюрприз.",
    priceRub: 1990,
    priceFrom: false,
    composition: ["До 10 фото", "История", "Квест или квиз", "Секретные подарки", "Голосовое поздравление", "Финальный сюрприз"],
    popular: true,
    enabled: true,
    sortOrder: 20,
  },
  {
    id: "nastoyashchee-chudo",
    direction: "personal",
    questionnaire: "close",
    name: "Настоящее чудо",
    description: "Своя история, до 20 фото, видео, голос, несколько игр, свой финал, QR и приоритет по сроку.",
    priceRub: 3490,
    priceFrom: false,
    composition: ["Уникальный сюжет", "До 20 фото", "Видео", "Голос", "Несколько игр", "Свой финал", "QR-код", "Приоритетная сборка"],
    popular: false,
    enabled: true,
    sortOrder: 30,
  },
  {
    id: "pismo-ded-moroz",
    direction: "kids",
    questionnaire: "kids",
    name: "Письмо от Деда Мороза",
    description: "Письмо из резиденции, добрые дела, три игры, сертификат помощника и секретная записка.",
    priceRub: 990,
    priceFrom: false,
    composition: ["Имя и возраст", "Личное письмо", "Книга добрых дел", "Три игры", "Сертификат помощника", "Секретная записка"],
    popular: true,
    enabled: true,
    sortOrder: 40,
  },
  {
    id: "personalnyj-kvest",
    direction: "kids",
    questionnaire: "kids",
    name: "Персональный квест",
    description: "История, задания, загадки и финал с наградой — на телефоне, без приложения.",
    priceRub: 1490,
    priceFrom: false,
    composition: ["Сюжет", "Задания и загадки", "Подсказки", "Финал", "Персональная ссылка"],
    popular: false,
    enabled: true,
    sortOrder: 50,
  },
  {
    id: "video-stranica",
    direction: "kids",
    questionnaire: "kids",
    name: "Видео и персональная страница",
    description: "Видеопоздравление и страница, которую открывают по одной ссылке.",
    priceRub: 1990,
    priceFrom: false,
    composition: ["Видео", "Текст", "Страница по ссылке", "1–10 фото"],
    popular: false,
    enabled: true,
    sortOrder: 60,
  },
  {
    id: "bolshoe-priklyuchenie",
    direction: "kids",
    questionnaire: "kids",
    name: "Большое новогоднее приключение",
    description: "Письмо, квест, календарь заданий и финальный сундук в одной истории.",
    priceRub: 2990,
    priceFrom: false,
    composition: ["Письмо", "Квест", "Календарь заданий", "Финальный сундук", "Сертификат"],
    popular: false,
    enabled: true,
    sortOrder: 70,
  },
  {
    id: "kviz-20",
    direction: "corporate",
    questionnaire: "company",
    name: "Квиз до 20 человек",
    description: "Раунды на одном экране для созвона или соло-прохождение. Общей синхронизации телефонов нет.",
    priceRub: 3990,
    priceFrom: false,
    composition: ["До 20 участников", "Раунды вопросов", "Режим ведущего", "Соло-режим", "Итоговая таблица"],
    popular: true,
    enabled: true,
    sortOrder: 80,
  },
  {
    id: "kviz-50",
    direction: "corporate",
    questionnaire: "company",
    name: "Квиз до 50 человек",
    description: "Тот же квиз для большей компании: ведущий показывает экран, остальные отвечают вслух.",
    priceRub: 6990,
    priceFrom: false,
    composition: ["До 50 участников", "Раунды", "Режим ведущего", "Таблица счёта"],
    popular: false,
    enabled: true,
    sortOrder: 90,
  },
  {
    id: "kviz-kompanii",
    direction: "corporate",
    questionnaire: "company",
    name: "Квиз с вопросами компании",
    description: "Вопросы про ваш год, команду и внутренние шутки. Тексты присылаете вы, мы собираем игру.",
    priceRub: 9990,
    priceFrom: false,
    composition: ["Вопросы компании", "Факты и шутки команды", "Раунды", "Оформление под название компании"],
    popular: false,
    enabled: true,
    sortOrder: 100,
  },
  {
    id: "itogi-goda",
    direction: "corporate",
    questionnaire: "company",
    name: "Страница итогов года",
    description: "Цифры, события, фото, номинации, благодарности, слово руководителя и планы. Всё вручную, без выдуманных фактов.",
    priceRub: 7990,
    priceFrom: false,
    composition: ["Цифры года", "События", "Номинации", "Слово руководителя", "Планы"],
    popular: false,
    enabled: true,
    sortOrder: 110,
  },
  {
    id: "korporativnyj-kvest",
    direction: "corporate",
    questionnaire: "company",
    name: "Корпоративный квест",
    description: "Свой сюжет для команды. Сумма ниже — ориентир, итог подтверждаем до оплаты.",
    priceRub: 14990,
    priceFrom: true,
    composition: ["Свой сюжет", "Задания", "Финал", "Сборка под команду"],
    popular: false,
    enabled: true,
    sortOrder: 120,
  },
];

export const seedAddons: Addon[] = [
  { id: "extra-round", name: "Дополнительный раунд", description: "Ещё один раунд вопросов или заданий.", priceRub: 590, enabled: true, sortOrder: 10 },
  { id: "custom-design", name: "Особое оформление", description: "Свой акцент, тон и детали оформления.", priceRub: 1490, enabled: true, sortOrder: 20 },
  { id: "extra-video", name: "Дополнительное видео", description: "Ещё один ролик на странице.", priceRub: 990, enabled: true, sortOrder: 30 },
  { id: "extra-photos", name: "Дополнительная серия фото", description: "Ещё одна серия снимков сверх состава формата.", priceRub: 490, enabled: true, sortOrder: 40 },
  { id: "rush", name: "Срочная сборка", description: "Берём заказ вне обычной очереди, если успеваем по сроку.", priceRub: 1990, enabled: true, sortOrder: 50 },
  { id: "storage-extension", name: "Продление хранения", description: "Продлевает жизнь страницы на выбранный срок.", priceRub: 690, enabled: true, sortOrder: 60 },
];

export type TemplateInfo = { id: string; name: string; description: string; direction: string };

export const templateCatalog: TemplateInfo[] = [
  { id: "christmas-kids", name: "Письмо Деда Мороза", description: "Конверт, письмо, добрые дела, игры и сундук.", direction: "kids" },
  { id: "romantic-gift", name: "Подарок для любимого человека", description: "Шкатулка, история, причины, квиз и финал.", direction: "personal" },
  { id: "family-greeting", name: "Семейное поздравление", description: "Тот же сценарий, тон для семьи.", direction: "personal" },
  { id: "friends-gift", name: "Подарок другу", description: "Тот же сценарий, тон для друзей.", direction: "personal" },
  { id: "advent-calendar", name: "Адвент", description: "12 или 24 дверцы с текстом, загадкой, заданием или сюрпризом.", direction: "kids" },
  { id: "christmas-quest", name: "Новогодний квест", description: "Сюжет, задания, подсказки и финал.", direction: "kids" },
  { id: "corporate-quiz", name: "Корпоративный квиз", description: "Раунды, таймер, ведущий или соло.", direction: "corporate" },
  { id: "corporate-year-review", name: "Итоги года", description: "Цифры, события, номинации и планы.", direction: "corporate" },
  { id: "secret-santa", name: "Тайный Санта", description: "Жеребьёвка на устройстве организатора.", direction: "corporate" },
  { id: "team-marathon", name: "Марафон заданий", description: "Дни, награды и прогресс в браузере.", direction: "corporate" },
  { id: "gift-certificate", name: "Сертификат", description: "Именной сертификат после отметки об оплате.", direction: "personal" },
];

export function resolveCatalog(remote: Product[] | null): Product[] {
  if (remote === null) return seedProducts.filter((item) => item.enabled);
  return [...remote].sort((a, b) => a.sortOrder - b.sortOrder);
}

export function resolveAddons(remote: Addon[] | null): Addon[] {
  if (remote === null) return seedAddons.filter((item) => item.enabled);
  return [...remote].sort((a, b) => a.sortOrder - b.sortOrder);
}

export class QuoteError extends Error {
  constructor(readonly addonId: string) {
    super(addonId);
  }
}

export function quote(product: Product, addons: Addon[], selectedIds: string[]) {
  const unique = [...new Set(selectedIds)];
  const chosen: Addon[] = [];
  for (const id of unique) {
    const addon = addons.find((item) => item.id === id);
    if (!addon || !addon.enabled) throw new QuoteError(id);
    chosen.push(addon);
  }
  const extras = chosen.reduce((sum, item) => sum + item.priceRub, 0);
  return {
    priceRub: product.priceRub + extras,
    priceIsFrom: product.priceFrom,
    addons: chosen,
  };
}

export const directionMeta = {
  personal: { label: "Персональные", path: "/loved" },
  kids: { label: "Детям", path: "/kids" },
  corporate: { label: "Компаниям", path: "/corporate" },
} as const;
