/** Lowercase words joined by hyphens. Also what keeps a name from being a path. */
const CLIP_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const MAX_LENGTH = 80

export function isClipName(name: string): boolean {
  return name.length <= MAX_LENGTH && CLIP_NAME.test(name)
}

/** "Bad squat 2.mp4" becomes "bad-squat-2", the name its truth file uses. */
export function clipNameFrom(fileName: string): string {
  const name = fileName
    .replace(/\.[^.]*$/, '')
    .normalize('NFD')
    .toLowerCase()
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, MAX_LENGTH)
    .replace(/^-|-$/g, '')
  return name || 'clip'
}
