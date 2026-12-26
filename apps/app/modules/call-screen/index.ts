import { requireOptionalNativeModule } from 'expo';

interface CallScreenModule {
  leaveLockScreen(): void;
  isPhoneLocked(): boolean;
  playSound(name: string): void;
  canShowOverLockScreen(): boolean;
  openLockScreenSettings(): void;
}

/** Android only; null everywhere else and in builds made before calling existed. */
export const CallScreen = requireOptionalNativeModule<CallScreenModule>('CallScreen');
