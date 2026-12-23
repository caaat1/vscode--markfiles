import { type GifChangeBand, findChangedBand } from './change/band.mts'
import type { GifFrame } from './frame.mts'
import type { GifImage } from './image.mts'

type GifChange = Readonly<{
  band: GifChangeBand
  delayMs: number
  image: GifImage
  previous: GifImage | undefined
}>

function readGifChangeList(frameList: readonly GifFrame[]): GifChange[] {
  const changeList: GifChange[] = []
  for (const { delayMs, image } of frameList) {
    const last = changeList.at(-1)
    const band = findChangedBand(image, last?.image)
    if (band !== undefined) {
      changeList.push({ band, delayMs, image, previous: last?.image })
    } else if (last !== undefined) {
      changeList[changeList.length - 1] = {
        ...last,
        delayMs: last.delayMs + delayMs,
      }
    }
  }
  return changeList
}

export { type GifChange, readGifChangeList }
