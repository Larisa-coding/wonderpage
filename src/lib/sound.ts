const beat = 0.28;
const song: Array<[number, number]> = [
  [659.25, 1], [659.25, 1], [659.25, 2],
  [659.25, 1], [659.25, 1], [659.25, 2],
  [659.25, 1], [783.99, 1], [523.25, 1.5], [587.33, 0.5], [659.25, 3],
  [698.46, 1], [698.46, 1], [698.46, 1.5], [698.46, 0.5],
  [698.46, 1], [659.25, 1], [659.25, 1], [659.25, 0.5], [659.25, 0.5],
  [659.25, 1], [587.33, 1], [587.33, 1], [659.25, 1], [587.33, 2], [783.99, 2],
];

let audio: AudioContext | null = null;
let master: GainNode | null = null;
let timer = 0;
let cursor = 0;
let playing = false;
const listeners = new Set<(value: boolean) => void>();

function notify() {
  listeners.forEach((listener) => listener(playing));
}

function output() {
  const context = audio ?? new AudioContext();
  audio = context;
  if (!master) {
    master = context.createGain();
    master.gain.value = 0.045;
    master.connect(context.destination);
  }
  return context;
}

function bell(frequency: number, when: number, duration: number) {
  const context = output();
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  oscillator.type = "triangle";
  oscillator.frequency.setValueAtTime(frequency, when);
  envelope.gain.setValueAtTime(0.0001, when);
  envelope.gain.exponentialRampToValueAtTime(0.8, when + 0.02);
  envelope.gain.exponentialRampToValueAtTime(0.0001, when + duration);
  oscillator.connect(envelope);
  envelope.connect(master!);
  oscillator.start(when);
  oscillator.stop(when + duration + 0.04);
}

function scheduleNext() {
  const context = output();
  const [frequency, beats] = song[cursor % song.length]!;
  const duration = beats * beat;
  bell(frequency, context.currentTime, Math.max(0.12, duration * 0.86));
  cursor += 1;
  timer = window.setTimeout(scheduleNext, duration * 1000);
}

export function carolsPlaying() {
  return playing;
}

export function subscribeCarols(listener: (value: boolean) => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function setCarols(next: boolean) {
  if (next === playing) return;
  if (next) {
    const context = output();
    if (context.state === "suspended") await context.resume();
    window.clearTimeout(timer);
    playing = true;
    cursor = 0;
    scheduleNext();
  } else {
    playing = false;
    window.clearTimeout(timer);
  }
  notify();
}

export async function playJingle() {
  const context = output();
  if (context.state === "suspended") await context.resume();
  let at = context.currentTime + 0.02;
  for (const [frequency, beats] of song) {
    const duration = beats * beat;
    bell(frequency, at, Math.max(0.12, duration * 0.86));
    at += duration;
  }
}

export function canSpeak(): boolean {
  return "speechSynthesis" in window;
}

export function speak(text: string): void {
  if (!canSpeak()) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text.slice(0, 700));
  utter.lang = "ru-RU";
  utter.rate = 0.95;
  window.speechSynthesis.speak(utter);
}

export function stopSpeak(): void {
  if (canSpeak()) window.speechSynthesis.cancel();
}
