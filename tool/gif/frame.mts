import type { GifImage } from './image.mts'

type GifFrame = Readonly<{ delayMs: number; image: GifImage }>

export type { GifFrame }
