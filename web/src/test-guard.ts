/**
 * FR-2.2: what a page in No audio must never hold. Every test of that rule uses this one
 * definition: a sound or video element, or anything named a caption, a subtitle, a transcript
 * or a speaker by its class or by its label.
 */
export const FORBIDDEN_IN_NO_AUDIO =
  "audio, video, track, " +
  "[class*='caption' i], [class*='subtitle' i], [class*='transcript' i], [class*='speaker' i], " +
  "[aria-label*='caption' i], [aria-label*='subtitle' i], [aria-label*='transcript' i], " +
  "[aria-label*='speaker' i]";
