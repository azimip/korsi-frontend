let context: AudioContext | undefined;

/** Browsers only allow sound after a tap, so call this from a click handler. */
export function unlockSound() {
  if (typeof AudioContext === "undefined") return;
  context ??= new AudioContext();
  void context.resume();
}

function beep(from: number, seconds: number, volume: number, to = from) {
  if (!context) return;
  const start = context.currentTime;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = "triangle";
  oscillator.frequency.setValueAtTime(from, start);
  oscillator.frequency.exponentialRampToValueAtTime(to, start + seconds);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + seconds);
}

export const playTick = () => beep(880, 0.08, 0.2);

export const playCorrect = () => beep(1320, 0.18, 0.25);

export const playFoul = () => beep(300, 0.4, 0.4, 120);

export function playTimeUp() {
  beep(196, 0.9, 0.5);
  navigator.vibrate?.([200, 100, 200]);
}

export function playBoom() {
  beep(220, 1.2, 0.9, 30);
  beep(90, 1.4, 0.9, 25);
  navigator.vibrate?.([500]);
}
