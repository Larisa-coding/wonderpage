export async function playJingle(): Promise<void> {
  const ctx = new AudioContext();
  const master = ctx.createGain();
  master.gain.value = 0.045;
  master.connect(ctx.destination);
  [392, 494, 587, 494, 659].forEach((freq, index) => {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq;
    osc.connect(master);
    const start = ctx.currentTime + index * 0.18;
    osc.start(start);
    osc.stop(start + 0.16);
  });
  window.setTimeout(() => void ctx.close(), 1400);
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
