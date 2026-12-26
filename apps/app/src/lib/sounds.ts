import { CallScreen } from '../../modules/call-screen';

export type AppSound = 'mehfil_notify' | 'mehfil_sos';

/** For pop-ups inside the app. Follows the phone's silent mode and volume. */
export function playSound(name: AppSound): void {
  CallScreen?.playSound(name);
}
