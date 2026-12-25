import { useEffect, useSyncExternalStore } from 'react';

/*
 * Pop-up forms draw above everything else in the app, including the small
 * incoming-call pop-up. While one is open, a call has to use its full screen or
 * the person would hear ringing with no way to answer.
 */

let open = 0;
const listeners = new Set<() => void>();
const change = (by: number) => {
  open += by;
  listeners.forEach((listener) => listener());
};

/** Call from anything that shows a React Native Modal. */
export function useCoversApp(visible: boolean): void {
  useEffect(() => {
    if (!visible) return;
    change(1);
    return () => change(-1);
  }, [visible]);
}

export function useAppCovered(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => open > 0,
    () => false
  );
}
