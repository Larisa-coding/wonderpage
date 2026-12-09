import type { GiftData, QuizQuestion } from "./gift";
import type { TemplateId } from "./gift";

function ask(
  id: string,
  prompt: string,
  pairs: [string, string][],
  answerId: string,
  explanation?: string,
  timerSec = 25,
): QuizQuestion {
  return {
    id,
    prompt,
    choices: pairs.map(([choiceId, label]) => ({ id: choiceId, label })),
    answerId,
    explanation,
    timerSec,
  };
}

export const letterGift: GiftData = {
  template: "christmas-kids",
  recipient: { name: "Мира", age: 7 },
  content: {
    kicker: "Резиденция Деда Мороза",
    title: "Письмо для Миры",
    message: "Мира, я видел, как ты в этом году рисовала лис и не бросала начатое. Это письмо только твоё.",
    letter:
      "Здравствуй, Мира.\n\nВ мастерской сегодня пахнет мандаринами и свежей бумагой. Лисы на твоих рисунках добрались даже до нас: рыжая сидит на подоконнике и ждёт, чем закончится история.\n\nТы умеешь замечать маленькое. Это редкий дар. В сундуке ниже три игры, книга добрых дел и сертификат помощницы. Секретную записку открой, когда игры будут позади.",
    goodDeeds: [
      "Дорисовала лису, хотя хотелось бросить на середине.",
      "Поделилась карандашами, не дожидаясь просьбы.",
      "Помогла накрыть стол и не сказала, что это скучно.",
    ],
    parentMessage: "Для родителей: имена в примере вымышлены. В настоящем письме здесь будет то, что вы сами пришлёте.",
    secretNote: "Секрет: ключ от большого приключения лежит у окна, где ты рисуешь. Ищи рыжий хвост.",
    certificateTitle: "Помощница Деда Мороза",
    quiz: [
      ask("r1", "Кто пришёл в гости на подоконник?", [["fox", "Рыжая лиса"], ["bear", "Медведь"], ["owl", "Сова"]], "fox", "В письме сидит лиса."),
      ask("r2", "Чем пахнет мастерская?", [["tea", "Чаем"], ["orange", "Мандаринами"], ["sea", "Морем"]], "orange", "Мандарины и бумага."),
    ],
    finale: {
      title: "Сундук открыт",
      certificate: "Мира — помощница резиденции в этом году.",
      secret: "Секретная записка уже в письме. Её можно перечитать.",
      wish: "Пусть в новом году хватит бумаги на всех лис.",
    },
    photos: [{ caption: "Рыжая лиса с рисунка Миры", alt: "Вымышленный рисунок лисы" }],
  },
  settings: { snow: true, music: true, accent: "gold", retentionDays: 90 },
};

export const romanticGift: GiftData = {
  template: "romantic-gift",
  recipient: { name: "Алина" },
  content: {
    kicker: "Новогоднее приключение",
    title: "Для Алины, которую не перепутать ни с кем",
    message: "Это не открытка из витрины. Здесь то, что мы выдумали для примера: ваше настоящее будет из вашей анкеты.",
    reasons: [
      "Ты помнишь, какой чай кому налить.",
      "Ты смеёшься раньше, чем договариваешь шутку.",
      "Ты оставляешь свет в коридоре.",
      "С тобой даже очередь за мандаринами короче.",
      "Ты называешь вещи своими именами и всё равно бережно.",
    ],
    letter: "Алина, если ты читаешь это с телефона где-то между городами — так и задумано. Ссылка и есть подарок. В конце прячется одно предложение, которое не стоит читать вслух в маршрутке.",
    quiz: [
      ask("q1", "Какой чай в этом примере любимый?", [["mint", "Мята"], ["berg", "Бергамот"], ["sea", "Облепиха"]], "berg", "В примере — бергамот. В вашем подарке будет ваш ответ."),
      ask("q2", "Где вы в примере впервые поймали снег?", [["bridge", "На мосту"], ["park", "Во дворе"], ["train", "На перроне"]], "train", "На перроне, пока ждали электричку."),
      ask("q3", "Что нельзя забыть положить в карман?", [["key", "Запасной ключ"], ["map", "Карту"], ["sock", "Второй носок"]], "key", "Ключ. Карта и так в телефоне."),
    ],
    photos: [
      { caption: "Перрон, вымышленный декабрь", alt: "Место для вашей фотографии", memory: "Пример подписи, не настоящий снимок." },
      { caption: "Чай с бергамотом", alt: "Место для второй фотографии" },
    ],
    finale: {
      title: "Тихий финал",
      invitation: "Открой, когда рядом будет тихо.",
      wish: "В этом году я рядом, даже если поезд уходит раньше.",
      secret: "Финальная фраза примера: «Оставь свет, я найду дверь».",
    },
  },
  settings: { snow: true, music: true, accent: "rose", retentionDays: 365 },
};

