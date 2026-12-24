import type { GifChange } from './change.mts'
import { readPixelList } from './change/band.mts'

type GifPalette = Readonly<{
  colorList: readonly number[]
  indexPixel: (pixel: number) => number
}>

type GifRgb = readonly [number, number, number]

const paletteColorCount = 255

const channelSize = 256

function splitPixel(pixel: number): GifRgb {
  const red = pixel % channelSize
  const green = Math.floor(pixel / channelSize) % channelSize
  const blue = Math.floor(pixel / channelSize / channelSize) % channelSize
  return [red, green, blue]
}

function measureDistance(left: GifRgb, right: GifRgb): number {
  const [leftRed, leftGreen, leftBlue] = left
  const [rightRed, rightGreen, rightBlue] = right
  return Math.hypot(
    leftRed - rightRed,
    leftGreen - rightGreen,
    leftBlue - rightBlue
  )
}

function findNearest(pixel: number, colorList: readonly number[]): number {
  const rgb = splitPixel(pixel)
  const distanceList = colorList.map((color) =>
    measureDistance(rgb, splitPixel(color))
  )
  return distanceList.indexOf(Math.min(...distanceList))
}

function readPreviousList(change: GifChange): Uint32Array | undefined {
  if (change.previous === undefined) {
    return undefined
  }
  return readPixelList(change.previous, change.band)
}

function countPixel(changeList: readonly GifChange[]): Map<number, number> {
  const countMap = new Map<number, number>()
  for (const change of changeList) {
    const pixelList = readPixelList(change.image, change.band)
    const previousList = readPreviousList(change)
    for (const [position, pixel] of pixelList.entries()) {
      if (previousList?.at(position) !== pixel) {
        countMap.set(pixel, (countMap.get(pixel) ?? 0) + 1)
      }
    }
  }
  return countMap
}

function buildGifPalette(changeList: readonly GifChange[]): GifPalette {
  const countMap = countPixel(changeList)
  const colorList = [...countMap]
    .toSorted(([, leftCount], [, rightCount]) => rightCount - leftCount)
    .slice(0, paletteColorCount)
    .map(([pixel]) => pixel)
  const indexMap = new Map(
    countMap
      .keys()
      .map((pixel) => [pixel, findNearest(pixel, colorList)] as const)
  )
  return {
    colorList,
    indexPixel: (pixel) => indexMap.get(pixel) ?? findNearest(pixel, colorList),
  }
}

function writeColorTable(palette: GifPalette): number[] {
  const table = palette.colorList.map((pixel) => {
    const [red, green, blue] = splitPixel(pixel)
    return (red * channelSize + green) * channelSize + blue
  })
  return [
    ...table,
    ...Array.from({ length: channelSize - table.length }, () => 0),
  ]
}

export { type GifPalette, buildGifPalette, paletteColorCount, writeColorTable }
