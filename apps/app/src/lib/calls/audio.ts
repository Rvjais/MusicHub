import InCallManager from 'react-native-incall-manager';

/** Phones can switch between the earpiece and the loudspeaker. */
export const canSwitchSpeaker = true;

export function startRingtone(): void {
  InCallManager.startRingtone('_DEFAULT_', [0, 800, 700], 'default', 45);
}

export function stopRingtone(): void {
  InCallManager.stopRingtone();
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
  InCallManager.stopRingtone();
  InCallManager.stopRingback();
  InCallManager.stop();
}

export function setLoudspeaker(on: boolean): void {
  InCallManager.setForceSpeakerphoneOn(on);
}