export const familyGift: GiftData = {
  template: "family-greeting",
  recipient: { name: "Нина" },
  content: {
    kicker: "Семейное поздравление",
    title: "Бабушке Нине, с крупными буквами и без суеты",
    message: "Тот же подарок, другой тон: спокойный, семейный, без лишнего блеска. Имя вымышлено.",
    reasons: ["Пирог, который пахнет на всю лестницу.", "Звонок, даже когда «да всё нормально».", "Тетрадь с рецептом, где половина слов понятна только вам."],
    letter: "Нина, мы собрали эту страницу, чтобы её можно было открыть за столом и не искать приложение. Читайте не спеша.",
    quiz: [
      ask("f1", "Что в примере стоит на окне?", [["cactus", "Кактус"], ["geranium", "Герань"], ["book", "Книга"]], "geranium"),
      ask("f2", "Какой суп нельзя перепутать?", [["borsh", "Борщ"], ["pea", "Гороховый"], ["fish", "Уха"]], "borsh", "В примере — борщ."),
    ],
    photos: [{ caption: "Место для семейного снимка", alt: "Семейное фото появится здесь" }],
    finale: { title: "Общий финал", wish: "Пусть в доме хватает хлеба, разговоров и тёплых тапок." },
  },
  settings: { snow: true, music: false, accent: "gold", retentionDays: 180 },
};

export const friendsGift: GiftData = {
  template: "friends-gift",
  recipient: { name: "Марк" },
  content: {
    kicker: "Для своих",
    title: "Марк, это не открытка из чата",
    message: "Шутки здесь нарочно местные и вымышленные. В заказе останутся только те, которые поймёте вы.",
    reasons: ["Ты приносишь наушники, когда у всех сели.", "Ты помнишь счёт, даже если матч смотрели урывками.", "Ты не делаешь вид, что всё понял, если не понял."],
    letter: "Марк, ссылку можно открыть в очереди, в поезде и на кухне. Финал лучше не читать вслух, если рядом люди, которым рано знать про запасной план на первое января.",
    quiz: [
      ask("fr1", "Какой счёт в вымышленном матче?", [["one", "1:0"], ["two", "2:2"], ["three", "3:1"]], "two", "2:2 и пенальти, которого не было."),
      ask("fr2", "Что Марк вечно одалживает?", [["charger", "Зарядку"], ["hat", "Шапку"], ["bike", "Велосипед"]], "charger"),
    ],
    finale: { title: "Запасной план", wish: "Первого января — завтрак, не подвиг.", secret: "Код примера, если спросит: «оладьи»." },
  },
  settings: { snow: true, music: true, accent: "ice", retentionDays: 90 },
};

const adventKinds = ["text", "riddle", "task", "compliment", "surprise", "link", "photo", "audio", "video", "text", "riddle", "surprise"] as const;

const adventBodies = [
  "Короткое письмо: сегодня можно ничего не успевать.",
  "Зимой я вишу на окне и не падаю. Кто я?",
  "Нарисуй то, что видишь за окном, за одну минуту.",
  "Ты замечаешь детали, которые другие проходят мимо.",
  "В этой дверце нет приза, кроме фразы: ты уже молодец.",
  "Если захочется продолжения, открой пример письма.",
  "Здесь будет ваше фото. В примере снимка нет, и пустую рамку мы не притворяем плеером.",
  "Голосовое поздравление появится, когда его запишут. Сейчас можно включить только короткую мелодию браузера на странице.",
  "Видео в примере не записано. Плеер без ролика мы не показываем.",
  "Загадка на завтра не обязательна. Сегодня хватит чая.",
  "Чем больше берёшь, тем больше остаётся позади. Что это?",
  "Финал календаря: все дверцы можно открыть в любом порядке. Замок по дате в примере выключен.",
];

export const adventGift: GiftData = {
  template: "advent-calendar",
  recipient: { name: "Мира", age: 7 },
  content: {
    kicker: "Двенадцать дверец",
    title: "Адвент для Миры",
    message: "Пример календаря. Любую дверцу можно открыть сразу. Замок по числам включается отдельно и ничего не удаляет.",
    dateLock: false,
    boxes: adventKinds.map((kind, index) => {
      const day = String(index + 1).padStart(2, "0");
      return {
        id: `d${index + 1}`,
        title: `Дверца ${index + 1}`,
        kind,
        body: adventBodies[index] ?? "Подарок дня.",
        riddleAnswer: index === 1 ? "снежинка" : index === 10 ? "шаги" : undefined,
        linkLabel: kind === "link" ? "Открыть письмо" : undefined,
        linkUrl: kind === "link" ? "/demo/letter" : undefined,
        openDate: `2026-12-${day}`,
      };
    }),
  },
  settings: { snow: true, music: true, accent: "lavender", retentionDays: 90 },
};

