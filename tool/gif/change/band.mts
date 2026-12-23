import { type GifImage, rgbaChannelCount } from '../image.mts'

type GifChangeBand = Readonly<{ height: number; top: number }>

function readRow(image: GifImage, row: number): Uint8Array {
  const rowByteCount = image.width * rgbaChannelCount
  return image.rgba.subarray(row * rowByteCount, (row + 1) * rowByteCount)
}

function isSameRow(image: GifImage, previous: GifImage, row: number): boolean {
  return Buffer.compare(readRow(image, row), readRow(previous, row)) === 0
}

function findTop(image: GifImage, previous: GifImage): number {
  let top = 0
  while (top < image.height && isSameRow(image, previous, top)) {
    top += 1
  }
  return top
}

function findBottom(image: GifImage, previous: GifImage, top: number): number {
  let { height: bottom } = image
  while (bottom > top && isSameRow(image, previous, bottom - 1)) {
    bottom -= 1
  }
  return bottom
}

function findChangedBand(
  image: GifImage,
  previous: GifImage | undefined
): GifChangeBand | undefined {
  if (previous === undefined) {
    return { height: image.height, top: 0 }
  }
  const top = findTop(image, previous)
  if (top === image.height) {
    return undefined
  }
  return { height: findBottom(image, previous, top) - top, top }
}

function readPixelList(image: GifImage, band: GifChangeBand): Uint32Array {
  return new Uint32Array(
    image.rgba.buffer,
    image.rgba.byteOffset + band.top * image.width * rgbaChannelCount,
    band.height * image.width
  )
}

export { type GifChangeBand, findChangedBand, readPixelList }
