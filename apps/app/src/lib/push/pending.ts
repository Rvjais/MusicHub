import AsyncStorage from '@react-native-async-storage/async-storage';

/** What the person chose on a notification, waiting for the app to act on it. */
export type PendingAction =
  | { kind: 'answer'; callId: string }
  | { kind: 'open'; url: string };

const KEY = 'mehfiladda-pending-action';
const listeners = new Set<() => void>();

/** Saved as well as announced: the app may still be starting up. */
export async function setPendingAction(action: PendingAction): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify({ ...action, at: Date.now() }));
  listeners.forEach((listener) => listener());
}

export async function takePendingAction(): Promise<PendingAction | null> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return null;
  await AsyncStorage.removeItem(KEY);
  try {
    const action = JSON.parse(raw) as PendingAction & { at: number };
    return Date.now() - action.at < 60_000 ? action : null;
  } catch {
    return null;
  }
}

export function onPendingAction(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
