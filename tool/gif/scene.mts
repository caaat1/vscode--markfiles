import type { GifRecorder } from './recorder.mts'

type GifScene = Readonly<{
  name: string
  play: (recorder: GifRecorder) => Promise<undefined>
}>

export type { GifScene }
