import { useEffect, useMemo, useState } from "react";
import type { GiftData, QuizQuestion } from "../../shared/gift";
import { drawNames, type SantaPair } from "../../shared/santa";
import { todayKey } from "../../shared/retention";
import { safeUrl } from "../../shared/url";
import { checkQuestAnswer } from "../../shared/quest";
import { Button } from "../components/ui";
import { ChoiceQuiz, CodeAnswer, MemoryMatch, RiddleGame, SnowCatch } from "./games";
import { canSpeak, playJingle, speak, stopSpeak } from "../lib/sound";

type Props = {
  data: GiftData;
  mediaBase?: string;
  storageKey: string;
};

function lines(value: string): string[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function useStoredSet(key: string) {
  const [ids, setIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(key);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(ids));
  }, [ids, key]);
  return [ids, setIds] as const;
}

function PhotoGrid({ data, mediaBase }: Props) {
  const photos = data.content.photos ?? [];
  if (!photos.length) return null;
  return (
    <div className="mt-6 grid gap-3 sm:grid-cols-2">
      {photos.map((photo, index) => {
        const src = photo.id && mediaBase ? `${mediaBase}/${photo.id}` : "";
        return (
          <figure key={`${photo.caption ?? "photo"}-${index}`} className="overflow-hidden rounded-3xl border border-white/10 bg-deep">
            {src ? (
              <img src={src} alt={photo.alt || photo.caption || "Фотография подарка"} className="h-52 w-full object-cover" />
            ) : (
              <div className="grid h-52 place-items-center px-4 text-center">
                <p className="display text-5xl text-gold">{(photo.caption || "Фото").slice(0, 1)}</p>
                <p className="text-sm text-ice">Снимка в примере нет. Рамку без файла не называем видео.</p>
              </div>
            )}
            {photo.caption ? <figcaption className="px-4 py-3 text-sm">{photo.caption}</figcaption> : null}
            {photo.memory ? <p className="px-4 pb-3 text-sm text-ice">{photo.memory}</p> : null}
          </figure>
        );
      })}
    </div>
  );
}

function SoundBar({ data }: { data: GiftData }) {
  const text = data.content.letter || data.content.message;
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {data.settings.music ? (
        <Button
          variant="ghost"
          onClick={() => {
            void playJingle();
          }}
        >
          Короткая мелодия браузера
        </Button>
      ) : null}
      {canSpeak() ? (
        <Button
          variant="ghost"
          onClick={() => {
            speak(text);
          }}
        >
          Голос браузера, не студийная запись
        </Button>
      ) : null}
      <Button variant="quiet" onClick={() => stopSpeak()}>
        Остановить голос
      </Button>
    </div>
  );
}

function RealMedia({ data, mediaBase }: Props) {
  const video = data.content.videoMediaId && mediaBase ? `${mediaBase}/${data.content.videoMediaId}` : "";
  const audio = data.content.audioMediaId && mediaBase ? `${mediaBase}/${data.content.audioMediaId}` : "";
  const [videoFailed, setVideoFailed] = useState(false);
  const [audioFailed, setAudioFailed] = useState(false);
  if (!video && !audio) return null;
  return (
    <div className="mt-6 grid gap-3">
      {video && !videoFailed ? (
        <video controls className="w-full rounded-3xl" src={video} onError={() => setVideoFailed(true)}>
          <track kind="captions" />
        </video>
      ) : null}
      {video && videoFailed ? <p className="text-ice">Видео не открылось. Пустой плеер мы убираем.</p> : null}
      {audio && !audioFailed ? <audio controls src={audio} onError={() => setAudioFailed(true)} className="w-full" /> : null}
      {audio && audioFailed ? <p className="text-ice">Аудиофайл не открылся.</p> : null}
    </div>
  );
}

