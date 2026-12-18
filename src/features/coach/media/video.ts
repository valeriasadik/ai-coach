/**
 * Move the video to a given time and wait until that frame is really there.
 *
 * Setting `currentTime` does not make the frame available synchronously. Without
 * waiting for `seeked` you analyse whichever frame was showing before, and the
 * numbers still look plausible - which is worse than a crash, because nothing
 * tells you the data is wrong.
 *
 * The timeout is a safety net: a seek that never completes would otherwise
 * leave the caller awaiting for ever.
 */
export function seekTo(video: HTMLVideoElement, time: number, timeoutMs = 3000): Promise<void> {
  return new Promise((resolve) => {
    let settled = false

    const finish = () => {
      if (settled) return
      settled = true
      video.removeEventListener('seeked', finish)
      clearTimeout(timer)
      resolve()
    }

    const timer = setTimeout(finish, timeoutMs)
    video.addEventListener('seeked', finish, { once: true })
    video.currentTime = time
  })
}

/** True once the video knows its own duration and has a decoded frame. */
export function isReadyToAnalyse(video: HTMLVideoElement): boolean {
  return Number.isFinite(video.duration) && video.duration > 0 && video.readyState >= 2
}
