// Browsers use whichever speaker or headset the computer is set to.
export const canSwitchSpeaker = false;

let ringtone: HTMLAudioElement | null = null;
let ringback: AudioContext | null = null;

export function startRingtone(_callId: string): void {
  stopRingtone();
  ringtone = new Audio(`${process.env.EXPO_BASE_URL ?? ''}/ringtone.wav`);
  ringtone.loop = true;
  // Browsers stay silent until the person has clicked something on the page.
  void ringtone.play().catch(() => {});
}

export function stopRingtone(): void {
  ringtone?.pause();
  ringtone = null;
}

/** The "it's ringing" tone the caller hears: one second on, three off. */
export function startRingback(): void {
  stopRingback();
  const ctx = new AudioContext();
  const tone = ctx.createOscillator();
  const volume = ctx.createGain();
  tone.frequency.value = 425;
  volume.gain.value = 0;
  for (let i = 0; i < 15; i++) {
    const at = ctx.currentTime + 0.3 + i * 4;
    volume.gain.setTargetAtTime(0.08, at, 0.02);
    volume.gain.setTargetAtTime(0, at + 1, 0.02);
  }
  tone.connect(volume).connect(ctx.destination);
  tone.start();
  ringback = ctx;
}

export function stopRingback(): void {
  void ringback?.close();
  ringback = null;
}

export function startCallAudio(): void {}

export function stopCallAudio(): void {
  stopRingtone();
  stopRingback();
}

export function setLoudspeaker(_on: boolean): void {}
