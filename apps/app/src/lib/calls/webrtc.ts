import {
  RTCPeerConnection as NativePeerConnection,
  mediaDevices,
} from 'react-native-webrtc';

// react-native-webrtc follows the browser API, so the rest of the app is written
// against the standard browser types.

export const callsSupported = true;

export function createPeerConnection(iceServers: RTCIceServer[]): RTCPeerConnection {
  return new NativePeerConnection({
    iceServers,
  } as ConstructorParameters<typeof NativePeerConnection>[0]) as unknown as RTCPeerConnection;
}

/** Asks for the microphone the first time. */
export async function openMicrophone(): Promise<MediaStream> {
  return (await mediaDevices.getUserMedia({
    audio: true,
    video: false,
  })) as unknown as MediaStream;
}

export function closeStream(stream: MediaStream): void {
  stream.getTracks().forEach((track) => track.stop());
  (stream as unknown as { release?: () => void }).release?.();
}

/** Phones play the other person's voice by themselves. */
export function playVoice(_stream: MediaStream): void {}
export function stopVoice(): void {}
