import { message } from '../../../src/message.ts'
import type { GifRecorder } from '../recorder.mts'
import type { GifScene } from '../scene.mts'
import {
  locateExplorerRow,
  locateMenu,
  locateMenuItem,
  locateNotificationButton,
  locateQuickInput,
} from '../workbench.mts'

const expandList = ['doc', 'src', 'cart'] as const

const prepareSettleMs = 1500

const startHoldMs = 1200

const keyHoldMs = 400

const listHoldMs = 900

const resultHoldMs = 1800

const endHoldMs = 3200

async function markSilently(
  recorder: GifRecorder,
  rowName: string,
  command: string
): Promise<undefined> {
  const { page } = recorder
  await locateExplorerRow(page, rowName).click({ button: 'right' })
  await locateMenuItem(page, command).click()
  await locateMenu(page).waitFor({ state: 'hidden' })
}

async function expandSilently(recorder: GifRecorder): Promise<undefined> {
  for (const name of expandList) {
    await locateExplorerRow(recorder.page, name).click()
  }
}

async function clearNotification(recorder: GifRecorder): Promise<undefined> {
  const { page } = recorder
  await page.keyboard.press('F1')
  await locateQuickInput(page).waitFor()
  await page.keyboard.type('clear all notifications')
  await page.keyboard.press('Enter')
  await locateQuickInput(page).waitFor({ state: 'hidden' })
}

async function prepare(recorder: GifRecorder): Promise<undefined> {
  await expandSilently(recorder)
  await markSilently(recorder, 'readme.md', 'markFilesPlus.markFile')
  await markSilently(recorder, 'cart', 'markFilesPlus.markEveryFileInFolder')
  await clearNotification(recorder)
  await recorder.page.waitForTimeout(prepareSettleMs)
}

async function runPaletteCommand(
  recorder: GifRecorder,
  query: string
): Promise<undefined> {
  await recorder.press('F1', keyHoldMs)
  await locateQuickInput(recorder.page).waitFor()
  await recorder.type(query)
  await recorder.hold(listHoldMs)
  await recorder.press('Enter', resultHoldMs)
}

async function editScopeFile(recorder: GifRecorder): Promise<undefined> {
  const { page } = recorder
  await recorder.click(locateExplorerRow(page, 'scope.txt'), { clickCount: 2 })
  await recorder.hold(resultHoldMs)
  await recorder.click(page.locator('.monaco-editor .view-lines'))
  await recorder.press('Enter', keyHoldMs)
  await recorder.type('doc/*')
  await recorder.press('Control+S', resultHoldMs)
}

async function play(recorder: GifRecorder): Promise<undefined> {
  await prepare(recorder)
  await recorder.hold(startHoldMs)
  await runPaletteCommand(recorder, 'export marked')
  await recorder.press('Enter', resultHoldMs)
  await editScopeFile(recorder)
  await runPaletteCommand(recorder, 'reload marked')
  await recorder.choose(
    locateNotificationButton(recorder.page, message.button.yes)
  )
  await recorder.moveToRest()
  await recorder.hold(endHoldMs)
}

const scopeScene: GifScene = { name: 'scope', play }

export { scopeScene }
