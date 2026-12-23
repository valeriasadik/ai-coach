import { clipFileSchema, truthFileSchema, type ClipFile, type TruthFile } from './clip-file'

export type JudgedClip = { clip: ClipFile; truth: TruthFile }

const FILES = import.meta.glob<unknown>('/data/private/clips/*.json', {
  eager: true,
  import: 'default',
})

function parseAll<T>(ending: string, parse: (json: unknown) => T): T[] {
  return Object.entries(FILES)
    .filter(([path]) => path.endsWith(ending))
    .map(([, json]) => parse(json))
}

/** Clips that have both their numbers and a trainer's judgement. Empty on a fresh clone. */
export function loadJudgedClips(): JudgedClip[] {
  const truths = parseAll('.truth.json', (json) => truthFileSchema.parse(json))
  const clips = parseAll('.clip.json', (json) => clipFileSchema.parse(json))

  return truths.flatMap((truth) => {
    const clip = clips.find((candidate) => candidate.clip === truth.clip)
    return clip ? [{ clip, truth }] : []
  })
}