function LetterExperience({ data, mediaBase, storageKey }: Props) {
  const [opened, setOpened] = useState(false);
  const [step, setStep] = useState<"memory" | "snow" | "riddle" | "done">("memory");
  const [scores, setScores] = useState<number[]>([]);
  const questions = data.content.quiz ?? [];
  return (
    <div>
      <button
        type="button"
        className={`glass relative mx-auto mt-8 block w-full max-w-md rounded-3xl p-8 text-left ${opened ? "is-open" : ""}`}
        aria-expanded={opened}
        onClick={() => setOpened(true)}
      >
        <span className="lid absolute inset-x-0 top-0 h-16 rounded-t-3xl bg-gold/30" aria-hidden="true" />
        <p className="kicker pt-10">Конверт</p>
        <p className="display text-4xl">Для {data.recipient.name}</p>
        <p className="mt-2 text-ice">{opened ? "Письмо открыто." : "Нажми, чтобы открыть конверт."}</p>
      </button>
      {opened ? (
        <div className="scene-in mx-auto mt-6 max-w-2xl">
          {lines(data.content.letter || data.content.message).map((line) => (
            <p key={line} className="mt-3 text-lg leading-relaxed">
              {line}
            </p>
          ))}
          {data.content.goodDeeds?.length ? (
            <section className="mt-8">
              <h2 className="display text-3xl">Книга добрых дел</h2>
              <ul className="mt-3 grid gap-2">
                {data.content.goodDeeds.map((item) => (
                  <li key={item} className="rounded-2xl border border-white/10 px-4 py-3">
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <section className="mt-8">
            <h2 className="display text-3xl">Три игры</h2>
            <p className="mt-2 text-sm text-ice">Видео в этом примере не записано, поэтому плеера нет.</p>
            {step === "memory" ? (
              <div className="mt-4">
                <h3 className="text-lg">Пары</h3>
                <MemoryMatch
                  onComplete={(score) => {
                    setScores((current) => [...current, score]);
                    setStep("snow");
                  }}
                />
              </div>
            ) : null}
            {step === "snow" ? (
              <div className="mt-4">
                <h3 className="text-lg">Снежинки</h3>
                <SnowCatch
                  onComplete={(score) => {
                    setScores((current) => [...current, score]);
                    setStep(questions.length ? "riddle" : "done");
                  }}
                />
              </div>
            ) : null}
            {step === "riddle" && questions.length ? (
              <div className="mt-4">
                <h3 className="text-lg">Загадки</h3>
                <RiddleGame
                  questions={questions}
                  onComplete={(score) => {
                    setScores((current) => [...current, score]);
                    setStep("done");
                  }}
                />
              </div>
            ) : null}
            {step === "done" ? (
              <div className="scene-in mt-4 rounded-3xl border border-gold/30 p-5">
                <h3 className="display text-4xl">{data.content.finale?.title || data.content.certificateTitle || "Сертификат"}</h3>
                <p className="mt-2">{data.content.finale?.certificate || `${data.recipient.name} — ${data.content.certificateTitle ?? "помощница резиденции"}.`}</p>
                <p className="mt-2 text-ice">{data.content.finale?.wish}</p>
                <p className="mt-2 text-sm text-ice">Игры пройдены. Очки этапов: {scores.join(", ") || "—"}.</p>
                {data.content.secretNote ? <p className="mt-4 rounded-2xl bg-navy/60 p-4">{data.content.secretNote}</p> : null}
              </div>
            ) : null}
          </section>
          {data.content.parentMessage ? <p className="mt-8 text-sm text-ice">{data.content.parentMessage}</p> : null}
          <PhotoGrid data={data} mediaBase={mediaBase} storageKey={storageKey} />
          <RealMedia data={data} mediaBase={mediaBase} storageKey={storageKey} />
        </div>
      ) : null}
    </div>
  );
}

function StoryExperience({ data, mediaBase, storageKey }: Props) {
  const [open, setOpen] = useState(false);
  const tone = data.template === "friends-gift" ? "Шкатулка для своих" : data.template === "family-greeting" ? "Семейная шкатулка" : "Шкатулка";
  return (
    <div className="mx-auto max-w-2xl">
      <button type="button" className={`glass mt-8 w-full rounded-3xl p-8 text-left ${open ? "is-open" : ""}`} aria-expanded={open} onClick={() => setOpen(true)}>
        <p className="kicker">{tone}</p>
        <p className="display text-4xl">{open ? "Открыто" : "Нажми, чтобы открыть"}</p>
      </button>
      {open ? (
        <div className="scene-in mt-6">
          <p className="text-lg">{data.content.message}</p>
          {data.content.letter ? lines(data.content.letter).map((line) => <p key={line} className="mt-3 leading-relaxed">{line}</p>) : null}
          {data.content.reasons?.length ? (
            <ol className="mt-6 grid gap-2">
              {data.content.reasons.map((reason, index) => (
                <li key={reason} className="rounded-2xl border border-white/10 px-4 py-3">
                  <span className="text-gold">{index + 1}. </span>
                  {reason}
                </li>
              ))}
            </ol>
          ) : null}
          <PhotoGrid data={data} mediaBase={mediaBase} storageKey={storageKey} />
          {data.content.quiz?.length ? (
            <section className="mt-8">
              <h2 className="display text-3xl">Квиз</h2>
              <div className="mt-3">
                <ChoiceQuiz questions={data.content.quiz} />
              </div>
            </section>
          ) : null}
          <RealMedia data={data} mediaBase={mediaBase} storageKey={storageKey} />
          {data.content.finale ? (
            <section className="mt-8 rounded-3xl border border-gold/30 p-5">
              <h2 className="display text-4xl">{data.content.finale.title}</h2>
              {data.content.finale.invitation ? <p className="mt-2">{data.content.finale.invitation}</p> : null}
              {data.content.finale.wish ? <p className="mt-2 text-lg">{data.content.finale.wish}</p> : null}
              {data.content.finale.secret ? <p className="mt-3 text-ice">{data.content.finale.secret}</p> : null}
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function QuestExperience({ data }: { data: GiftData }) {
  const tasks = data.content.tasks ?? [];
  const [index, setIndex] = useState(0);
  const [note, setNote] = useState("");
  const task = tasks[index];
  const advance = (message: string) => {
    setNote(message);
    window.setTimeout(() => {
      setNote("");
      setIndex((value) => value + 1);
    }, 700);
  };
  if (!tasks.length) return <p className="mt-6 text-ice">Заданий пока нет.</p>;
  if (!task) {
    return (
      <section className="scene-in mx-auto mt-8 max-w-2xl rounded-3xl border border-gold/30 p-6">
        <h2 className="display text-4xl">{data.content.finale?.title || "Финал"}</h2>
        <p className="mt-3">{data.content.finale?.wish || data.content.finalMessage}</p>
        {data.content.finale?.certificate ? <p className="mt-3 text-gold">{data.content.finale.certificate}</p> : null}
      </section>
    );
  }
  return (
    <section className="mx-auto mt-8 max-w-2xl">
      <p className="text-sm text-ice">
        Задание {index + 1} из {tasks.length}
      </p>
      <h2 className="display mt-2 text-4xl">{task.title}</h2>
      <p className="mt-3">{task.prompt}</p>
      <div className="mt-4">
        {task.type === "choice" ? (
          <div className="grid gap-2">
            {(task.choices ?? []).map((choice) => (
              <button
                key={choice.id}
                type="button"
                className="rounded-2xl border border-white/10 px-4 py-3 text-left"
                onClick={() => {
                  if (checkQuestAnswer("choice", task.answer, choice.id)) advance(task.success);
                  else setNote(task.hint);
                }}
              >
                {choice.label}
              </button>
            ))}
          </div>
        ) : null}
        {task.type === "code" ? <CodeAnswer expected={task.answer} hint={task.hint} onSuccess={() => advance(task.success)} /> : null}
        {task.type === "find" ? (
          <div className="grid grid-cols-3 gap-2">
            {(task.objects ?? []).map((object) => (
              <button
                key={object.id}
                type="button"
                className="rounded-2xl border border-white/10 px-3 py-4"
                aria-label={object.label}
                onClick={() => {
                  if (checkQuestAnswer("find", task.answer, object.id)) advance(task.success);
                  else setNote(task.hint);
                }}
              >
                <span className="block text-3xl" aria-hidden="true">{object.emoji}</span>
                {object.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      {note ? <p className="mt-3 text-gold" role="status">{note}</p> : null}
      <Button className="mt-4" variant="quiet" onClick={() => advance(`Ответ был «${task.answer}». Идём дальше.`)}>
        Показать ответ и идти дальше
      </Button>
    </section>
  );
}

function AdventExperience({ data, storageKey }: Props) {
  const boxes = data.content.boxes ?? [];
  const [opened, setOpened] = useStoredSet(`wp-advent-${storageKey}`);
  const [lock, setLock] = useState(Boolean(data.content.dateLock));
  const [active, setActive] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");
  const [hint, setHint] = useState("");
  const today = todayKey();
  const current = boxes.find((box) => box.id === active);
  return (
    <div className="mx-auto mt-8 max-w-3xl">
      <label className="flex items-center gap-3 text-sm text-ice">
        <input type="checkbox" checked={lock} onChange={(event) => setLock(event.target.checked)} />
        Закрывать дверцы до их даты. Сейчас {today}. В примере замок выключен, прогресс остаётся в этом браузере.
      </label>
      <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
        {boxes.map((box, index) => {
          const locked = lock && Boolean(box.openDate && box.openDate > today);
          const isOpen = opened.includes(box.id);
          return (
            <button
              key={box.id}
              type="button"
              disabled={locked}
              aria-label={locked ? `${box.title} откроется ${box.openDate}` : box.title}
              className="min-h-20 rounded-2xl border border-white/10 bg-deep px-2 py-3 text-sm disabled:opacity-40"
              onClick={() => {
                setActive(box.id);
                setAnswer("");
                setHint("");
                setOpened((currentIds) => (currentIds.includes(box.id) ? currentIds : [...currentIds, box.id]));
              }}
            >
              <span className="block text-gold">{index + 1}</span>
              {locked ? "закрыто" : isOpen ? "открыто" : "дверца"}
            </button>
          );
        })}
      </div>
      {current ? (
        <article className="scene-in mt-4 rounded-3xl border border-gold/30 p-5">
          <h2 className="display text-3xl">{current.title}</h2>
          <p className="mt-2">{current.body}</p>
          {current.kind === "riddle" ? (
            <form
              className="mt-3 grid gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                const expected = (current.riddleAnswer ?? "").trim().toLocaleLowerCase("ru").replaceAll("ё", "е");
                const given = answer.trim().toLocaleLowerCase("ru").replaceAll("ё", "е");
                setHint(given && given === expected ? "Верно." : "Пока не то. Можно попробовать ещё раз.");
              }}
            >
              <label className="grid gap-2 text-sm">
                Ответ
                <input className="rounded-2xl border border-white/15 bg-navy px-4 py-3" value={answer} onChange={(event) => setAnswer(event.target.value)} />
              </label>
              <Button type="submit">Проверить</Button>
              {hint ? <p role="status">{hint}</p> : null}
            </form>
          ) : null}
          {current.linkUrl && safeUrl(current.linkUrl) ? (
            <a className="mt-3 inline-block text-gold" href={safeUrl(current.linkUrl) ?? "#"}>
              {current.linkLabel || "Открыть ссылку"}
            </a>
          ) : null}
          {current.kind === "video" || current.kind === "audio" ? (
            <p className="mt-3 text-sm text-ice">Файла в примере нет, поэтому плеер не показан.</p>
          ) : null}
        </article>
      ) : null}
    </div>
  );
}

function QuizExperience({ data, storageKey }: Props) {
  const questions = useMemo(
    () => (data.content.rounds ?? []).flatMap((round) => round.questions.map((question) => ({ ...question, round: round.title }))),
    [data.content.rounds],
  );
  const [mode, setMode] = useState<"pick" | "host" | "solo">("pick");
  const [teams, setTeams] = useState("Река\nЛампа");
  const [index, setIndex] = useState(0);
  const [scores, setScores] = useState<number[]>([]);
  const [left, setLeft] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [soloScore, setSoloScore] = useState(0);
  const question = questions[index];
  const names = teams.split("\n").map((item) => item.trim()).filter(Boolean).slice(0, 8);

  useEffect(() => {
    if (!question || mode === "pick") return;
    setLeft(question.timerSec ?? 25);
    setPicked(null);
  }, [index, mode, question]);

  useEffect(() => {
    if (mode === "pick" || !question || picked) return;
    if (left <= 0) return;
    const timer = window.setTimeout(() => setLeft((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [left, mode, picked, question]);

  if (!questions.length) return <p className="mt-6 text-ice">Вопросов пока нет. В примере они есть, в пустом черновике — нет.</p>;

  if (mode === "pick") {
    return (
      <div className="mx-auto mt-8 max-w-xl">
        <p>{data.content.message}</p>
        <p className="mt-3 text-sm text-ice">Счёт ведущего хранится только на этом экране. Ключ браузера: {storageKey}.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={() => { setScores(names.length ? names.map(() => 0) : [0, 0]); setMode("host"); }}>Ведущий</Button>
          <Button variant="ghost" onClick={() => setMode("solo")}>Соло</Button>
        </div>
        <label className="mt-4 grid gap-2 text-sm">
          Команды, по одной в строке
          <textarea className="min-h-24 rounded-2xl border border-white/15 bg-navy px-4 py-3" value={teams} onChange={(event) => setTeams(event.target.value)} />
        </label>
      </div>
    );
  }

  if (!question) {
    return (
      <div className="mx-auto mt-8 max-w-xl">
        <h2 className="display text-4xl">Таблица</h2>
        {mode === "host" ? (
          <ul className="mt-4 grid gap-2">
            {(names.length ? names : ["Счёт"]).map((name, teamIndex) => (
              <li key={name} className="flex justify-between rounded-2xl border border-white/10 px-4 py-3">
                <span>{name}</span>
                <span>{scores[teamIndex] ?? 0}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-lg">Соло: {soloScore} из {questions.length}</p>
        )}
        <Button className="mt-4" variant="ghost" onClick={() => { setIndex(0); setSoloScore(0); setMode("pick"); }}>
          Сначала
        </Button>
      </div>
    );
  }

  return (
    <section className="mx-auto mt-8 max-w-xl">
      <p className="text-sm text-gold">{question.round}</p>
      <p className="text-sm text-ice">
        Вопрос {index + 1} из {questions.length}. Таймер: {left} с. Общей синхронизации нет.
      </p>
      <h2 className="mt-2 text-2xl">{question.prompt}</h2>
      {mode === "host" ? (
        <HostAnswers key={question.id} question={question} names={names.length ? names : ["Команда"]} scores={scores} setScores={setScores} onNext={() => setIndex((value) => value + 1)} />
      ) : null}
      {mode === "solo" ? (
        <SoloAnswers
          question={question}
          picked={picked}
          timedOut={left <= 0 && !picked}
          onPick={(id) => {
            setPicked(id);
            if (id === question.answerId && question.scored !== false) setSoloScore((value) => value + 1);
          }}
          onNext={() => setIndex((value) => value + 1)}
        />
      ) : null}
    </section>
  );
}

function HostAnswers({
  question,
  names,
  scores,
  setScores,
  onNext,
}: {
  question: QuizQuestion & { round: string };
  names: string[];
  scores: number[];
  setScores: (value: number[]) => void;
  onNext: () => void;
}) {
  const [revealed, setRevealed] = useState(false);
  const correct = question.choices.find((choice) => choice.id === question.answerId);
  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-2">
        {names.map((name, teamIndex) => (
          <Button
            key={name}
            variant="ghost"
            onClick={() => {
              const next = [...scores];
              next[teamIndex] = (next[teamIndex] ?? 0) + 1;
              setScores(next);
            }}
          >
            +1 {name}
          </Button>
        ))}
      </div>
      <Button className="mt-3" variant="quiet" onClick={() => setRevealed(true)}>
        Показать ответ ведущему
      </Button>
      {revealed ? (
        <p className="mt-2" role="status">
          {correct?.label}. {question.explanation}
        </p>
      ) : null}
      <Button className="mt-3" onClick={onNext}>Дальше</Button>
    </div>
  );
}

function SoloAnswers({
  question,
  picked,
  timedOut,
  onPick,
  onNext,
}: {
  question: QuizQuestion;
  picked: string | null;
  timedOut: boolean;
  onPick: (id: string) => void;
  onNext: () => void;
}) {
  const correct = question.choices.find((choice) => choice.id === question.answerId);
  const show = Boolean(picked) || timedOut;
  return (
    <div className="mt-4 grid gap-2">
      {question.choices.map((choice) => (
        <button key={choice.id} type="button" disabled={show} className="rounded-2xl border border-white/10 px-4 py-3 text-left disabled:opacity-70" onClick={() => onPick(choice.id)}>
          {choice.label}
        </button>
      ))}
      {show ? (
        <div role="status">
          <p>{picked === question.answerId ? "Верно." : `Верный ответ: ${correct?.label ?? ""}`}</p>
          {question.explanation ? <p className="text-ice">{question.explanation}</p> : null}
          {timedOut && !picked ? <p className="text-ice">Время вышло, очко не начислено.</p> : null}
          <Button className="mt-3" onClick={onNext}>Дальше</Button>
        </div>
      ) : null}
    </div>
  );
}

function YearExperience({ data, mediaBase, storageKey }: Props) {
  return (
    <div className="mx-auto mt-8 max-w-3xl">
      <p className="rounded-2xl border border-dashed border-gold/40 p-4 text-sm text-gold">Пример оформления. Цифры и имена вымышлены.</p>
      <p className="mt-4">{data.content.message}</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {(data.content.stats ?? []).map((stat) => (
          <article key={stat.label} className="glass rounded-3xl p-4">
            <p className="display text-4xl text-gold">{stat.value}</p>
            <p className="text-sm text-ice">{stat.label}</p>
          </article>
        ))}
      </div>
      <h2 className="display mt-8 text-3xl">События</h2>
      <ol className="mt-3 grid gap-2">
        {(data.content.events ?? []).map((event) => (
          <li key={event} className="rounded-2xl border border-white/10 px-4 py-3">{event}</li>
        ))}
      </ol>
      <h2 className="display mt-8 text-3xl">Номинации</h2>
      <ul className="mt-3 grid gap-2">
        {(data.content.nominations ?? []).map((item) => (
          <li key={`${item.title}-${item.name}`} className="rounded-2xl border border-white/10 px-4 py-3">
            <p className="text-gold">{item.title}</p>
            <p>{item.name}</p>
            {item.note ? <p className="text-sm text-ice">{item.note}</p> : null}
          </li>
        ))}
      </ul>
      <PhotoGrid data={data} mediaBase={mediaBase} storageKey={storageKey} />
      <h2 className="display mt-8 text-3xl">Спасибо</h2>
      <ul className="mt-3 grid gap-2">{(data.content.thanks ?? []).map((item) => <li key={item}>{item}</li>)}</ul>
      <h2 className="display mt-8 text-3xl">Планы</h2>
      <ul className="mt-3 grid gap-2">{(data.content.plans ?? []).map((item) => <li key={item}>{item}</li>)}</ul>
      {data.content.leaderMessage ? <blockquote className="mt-8 text-xl">{data.content.leaderMessage}</blockquote> : null}
    </div>
  );
}

function SantaExperience({ data, storageKey }: Props) {
  const seeded = (data.content.participants ?? []).map((person) => person.name).join("\n");
  const [raw, setRaw] = useState(seeded);
  const [pairs, setPairs] = useState<SantaPair[] | null>(null);
  const [error, setError] = useState("");
  const [cursor, setCursor] = useState(0);
  const [shown, setShown] = useState(false);
  const wishes = new Map((data.content.participants ?? []).map((person) => [person.name, person.wish ?? ""]));
  const handleDraw = () => {
    const result = drawNames(raw.split("\n"));
    if ("error" in result) {
      setError(result.error);
      setPairs(null);
      return;
    }
    setError("");
    setPairs(result.pairs);
    setCursor(0);
    setShown(false);
    localStorage.setItem(`wp-santa-${storageKey}`, JSON.stringify(result.pairs));
  };
  const pair = pairs?.[cursor];
  return (
    <div className="mx-auto mt-8 max-w-xl">
      <p>{data.content.message}</p>
      <label className="mt-4 grid gap-2 text-sm">
        Имена, по одному в строке
        <textarea className="min-h-32 rounded-2xl border border-white/15 bg-navy px-4 py-3" value={raw} onChange={(event) => setRaw(event.target.value)} />
      </label>
      <Button className="mt-3" onClick={handleDraw}>Перемешать</Button>
      {error ? <p className="mt-3 text-gold" role="alert">{error}</p> : null}
      {pair ? (
        <div className="no-print mt-6 rounded-3xl border border-gold/30 p-5">
          <p>Сейчас очередь: {pair.giver}</p>
          {shown ? (
            <p className="mt-2 text-xl">Дарит: {pair.receiver}{wishes.get(pair.receiver) ? ` · ${wishes.get(pair.receiver)}` : ""}</p>
          ) : (
            <Button className="mt-3" onClick={() => setShown(true)}>Показать, кому дарит</Button>
          )}
          <Button
            className="mt-3"
            variant="ghost"
            onClick={() => {
              setShown(false);
              setCursor((value) => (pairs ? (value + 1) % pairs.length : 0));
            }}
          >
            Следующий человек
          </Button>
          <p className="mt-4 text-sm text-ice">Не показывайте этот экран всей компании. На печать уйдут отдельные карточки, на экране видна только одна пара.</p>
          <Button variant="quiet" onClick={() => window.print()}>Печать карточек</Button>
        </div>
      ) : null}
      {pairs ? (
        <div className="print-only">
          {pairs.map((item) => (
            <article key={item.giver} className="mb-6 border border-black p-4">
              <p>WonderPage · Тайный Санта</p>
              <p className="text-2xl">{item.giver}</p>
              <p>дарит {item.receiver}</p>
              {wishes.get(item.receiver) ? <p>{wishes.get(item.receiver)}</p> : null}
            </article>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function MarathonExperience({ data, storageKey }: Props) {
  const days = data.content.days ?? [];
  const [done, setDone] = useStoredSet(`wp-marathon-${storageKey}`);
  return (
    <div className="mx-auto mt-8 max-w-2xl">
      <p>{data.content.message}</p>
      <p className="mt-2 text-sm text-ice">Отмечено {done.length} из {days.length}. Другое устройство этого не увидит.</p>
      <ul className="mt-4 grid gap-3">
        {days.map((day) => {
          const checked = done.includes(day.id);
          return (
            <li key={day.id} className="rounded-3xl border border-white/10 p-4">
              <label className="flex items-start gap-3">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={checked}
                  onChange={() => setDone((current) => (current.includes(day.id) ? current.filter((id) => id !== day.id) : [...current, day.id]))}
                />
                <span>
                  <span className="block font-semibold">{day.title}</span>
                  <span className="block text-ice">{day.task}</span>
                  <span className="block text-sm text-gold">Награда: {day.reward}</span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function CertificateExperience({ data }: { data: GiftData }) {
  return (
    <section className="mx-auto mt-8 max-w-xl rounded-3xl border border-gold/40 p-8 text-center">
      <p className="kicker">{data.content.kicker || "Сертификат"}</p>
      <h2 className="display mt-3 text-5xl">{data.content.certificateTitle || data.content.title}</h2>
      <p className="mt-4 text-lg">{data.content.message}</p>
      {data.content.code ? <p className="mt-4 text-2xl tracking-widest text-gold">{data.content.code}</p> : null}
      <p className="mt-4 text-sm text-ice">{data.content.finalMessage}</p>
    </section>
  );
}

export function GiftExperience({ data, mediaBase, storageKey }: Props) {
  return (
    <article>
      <header className="mx-auto max-w-3xl text-center">
        {data.content.kicker ? <p className="kicker">{data.content.kicker}</p> : null}
        <h1 className="display mt-3 text-5xl leading-none sm:text-6xl">{data.content.title}</h1>
        <p className="mt-3 text-ice">
          Для {data.recipient.name}
          {data.recipient.age ? `, ${data.recipient.age}` : ""}
          {data.content.company ? ` · ${data.content.company}` : ""}
        </p>
        <SoundBar data={data} />
      </header>
      {data.template === "christmas-kids" ? <LetterExperience data={data} mediaBase={mediaBase} storageKey={storageKey} /> : null}
      {data.template === "romantic-gift" || data.template === "family-greeting" || data.template === "friends-gift" ? (
        <StoryExperience data={data} mediaBase={mediaBase} storageKey={storageKey} />
      ) : null}
      {data.template === "christmas-quest" ? <QuestExperience data={data} /> : null}
      {data.template === "advent-calendar" ? <AdventExperience data={data} mediaBase={mediaBase} storageKey={storageKey} /> : null}
      {data.template === "corporate-quiz" ? <QuizExperience data={data} mediaBase={mediaBase} storageKey={storageKey} /> : null}
      {data.template === "corporate-year-review" ? <YearExperience data={data} mediaBase={mediaBase} storageKey={storageKey} /> : null}
      {data.template === "secret-santa" ? <SantaExperience data={data} storageKey={storageKey} /> : null}
      {data.template === "team-marathon" ? <MarathonExperience data={data} storageKey={storageKey} /> : null}
      {data.template === "gift-certificate" ? <CertificateExperience data={data} /> : null}
    </article>
  );
}
