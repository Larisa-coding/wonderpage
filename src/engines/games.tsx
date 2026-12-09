import { useEffect, useMemo, useRef, useState } from "react";
import type { QuizQuestion } from "../../shared/gift";
import { checkQuestAnswer } from "../../shared/quest";
import { Button } from "../components/ui";

function shuffle<T>(items: T[]): T[] {
  const next = [...items];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    const current = next[index];
    next[index] = next[swap] as T;
    next[swap] = current as T;
  }
  return next;
}

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handleChange = () => setReduced(media.matches);
    handleChange();
    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, []);
  return reduced;
}

const pairs = [
  { id: "snow", emoji: "❄️", label: "снежинка" },
  { id: "tree", emoji: "🎄", label: "ёлка" },
  { id: "gift", emoji: "🎁", label: "подарок" },
  { id: "star", emoji: "⭐", label: "звезда" },
  { id: "bell", emoji: "🔔", label: "колокольчик" },
  { id: "deer", emoji: "🦌", label: "олень" },
];

export function MemoryMatch({ onComplete }: { onComplete: (score: number) => void }) {
  const deck = useMemo(() => shuffle(pairs.flatMap((pair) => [{ ...pair, key: `${pair.id}-a` }, { ...pair, key: `${pair.id}-b` }])), []);
  const [open, setOpen] = useState<string[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const lock = useRef(false);
  const done = useRef(false);

  const handleFlip = (key: string, pairId: string) => {
    if (lock.current || matched.includes(pairId) || open.includes(key)) return;
    const next = [...open, key];
    setOpen(next);
    if (next.length < 2) return;
    setMoves((value) => value + 1);
    const [firstKey, secondKey] = next;
    const first = deck.find((card) => card.key === firstKey);
    const second = deck.find((card) => card.key === secondKey);
    if (first && second && first.id === second.id) {
      const nextMatched = [...matched, first.id];
      setMatched(nextMatched);
      setOpen([]);
      if (nextMatched.length === pairs.length && !done.current) {
        done.current = true;
        onComplete(moves + 1);
      }
      return;
    }
    lock.current = true;
    window.setTimeout(() => {
      setOpen([]);
      lock.current = false;
    }, 700);
  };

  return (
    <div>
      <p className="text-sm text-ice">Найди пары. Ходов: {moves}</p>
      <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
        {deck.map((card) => {
          const shown = open.includes(card.key) || matched.includes(card.id);
          return (
            <button
              key={card.key}
              type="button"
              aria-label={shown ? card.label : "Закрытая карточка"}
              className={`grid h-20 place-items-center rounded-2xl border text-3xl sm:h-24 ${matched.includes(card.id) ? "border-gold bg-gold/15" : "border-white/10 bg-deep"}`}
              onClick={() => handleFlip(card.key, card.id)}
            >
              {shown ? card.emoji : <span className="text-gold/70" aria-hidden="true">❄</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function SnowCatch({ onComplete }: { onComplete: (score: number) => void }) {
  const reduced = useReducedMotion();
  const [running, setRunning] = useState(false);
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(20);
  const [flakes, setFlakes] = useState<{ id: number; x: number }[]>([]);
  const scoreRef = useRef(0);
  const done = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!running || reduced) return;
    const timer = window.setInterval(() => {
      setLeft((value) => {
        if (value <= 1) {
          window.clearInterval(timer);
          if (!done.current) {
            done.current = true;
            onCompleteRef.current(scoreRef.current);
          }
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    const spawn = window.setInterval(() => {
      setFlakes((current) => [...current.slice(-5), { id: Date.now() + Math.random(), x: 8 + Math.random() * 80 }]);
    }, 700);
    return () => {
      window.clearInterval(timer);
      window.clearInterval(spawn);
    };
  }, [reduced, running]);

  if (reduced) {
    const targets = [0, 1, 2, 3, 4, 5, 6, 7];
    return (
      <div>
        <p className="text-sm text-ice">Нажми все снежинки. Они стоят на месте.</p>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {targets.map((id) => (
            <button
              key={id}
              type="button"
              className="h-14 rounded-2xl bg-deep text-xl"
              onClick={() => {
                setScore((value) => {
                  const next = value + 1;
                  if (next >= targets.length && !done.current) {
                    done.current = true;
                    onComplete(next);
                  }
                  return next;
                });
              }}
            >
              ❄️
            </button>
          ))}
        </div>
        <p className="mt-2 text-ice">Счёт: {score}</p>
      </div>
    );
  }

  return (
    <div>
      <p className="text-sm text-ice">Лови снежинки. Осталось {left} с. Счёт: {score}</p>
      {!running ? (
        <Button className="mt-3" onClick={() => setRunning(true)}>
          Начать
        </Button>
      ) : (
        <div className="relative mt-3 h-56 overflow-hidden rounded-3xl border border-white/10">
          {flakes.map((flake) => (
            <button
              key={flake.id}
              type="button"
              className="snow-flake absolute top-2 text-3xl"
              style={{ left: `${flake.x}%`, animationDuration: `${2.4 + (flake.x % 7) * 0.18}s` }}
              aria-label="Снежинка"
              onClick={() => {
                scoreRef.current += 1;
                setScore(scoreRef.current);
                setFlakes((current) => current.filter((item) => item.id !== flake.id));
              }}
              onAnimationEnd={() => setFlakes((current) => current.filter((item) => item.id !== flake.id))}
            >
              ❄️
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function RiddleGame({ questions, onComplete }: { questions: QuizQuestion[]; onComplete: (score: number) => void }) {
  const [index, setIndex] = useState(0);
  const [hint, setHint] = useState("");
  const [score, setScore] = useState(0);
  const question = questions[index];
  if (!question) return <p className="text-ice">Загадки закончились. Счёт: {score}</p>;
  return (
    <fieldset className="grid gap-3">
      <legend className="text-lg">{question.prompt}</legend>
      {question.choices.map((choice) => (
        <button
          key={choice.id}
          type="button"
          className="rounded-2xl border border-white/10 px-4 py-3 text-left hover:border-gold/50"
          onClick={() => {
            if (choice.id === question.answerId) {
              const nextScore = score + 1;
              setScore(nextScore);
              setHint("");
              if (index + 1 >= questions.length) onComplete(nextScore);
              else setIndex((value) => value + 1);
              return;
            }
            setHint(question.explanation || "Почти. Попробуй другой ответ.");
          }}
        >
          {choice.label}
        </button>
      ))}
      {hint ? <p role="alert" className="text-gold">{hint}</p> : null}
    </fieldset>
  );
}

export function ChoiceQuiz({ questions }: { questions: QuizQuestion[] }) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const question = questions[index];
  if (!questions.length) return null;
  if (!question) {
    return (
      <div className="scene-in">
        <p className="display text-4xl">{score} из {questions.length}</p>
        <p className="mt-2 text-ice">{score === questions.length ? "Ты помнишь всё." : "Часть ответов разошлась — и это тоже мило."}</p>
        <Button className="mt-4" variant="ghost" onClick={() => { setIndex(0); setPicked(null); setScore(0); }}>
          Пройти ещё раз
        </Button>
      </div>
    );
  }
  const correct = question.choices.find((choice) => choice.id === question.answerId);
  return (
    <div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
        <div className="h-full bg-gold" style={{ width: `${(index / questions.length) * 100}%` }} />
      </div>
      <p className="mt-3 text-sm text-gold">Вопрос {index + 1} из {questions.length} · счёт {score}</p>
      <h3 className="mt-2 text-xl">{question.prompt}</h3>
      <div className="mt-3 grid gap-2">
        {question.choices.map((choice) => {
          const marked = picked !== null && choice.id === question.answerId;
          const missed = picked === choice.id && choice.id !== question.answerId;
          return (
            <button
              key={choice.id}
              type="button"
              disabled={picked !== null}
              className={`rounded-2xl border px-4 py-3 text-left disabled:opacity-90 ${marked ? "border-gold bg-gold/15" : missed ? "border-white/20 opacity-60" : "border-white/10 hover:border-gold/50"}`}
              onClick={() => {
                setPicked(choice.id);
                if (choice.id === question.answerId && question.scored !== false) setScore((value) => value + 1);
              }}
            >
              {choice.label}
            </button>
          );
        })}
      </div>
      {picked ? (
        <div className="mt-3" role="status">
          <p>{picked === question.answerId ? "Верно." : `Верный ответ: ${correct?.label ?? ""}`}</p>
          {question.explanation ? <p className="text-ice">{question.explanation}</p> : null}
          <Button className="mt-3" onClick={() => { setPicked(null); setIndex((value) => value + 1); }}>
            Дальше
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export function CodeAnswer({ expected, hint, onSuccess }: { expected: string; hint: string; onSuccess: () => void }) {
  const [value, setValue] = useState("");
  const [message, setMessage] = useState("");
  const handleCheck = () => {
    if (checkQuestAnswer("code", expected, value)) onSuccess();
    else setMessage(hint);
  };
  return (
    <div className="grid gap-3">
      <input className="rounded-2xl border border-white/15 bg-navy px-4 py-3" value={value} aria-label="Тайное слово" onChange={(event) => setValue(event.target.value)} />
      <Button onClick={handleCheck}>Проверить</Button>
      {message ? <p role="alert" className="text-gold">{message}</p> : null}
    </div>
  );
}