export const questGift: GiftData = {
  template: "christmas-quest",
  recipient: { name: "Лев", age: 9 },
  content: {
    kicker: "Ночной маршрут",
    title: "Квест для Льва",
    message: "Три задания ведут к сундуку. Если застрянешь, есть подсказка и честная кнопка «показать ответ»: финал от этого не запирается навсегда.",
    tasks: [
      {
        id: "gate",
        title: "Калитка",
        prompt: "Какой знак висит на калитке в этом примере?",
        type: "choice",
        hint: "Он про лис, не про медведей.",
        success: "Калитка открылась.",
        answer: "fox",
        choices: [
          { id: "fox", label: "Осторожно, лисы" },
          { id: "bear", label: "Медвежий объезд" },
          { id: "closed", label: "Закрыто до марта" },
        ],
      },
      {
        id: "word",
        title: "Тайное слово",
        prompt: "Слово спрятано в письме Миры. Оно про того, кто сидит на подоконнике.",
        type: "code",
        hint: "Четыре буквы, можно с «ё» или без. Это лиса.",
        success: "Слово совпало.",
        answer: "лиса",
      },
      {
        id: "find",
        title: "Найди ключ",
        prompt: "На столе три предмета. Нажми тот, которым открывают сундук.",
        type: "find",
        hint: "Он не чашка и не книга.",
        success: "Ключ в руке.",
        answer: "key",
        objects: [
          { id: "cup", label: "Чашка", emoji: "☕" },
          { id: "book", label: "Книга", emoji: "📘" },
          { id: "key", label: "Ключ", emoji: "🔑" },
        ],
      },
    ],
    finale: {
      title: "Сундук Льва",
      wish: "Внутри нет коробки. Внутри фраза: ты дошёл сам.",
      certificate: "Лев прошёл ночной маршрут.",
    },
  },
  settings: { snow: true, music: false, accent: "ice", retentionDays: 90 },
};

export const quizGift: GiftData = {
  template: "corporate-quiz",
  recipient: { name: "Команда" },
  content: {
    company: "Северная Лампа",
    kicker: "Вымышленная мастерская",
    title: "Квиз «Северная Лампа»",
    message:
      "Город Речной и мастерская «Северная Лампа» придуманы. Ведущий показывает один экран, либо человек проходит соло. Телефоны гостей между собой не синхронизируются.",
    rounds: [
      {
        id: "team",
        title: "Команда",
        questions: [
          ask("t1", "Как называется мастерская в примере?", [["lamp", "Северная Лампа"], ["river", "Речной Мост"], ["north", "Северный Чай"]], "lamp"),
          ask("t2", "Сколько человек в вымышленном цехе?", [["eight", "8"], ["twenty", "20"], ["hundred", "100"]], "eight", "В примере цех маленький: восемь человек."),
        ],
      },
      {
        id: "year",
        title: "Год",
        questions: [
          ask("y1", "Что мастерская в примере выпустила в марте?", [["lamp", "Настольную лампу"], ["ship", "Корабль"], ["cake", "Торт"]], "lamp"),
          ask("y2", "Где прошёл летний выезд?", [["river", "На реке"], ["roof", "На крыше"], ["mall", "В торговом центре"]], "river"),
        ],
      },
      {
        id: "song",
        title: "Песня без записи",
        questions: [
          ask(
            "s1",
            "На планёрке в примере напевали песню про фонарь. Записи нет: выберите название, которое мы придумали для этого раунда.",
            [["own", "Фонарь над Речным"], ["radio", "Настоящий хит с радио"], ["silence", "Тишина"]],
            "own",
            "Это вымышленное название. Чужую песню мы не включаем и не притворяемся, что файл есть.",
          ),
        ],
      },
      {
        id: "city",
        title: "Город",
        questions: [
          ask("c1", "Как называется город примера?", [["rech", "Речной"], ["lamp", "Лампов"], ["nord", "Норд"]], "rech"),
          ask("c2", "Что видно из окна цеха?", [["bridge", "Мост"], ["sea", "Море"], ["metro", "Метро"]], "bridge"),
        ],
      },
    ],
  },
  settings: { snow: false, music: false, accent: "ice", retentionDays: 30 },
};

