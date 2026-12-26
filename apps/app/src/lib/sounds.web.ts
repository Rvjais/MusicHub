export type AppSound = 'mehfil_notify' | 'mehfil_sos';

/** For pop-ups on the open page; a hidden tab gets the browser's notification. */
export function playSound(name: AppSound): void {
  if (document.visibilityState !== 'visible') return;
  // Browsers stay silent until the person has clicked something on the page.
  void new Audio(`${process.env.EXPO_BASE_URL ?? ''}/${name}.wav`).play().catch(() => {});
}
