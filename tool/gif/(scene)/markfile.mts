import { message } from '../../../src/message.ts'
import type { GifRecorder } from '../recorder.mts'
import type { GifScene } from '../scene.mts'
import {
  locateDialogButton,
  locateExplorerRow,
  locateMenuItem,
} from '../workbench.mts'

const expandList = ['doc', 'src', 'cart', 'util'] as const

const startHoldMs = 1200

const menuHoldMs = 900

const resultHoldMs = 1600

const endHoldMs = 3200

async function runMenuCommand(
  recorder: GifRecorder,
  rowName: string,
  command: string
): Promise<undefined> {
  const { page } = recorder
  await recorder.click(locateExplorerRow(page, rowName), { button: 'right' })
  await recorder.hold(menuHoldMs)
  await recorder.click(locateMenuItem(page, command))
  await recorder.hold(resultHoldMs)
}

async function expandFolder(recorder: GifRecorder): Promise<undefined> {
  for (const name of expandList) {
    await locateExplorerRow(recorder.page, name).click()
  }
}

async function markSelection(recorder: GifRecorder): Promise<undefined> {
  const { page } = recorder
  await recorder.click(locateExplorerRow(page, 'guide.md'))
  await recorder.click(locateExplorerRow(page, 'util'), {
    modifierList: ['Control'],
  })
  await runMenuCommand(recorder, 'util', 'markFilesPlus.markSelection')
}

async function unmarkRecursively(recorder: GifRecorder): Promise<undefined> {
  await recorder.click(locateExplorerRow(recorder.page, 'src'), {
    button: 'right',
  })
  await recorder.hold(menuHoldMs)
  await recorder.click(
    locateMenuItem(
      recorder.page,
      'markFilesPlus.unmarkEveryFileInFolderRecursively'
    )
  )
  await recorder.hold(menuHoldMs)
  await recorder.click(
    locateDialogButton(recorder.page, message.button.unmarkAll)
  )
}

async function play(recorder: GifRecorder): Promise<undefined> {
  await expandFolder(recorder)
  await recorder.hold(startHoldMs)
  await runMenuCommand(recorder, 'readme.md', 'markFilesPlus.markFile')
  await runMenuCommand(recorder, 'cart', 'markFilesPlus.markEveryFileInFolder')
  await markSelection(recorder)
  await unmarkRecursively(recorder)
  await recorder.moveToRest()
  await recorder.hold(endHoldMs)
}

const markfileScene: GifScene = { name: 'markfile', play }

export { markfileScene }
