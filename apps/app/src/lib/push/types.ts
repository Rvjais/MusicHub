/**
 * on          reaches this device even when the app is closed
 * open-only   allowed, but only works while the app is open
 * ask         not decided yet
 * blocked     refused; only the device's own settings can change it
 * install     iPhone browser: add to the Home Screen first
 * unsupported this browser has no notifications
 */
export type PushState = 'on' | 'open-only' | 'ask' | 'blocked' | 'install' | 'unsupported';
