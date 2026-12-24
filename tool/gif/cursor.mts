import { type GifImage, rgbaChannelCount } from './image.mts'

type GifPoint = Readonly<{ left: number; top: number }>

type GifColor = readonly [number, number, number]

const cursorRowList = [
  'X',
  'XX',
  'X.X',
  'X..X',
  'X...X',
  'X....X',
  'X.....X',
  'X......X',
  'X.......X',
  'X........X',
  'X.........X',
  'X......XXXXX',
  'X...X..X',
  'X..XX..X',
  'X.X  X..X',
  'XX   X..X',
  'X     X..X',
  '      X..X',
  '       XX',
] as const

const cursorEdge = 'X'

const cursorFill = '.'

const channelMax = 255

const black: GifColor = [0, 0, 0]

const white: GifColor = [channelMax, channelMax, channelMax]

const ringRed = 0x9c

const ringGreen = 0xc8

const ringBlue = 0xeb

const ringColor: GifColor = [ringRed, ringGreen, ringBlue]

const ringRadius = 11

const ringThickness = 2

function isInside(image: GifImage, point: GifPoint): boolean {
  return (
    point.left >= 0 &&
    point.top >= 0 &&
    point.left < image.width &&
    point.top < image.height
  )
}

function paint(image: GifImage, point: GifPoint, color: GifColor): void {
  if (isInside(image, point)) {
    image.rgba.set(
      color,
      (point.top * image.width + point.left) * rgbaChannelCount
    )
  }
}

function readCursorColor(mark: string | undefined): GifColor | undefined {
  if (mark === cursorEdge) {
    return black
  }
  if (mark === cursorFill) {
    return white
  }
  return undefined
}

function drawCursor(image: GifImage, point: GifPoint): void {
  for (const [row, text] of cursorRowList.entries()) {
    for (let column = 0; column < text.length; column += 1) {
      const color = readCursorColor(text.at(column))
      if (color !== undefined) {
        paint(image, { left: point.left + column, top: point.top + row }, color)
      }
    }
  }
}

function isOnRing(rowOffset: number, columnOffset: number): boolean {
  const distance = Math.hypot(rowOffset, columnOffset)
  return distance <= ringRadius && distance > ringRadius - ringThickness
}

function drawRing(image: GifImage, point: GifPoint): void {
  for (let rowOffset = -ringRadius; rowOffset <= ringRadius; rowOffset += 1) {
    for (
      let columnOffset = -ringRadius;
      columnOffset <= ringRadius;
      columnOffset += 1
    ) {
      if (isOnRing(rowOffset, columnOffset)) {
        paint(
          image,
          { left: point.left + columnOffset, top: point.top + rowOffset },
          ringColor
        )
      }
    }
  }
}

export { type GifPoint, drawCursor, drawRing }
