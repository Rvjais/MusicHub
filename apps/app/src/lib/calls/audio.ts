import InCallManager from 'react-native-incall-manager';
import { CallScreen } from '../../../modules/call-screen';

/** Phones can switch between the earpiece and the loudspeaker. */
export const canSwitchSpeaker = true;

/** With the app on screen. Closed, it rings from push/callAlerts.ts, and goes on here. */
export function startRingtone(callId: string): void {
  CallScreen?.startRinging(callId, null);
}

export function stopRingtone(): void {
  CallScreen?.stopRinging(null);
}

/** The "it's ringing" tone the caller hears. */
export function startRingback(): void {
  InCallManager.start({ media: 'audio', ringback: '_DTMF_' });
}

export function stopRingback(): void {
  InCallManager.stopRingback();
}

/** Routes sound to the earpiece and turns the screen off against the ear. */
export function startCallAudio(): void {
  InCallManager.start({ media: 'audio' });
}

export function stopCallAudio(): void {
  stopRingtone();
  InCallManager.stopRingback();
  InCallManager.stop();
}

export function setLoudspeaker(on: boolean): void {
  InCallManager.setForceSpeakerphoneOn(on);
}
