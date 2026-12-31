import type { SupabaseClient } from '@supabase/supabase-js';
import { setPendingAction } from './pending';
import type { PushState } from './types';

export type { PushState } from './types';

const base = () => `${process.env.EXPO_BASE_URL ?? ''}/`;
const hasNotifications = () => typeof window !== 'undefined' && 'Notification' in window;
const hasPush = () => 'serviceWorker' in navigator && 'PushManager' in window;

/** iPhones only allow notifications for sites added to the Home Screen. */
const isIphoneBrowser = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) &&
  !window.matchMedia('(display-mode: standalone)').matches;

let endpoint: string | null = null;

/** What the server knows this browser by, once it is registered. */
export const getDeviceToken = (): string | null => endpoint;

export const getRegisterError = (): string | null => null;

/** Phones only: a browser's address is read again on every visit. */
export const onNewDeviceToken = (_changed: () => void) => () => {};

/** Lets people add MehfilAdda to their Home Screen, which iPhones require. */
export function linkWebManifest(): void {
  if (document.querySelector('link[rel="manifest"]')) return;
  for (const [rel, file] of [
    ['manifest', 'manifest.json'],
    ['apple-touch-icon', 'icon-192.png'],
  ]) {
    const link = document.createElement('link');
    link.rel = rel;
    link.href = `${base()}${file}`;
    document.head.appendChild(link);
  }
}

const toBytes = (text: string) =>
  Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

const toText = (key: ArrayBuffer | null) =>
  btoa(String.fromCharCode(...new Uint8Array(key ?? new ArrayBuffer(0))))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

export async function getPushState(): Promise<PushState> {
  if (!hasNotifications()) return isIphoneBrowser() ? 'install' : 'unsupported';
  if (Notification.permission === 'denied') return 'blocked';
  if (Notification.permission === 'default') return 'ask';
  return endpoint ? 'on' : 'open-only';
}

/** Registers this browser. Only shows the browser's question when `ask` is set. */
export async function turnOnPush(
  supabase: SupabaseClient,
  _userId: string,
  ask: boolean
): Promise<PushState> {
  if (!hasNotifications()) return getPushState();
  if (Notification.permission === 'default' && ask) await Notification.requestPermission();
  if (Notification.permission !== 'granted' || !hasPush()) return getPushState();

  try {
    await navigator.serviceWorker.register(`${base()}sw.js`, { scope: base() });
    const worker = await navigator.serviceWorker.ready;
    const { data } = await supabase.functions.invoke('notify', { body: { event: 'config' } });
    const key = (data as { vapidPublicKey?: string } | null)?.vapidPublicKey;
    if (!key) return getPushState();

    let subscription = await worker.pushManager.getSubscription();
    if (subscription && toText(subscription.options.applicationServerKey) !== key) {
      await subscription.unsubscribe();
      subscription = null;
    }
    subscription ??= await worker.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: toBytes(key),
    });
    const { error } = await supabase.rpc('register_push_device', {
      p_kind: 'web',
      p_token: subscription.endpoint,
      p_p256dh: toText(subscription.getKey('p256dh')),
      p_auth: toText(subscription.getKey('auth')),
    });
    if (!error) endpoint = subscription.endpoint;
  } catch (err) {
    console.warn('Notifications only work while the app is open', err);
  }
  return getPushState();
}

export async function forgetDevice(): Promise<void> {
  endpoint = null;
}

/** Signing out: this browser must stop getting the account's notifications. */
export async function turnOffPush(supabase: SupabaseClient, _userId: string): Promise<void> {
  if (!endpoint) return;
  await supabase.rpc('remove_push_device', { p_token: endpoint });
  endpoint = null;
}

export function listenForNotificationTaps(): () => void {
  if (!('serviceWorker' in navigator)) return () => {};
  const onMessage = (event: MessageEvent) => {
    const data = event.data as { type?: string; url?: string } | null;
    if (data?.type === 'open' && data.url) void setPendingAction({ kind: 'open', url: data.url });
  };
  navigator.serviceWorker.addEventListener('message', onMessage);
  return () => navigator.serviceWorker.removeEventListener('message', onMessage);
}

/** Web pages can't open browser settings; the text next to the button explains. */
export function openNotificationSettings(): void {}

export interface RingingFix {
  id: string;
  label: string;
  closedApp?: boolean;
  open: () => void;
}

export async function getRingingFixes(): Promise<RingingFix[]> {
  return [];
}

export function leaveLockScreen(): void {}

export function isPhoneLocked(): boolean {
  return false;
}

export function isScreenOff(): boolean {
  return false;
}