export const yearGift: GiftData = {
  template: "corporate-year-review",
  recipient: { name: "Северная Лампа" },
  content: {
    company: "Северная Лампа",
    kicker: "Итоги, которые вы придумаете сами",
    title: "Год мастерской «Северная Лампа»",
    message: "Цифры ниже вымышлены и подписаны как пример. В заказе мы ставим только то, что пришлёт компания.",
    stats: [
      { label: "Ламп собрано (пример)", value: "128" },
      { label: "Городов доставки (пример)", value: "4" },
      { label: "Общих обедов (пример)", value: "36" },
    ],
    events: ["Март: первая партия настольных ламп.", "Июль: выезд на реку.", "Ноябрь: починили мост в макете города, не настоящий."],
    nominations: [
      { title: "Спокойная рука", name: "Ира Кострова", note: "Вымышленное имя." },
      { title: "Точный чертёж", name: "Павел Ремезов", note: "Вымышленное имя." },
    ],
    thanks: ["Цеху, который не бросил макет в октябре.", "Тем, кто приносил чай на планёрку."],
    plans: ["Меньше срочных ночей.", "Одна новая лампа, без десяти обещаний сразу."],
    leaderMessage: "Это слово руководителя в примере. Настоящий текст напишет ваш человек, мы его не выдумываем за него.",
    photos: [{ caption: "Место для общего снимка цеха", alt: "Фото команды" }],
  },
  settings: { snow: false, music: false, accent: "gold", retentionDays: 90 },
};

export const santaGift: GiftData = {
  template: "secret-santa",
  recipient: { name: "Оргкомитет" },
  content: {
    company: "Северная Лампа",
    kicker: "Жеребьёвка на одном устройстве",
    title: "Тайный Санта",
    message: "Имена ниже — пример. Жеребьёвка считается в этом браузере и никуда не улетает. Общего экрана со всеми парами нет.",
    participants: [
      { name: "Ира", wish: "Книга или чай" },
      { name: "Павел", wish: "Что-нибудь для стола" },
      { name: "Лена", wish: "Теплое и небольшое" },
      { name: "Марк", wish: "Шутка, которую можно положить в карман" },
    ],
  },
  settings: { snow: true, music: false, accent: "gold", retentionDays: 30 },
};

export const marathonGift: GiftData = {
  template: "team-marathon",
  recipient: { name: "Команда" },
  content: {
    company: "Северная Лампа",
    kicker: "Только этот браузер",
    title: "Марафон декабря",
    message: "Галочки живут в этом браузере. Другой телефон их не увидит, общей доски нет.",
    days: [
      { id: "m1", title: "День 1", task: "Написать одному коллеге, чем он помог в этом году.", reward: "Чай за счёт примера" },
      { id: "m2", title: "День 2", task: "Найти на столе одну вещь, которой больше года.", reward: "Право не убираться дальше" },
      { id: "m3", title: "День 3", task: "Сфотографировать окно цеха. В примере фото никуда не отправляется.", reward: "Минута тишины" },
      { id: "m4", title: "День 4", task: "Вспомнить шутку марта и не объяснять её новичкам.", reward: "Уважение архива" },
      { id: "m5", title: "День 5", task: "Предложить одно дело, которое можно не делать в январе.", reward: "Вычёркивание" },
      { id: "m6", title: "День 6", task: "Оставить на общем столе мандарин.", reward: "Мандарин" },
      { id: "m7", title: "День 7", task: "Сказать вслух одну благодарность без презентации.", reward: "Финиш" },
    ],
  },
  settings: { snow: true, music: false, accent: "lavender", retentionDays: 30 },
};

export const demoGifts = {
  letter: letterGift,
  romantic: romanticGift,
  family: familyGift,
  friends: friendsGift,
  advent: adventGift,
  quest: questGift,
  quiz: quizGift,
  year: yearGift,
  santa: santaGift,
  marathon: marathonGift,
} as const;

const byTemplate: Record<TemplateId, GiftData> = {
  "christmas-kids": letterGift,
  "romantic-gift": romanticGift,
  "family-greeting": familyGift,
  "friends-gift": friendsGift,
  "advent-calendar": adventGift,
  "christmas-quest": questGift,
  "corporate-quiz": quizGift,
  "corporate-year-review": yearGift,
  "secret-santa": santaGift,
  "team-marathon": marathonGift,
  "gift-certificate": {
    template: "gift-certificate",
    recipient: { name: "Алина" },
    content: {
      kicker: "Сертификат WonderPage",
      title: "Сертификат для Алины",
      message: "Пример сертификата. Настоящий появляется только после того, как студия сама отметит заказ оплаченным.",
      certificateTitle: "Именной сертификат студии",
      code: "WP-EXAMPLE",
      finalMessage: "Сертификат активируется вручную. Это не банковское обязательство и не электронные деньги.",
    },
    settings: { snow: true, accent: "gold", retentionDays: 365 },
  },
};

export function exampleFor(template: TemplateId): GiftData {
  return JSON.parse(JSON.stringify(byTemplate[template])) as GiftData;
}

export function blankGift(template: TemplateId): GiftData {
  return {
    template,
    recipient: { name: "Имя" },
    content: {
      kicker: "",
      title: "Новый подарок",
      message: "Напишите поздравление своими словами и замените вымышленные имена.",
    },
    settings: { snow: true, music: false, accent: "gold", retentionDays: 90 },
  };
}
