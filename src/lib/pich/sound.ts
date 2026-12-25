let context: AudioContext | undefined;

/** Browsers only allow sound after a tap, so call this from a click handler. */
export function unlockSound() {
  if (typeof AudioContext === "undefined") return;
  context ??= new AudioContext();
  void context.resume();
}

function beep(frequency: number, seconds: number, volume: number) {
  if (!context) return;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = "triangle";
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + seconds);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + seconds);
}

export const playTick = () => beep(880, 0.08, 0.2);

export const playCorrect = () => beep(1320, 0.18, 0.25);

export function playTimeUp() {
  beep(196, 0.9, 0.5);
  navigator.vibrate?.([200, 100, 200]);
}
