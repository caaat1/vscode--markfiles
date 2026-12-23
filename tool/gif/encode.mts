import { type FrameOptions, GifWriter } from 'omggif'

import { type GifChange, readGifChangeList } from './change.mts'
import { readPixelList } from './change/band.mts'
import type { GifFrame } from './frame.mts'
import {
  type GifPalette,
  buildGifPalette,
  indexPixel,
  paletteColorCount,
  writeColorTable,
} from './palette.mts'

type GifEncoding = Readonly<{ byteList: Uint8Array; frameCount: number }>

type GifCanvas = Readonly<{
  index: Uint8Array
  palette: GifPalette
  writer: GifWriter
}>

const transparentIndex = paletteColorCount

const disposeKeep = 1

const msPerDelayUnit = 10

const codeByteBound = 2

const frameByteMargin = 1024

function indexChange(change: GifChange, palette: GifPalette): Uint8Array {
  return Uint8Array.from(readPixelList(change.image, change.band), (pixel) =>
    indexPixel(palette, pixel)
  )
}

function maskUnchanged(index: Uint8Array, previous: Uint8Array): Uint8Array {
  return index.map((value, pixel) => {
    if (value === previous.at(pixel)) {
      return transparentIndex
    }
    return value
  })
}

function readFramePixel(
  change: GifChange,
  index: Uint8Array,
  previous: Uint8Array
): Uint8Array {
  if (change.previous === undefined) {
    return index
  }
  return maskUnchanged(index, previous)
}

function readFrameOption(change: GifChange): FrameOptions {
  const delay = Math.round(change.delayMs / msPerDelayUnit)
  if (change.previous === undefined) {
    return { delay, disposal: disposeKeep }
  }
  return { delay, disposal: disposeKeep, transparent: transparentIndex }
}

function writeChange(canvas: GifCanvas, change: GifChange): void {
  const { band, image } = change
  const index = indexChange(change, canvas.palette)
  const offset = band.top * image.width
  const canvasBand = canvas.index.subarray(offset, offset + index.length)
  const pixelList = readFramePixel(change, index, canvasBand)
  canvasBand.set(index)
  canvas.writer.addFrame(
    0,
    band.top,
    image.width,
    band.height,
    [...pixelList],
    readFrameOption(change)
  )
}

function measureByteBound(changeList: readonly GifChange[]): number {
  let byteCount = 0
  for (const { band, image } of changeList) {
    byteCount += band.height * image.width * codeByteBound + frameByteMargin
  }
  return byteCount
}

function writeChangeList(
  canvas: GifCanvas,
  changeList: readonly GifChange[]
): void {
  for (const change of changeList) {
    writeChange(canvas, change)
  }
}

function encodeGif(frameList: readonly GifFrame[]): GifEncoding {
  const changeList = readGifChangeList(frameList)
  const [first] = changeList
  if (first === undefined) {
    return { byteList: new Uint8Array(), frameCount: 0 }
  }
  const {
    image: { height, width },
  } = first
  const palette = buildGifPalette(changeList)
  const byteList = new Uint8Array(measureByteBound(changeList))
  const writer = new GifWriter(byteList, width, height, {
    loop: 0,
    palette: writeColorTable(palette),
  })
  writeChangeList(
    { index: new Uint8Array(width * height), palette, writer },
    changeList
  )
  return {
    byteList: byteList.subarray(0, writer.end()),
    frameCount: changeList.length,
  }
}

export { encodeGif }
