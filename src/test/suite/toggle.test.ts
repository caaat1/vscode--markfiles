import { deepStrictEqual } from 'node:assert/strict'

import { commands, window } from 'vscode'

import { useTestHarness } from '../harness.ts'

suite('Mark/Unmark current file', () => {
  const harness = useTestHarness()

  teardown(async () => {
    await commands.executeCommand('workbench.action.closeAllEditors')
  })

  test("Mark/Unmark current file flips the file of the tab it is given, not the active editor's", async () => {
    await window.showTextDocument(harness.uriOf('src/a.txt'))
    await commands.executeCommand(
      'markFilesPlus.markUnmarkActiveFile',
      harness.uriOf('other/e.txt')
    )
    deepStrictEqual(harness.readMarkList(), ['other/e.txt'])
  })

  test("Mark/Unmark current file without a tab flips the active editor's file", async () => {
    await window.showTextDocument(harness.uriOf('src/a.txt'))
    await commands.executeCommand('markFilesPlus.markUnmarkActiveFile')
    deepStrictEqual(harness.readMarkList(), ['src/a.txt'])
  })

  test('Mark/Unmark current file unmarks a marked file', async () => {
    await harness.runOn('markFile', 'src/a.txt')
    await commands.executeCommand(
      'markFilesPlus.markUnmarkActiveFile',
      harness.uriOf('src/a.txt')
    )
    deepStrictEqual(harness.readMarkList(), [])
  })
})
