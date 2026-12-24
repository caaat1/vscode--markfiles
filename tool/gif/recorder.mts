import type { Locator, Page } from 'playwright-core'

import { type GifPoint, drawCursor, drawRing } from './cursor.mts'
import type { GifFrame } from './frame.mts'
import { readGifImage } from './image.mts'
import { message } from './message.mts'

type GifMouseButton = 'left' | 'right'

type GifModifier = 'Control'

type GifClickOption = Readonly<{
  button?: GifMouseButton
  clickCount?: number
  modifier?: GifModifier
}>

type GifBox = Readonly<{
  height: number
  left: number
  top: number
  width: number
}>

const half = 0.5

const moveStepCount = 10

const moveStepMs = 40

const hoverSettleMs = 150

const chooseDwellMs = 1000

const clickDwellMs = 600

const cornerInset = 3

const clickSettleMs = 350

const clickMs = 160

const keySettleMs = 300

const typeStepMs = 90

function easeInOut(progress: number): number {
  return half - Math.cos(Math.PI * progress) * half
}

async function readBox(locator: Locator): Promise<GifBox> {
  await locator.waitFor()
  const box = (await locator.boundingBox()) ?? undefined
  if (box === undefined) {
    throw new Error(message.error.elementHidden(String(locator)))
  }
  return { height: box.height, left: box.x, top: box.y, width: box.width }
}

function readCenter(box: GifBox): GifPoint {
  return {
    left: Math.round(box.left + box.width * half),
    top: Math.round(box.top + box.height * half),
  }
}

function readCorner(box: GifBox): GifPoint {
  return {
    left: Math.round(box.left + box.width - cornerInset),
    top: Math.round(box.top + box.height - cornerInset),
  }
}

function isSamePoint(one: GifPoint, other: GifPoint): boolean {
  return one.left === other.left && one.top === other.top
}

class GifRecorder {
  readonly #frameList: GifFrame[] = []

  readonly #page: Page

  #point: GifPoint

  readonly #rest: GifPoint

  public constructor(page: Page, rest: GifPoint) {
    this.#page = page
    this.#point = rest
    this.#rest = rest
  }

  public get frameList(): readonly GifFrame[] {
    return this.#frameList
  }

  public get page(): Page {
    return this.#page
  }

  public async choose(locator: Locator): Promise<undefined> {
    await this.#hover(readCorner(await readBox(locator)), chooseDwellMs)
    await this.#clickHere({})
  }

  public async click(
    locator: Locator,
    option: GifClickOption = {}
  ): Promise<undefined> {
    await this.#hover(readCenter(await readBox(locator)), clickDwellMs)
    await this.#clickHere(option)
  }

  public async hold(delayMs: number): Promise<undefined> {
    await this.#capture(delayMs, false)
  }

  public async moveTo(target: GifPoint): Promise<undefined> {
    const from = this.#point
    for (let step = 1; step <= moveStepCount; step += 1) {
      const progress = easeInOut(step / moveStepCount)
      this.#point = {
        left: Math.round(from.left + (target.left - from.left) * progress),
        top: Math.round(from.top + (target.top - from.top) * progress),
      }
      await this.#page.mouse.move(this.#point.left, this.#point.top)
      await this.#capture(moveStepMs, false)
    }
  }

  public async moveToRest(): Promise<undefined> {
    await this.moveTo(this.#rest)
  }

  public async press(key: string, delayMs: number): Promise<undefined> {
    await this.#page.keyboard.press(key)
    await this.#page.waitForTimeout(keySettleMs)
    await this.#capture(delayMs, false)
  }

  public async type(text: string): Promise<undefined> {
    for (const character of text) {
      await this.#page.keyboard.type(character)
      await this.#capture(typeStepMs, false)
    }
  }

  async #capture(delayMs: number, isClick: boolean): Promise<undefined> {
    const image = readGifImage(await this.#page.screenshot({ scale: 'css' }))
    if (isClick) {
      drawRing(image, this.#point)
    }
    drawCursor(image, this.#point)
    this.#frameList.push({ delayMs, image })
  }

  async #clickHere(option: GifClickOption): Promise<undefined> {
    const { keyboard, mouse } = this.#page
    if (option.modifier !== undefined) {
      await keyboard.down(option.modifier)
    }
    await mouse.click(this.#point.left, this.#point.top, {
      button: option.button ?? 'left',
      clickCount: option.clickCount ?? 1,
    })
    if (option.modifier !== undefined) {
      await keyboard.up(option.modifier)
    }
    await this.#page.waitForTimeout(clickSettleMs)
    await this.#capture(clickMs, true)
  }

  async #hover(target: GifPoint, dwellMs: number): Promise<undefined> {
    if (!isSamePoint(this.#point, target)) {
      await this.moveTo(target)
    }
    await this.#page.waitForTimeout(hoverSettleMs)
    await this.#capture(dwellMs, false)
  }
}

export { GifRecorder }
