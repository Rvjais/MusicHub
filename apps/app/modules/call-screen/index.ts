import { requireOptionalNativeModule } from 'expo';

interface CallScreenModule {
  leaveLockScreen(): void;
  isPhoneLocked(): boolean;
  isScreenOff(): boolean;
  startRinging(callId: string, notificationId: string | null): void;
  stopRinging(callId: string | null): void;
  playSound(name: string): void;
  canShowOverLockScreen(): boolean;
  openLockScreenSettings(): void;
}

/** Android only; null everywhere else and in builds made before calling existed. */
export const CallScreen = requireOptionalNativeModule<CallScreenModule>('CallScreen');
