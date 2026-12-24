export const callsSupported =
  typeof window !== 'undefined' &&
  typeof window.RTCPeerConnection !== 'undefined' &&
  Boolean(navigator.mediaDevices?.getUserMedia);

export function createPeerConnection(iceServers: RTCIceServer[]): RTCPeerConnection {
  return new RTCPeerConnection({ iceServers });
}

/** Asks for the microphone the first time. */
export function openMicrophone(): Promise<MediaStream> {
  return navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });
}

export function closeStream(stream: MediaStream): void {
  stream.getTracks().forEach((track) => track.stop());
}

let speaker: HTMLAudioElement | null = null;

export function playVoice(stream: MediaStream): void {
  speaker ??= new Audio();
  speaker.srcObject = stream;
  void speaker.play().catch(() => {});
}

export function stopVoice(): void {
  if (!speaker) return;
  speaker.pause();
  speaker.srcObject = null;
  speaker = null;
}
