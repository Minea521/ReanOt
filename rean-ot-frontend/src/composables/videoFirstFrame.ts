/**
 * Many engines keep the first decoded frame black at currentTime === 0.
 * Seek slightly so poster thumbnails / metadata preload show real pixels.
 */
export function nudgeVideoCurrentTime(video: HTMLVideoElement) {
  try {
    const d = video.duration;
    if (Number.isFinite(d) && d > 0 && d !== Number.POSITIVE_INFINITY) {
      video.currentTime = Math.min(0.15, Math.max(0.001, d * 0.01));
    } else {
      video.currentTime = 0.001;
    }
  } catch {
    /* ignore */
  }
}
