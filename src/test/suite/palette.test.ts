import { deepStrictEqual, strictEqual } from 'node:assert/strict'
import { commands, env, window } from 'vscode'

import { message } from '../../message.ts'
import { useTestHarness } from '../harness.ts'

const { notice } = message

const clipboardText = 'kept'

suite('Running a file command from the command palette', () => {
  const harness = useTestHarness()

  teardown(async () => {
    await commands.executeCommand('workbench.action.closeAllEditors')
  })

  test('Mark file and Unmark file take the file selected in the explorer', async () => {
    await window.showTextDocument(harness.uriOf('src/a.txt'))
    harness.select('other/e.txt')
    await commands.executeCommand('markFilesPlus.markFile')
    deepStrictEqual(harness.readMarkList(), ['other/e.txt'])
    await commands.executeCommand('markFilesPlus.unmarkFile')
    deepStrictEqual(harness.readMarkList(), [])
  })

  test("Mark file takes the active editor's file when the editor has the focus", async () => {
    await window.showTextDocument(harness.uriOf('src/a.txt'))
    await commands.executeCommand('markFilesPlus.markFile')
    deepStrictEqual(harness.readMarkList(), ['src/a.txt'])
  })

  test('Mark file asks for a file when a folder is selected', async () => {
    harness.select('src')
    await commands.executeCommand('markFilesPlus.markFile')
    deepStrictEqual(harness.readMarkList(), [])
    deepStrictEqual(harness.informationList, [notice.noTarget.file])
  })
})

suite('Running a folder or selection command from the command palette', () => {
  const harness = useTestHarness()

  test('Mark all files in the folder recursively takes the selected folder', async () => {
    harness.select('src')
    await commands.executeCommand(
      'markFilesPlus.markEveryFileInFolderRecursively'
    )
    deepStrictEqual(harness.readMarkList(), ['src/a.txt', 'src/nested/b.txt'])
  })

  test("Mark all files in the folder takes a selected file's folder", async () => {
    harness.select('src/a.txt')
    await commands.executeCommand('markFilesPlus.markEveryFileInFolder')
    deepStrictEqual(harness.readMarkList(), ['src/a.txt'])
    deepStrictEqual(harness.informationList, [])
  })

  test('Mark selected items takes every selected file and folder', async () => {
    harness.select('other', 'src/nested/b.txt')
    await commands.executeCommand('markFilesPlus.markSelection')
    deepStrictEqual(harness.readMarkList(), ['other/e.txt', 'src/nested/b.txt'])
  })

  test('The clipboard keeps its text', async () => {
    const userText = await env.clipboard.readText()
    await env.clipboard.writeText(clipboardText)
    harness.select('src/a.txt')
    await commands.executeCommand('markFilesPlus.markFile')
    const textAfter = await env.clipboard.readText()
    await env.clipboard.writeText(userText)
    strictEqual(textAfter, clipboardText)
  })
})
