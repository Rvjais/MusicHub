export const MAX_REEL_SECONDS = 60;
export const MIN_REEL_SECONDS = 1;

/** The part of a video that becomes the reel, in seconds. */
export interface Part {
  start: number;
  end: number;
}

const clamp = (value: number, low: number, high: number) =>
  Math.min(Math.max(value, low), Math.max(low, high));

export const firstPart = (duration: number): Part => ({
  start: 0,
  end: Math.min(duration, MAX_REEL_SECONDS),
});

/** Moves the beginning. The end follows when the reel would get longer than a minute. */
export function moveStart(part: Part, to: number): Part {
  const start = clamp(to, 0, part.end - MIN_REEL_SECONDS);
  return { start, end: Math.min(part.end, start + MAX_REEL_SECONDS) };
}

/** Moves the end. The beginning follows when the reel would get longer than a minute. */
export function moveEnd(part: Part, to: number, duration: number): Part {
  const end = clamp(to, part.start + MIN_REEL_SECONDS, duration);
  return { start: Math.max(part.start, end - MAX_REEL_SECONDS), end };
}

/** Moves the whole part without changing its length. */
export function movePart(part: Part, by: number, duration: number): Part {
  const length = part.end - part.start;
  const start = clamp(part.start + by, 0, duration - length);
  return { start, end: start + length };
}
