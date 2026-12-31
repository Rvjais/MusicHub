import { requireOptionalNativeModule, type NativeModule } from 'expo';

declare class ReelTrimModule extends NativeModule<{
  onProgress(event: { percent: number }): void;
}> {
  /** Saves the chosen part as an MP4 of at most 720p and returns its address. */
  trim(uri: string, startMs: number, endMs: number): Promise<string>;
}

/** Android only; null everywhere else. */
export const ReelTrim = requireOptionalNativeModule<ReelTrimModule>('ReelTrim');
