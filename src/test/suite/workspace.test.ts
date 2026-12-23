import { deepStrictEqual } from 'node:assert/strict'
import path from 'node:path'

import { type Uri, WorkspaceEdit, commands, workspace } from 'vscode'

import { useTestHarness } from '../harness.ts'

async function renameFile(
  source: Readonly<Uri>,
  target: Readonly<Uri>
): Promise<undefined> {
  const edit = new WorkspaceEdit()
  edit.renameFile(source, target)
  await workspace.applyEdit(edit)
}

suite('Unmark all files in the workspace', () => {
  const harness = useTestHarness()

  test('Unmark all files in the workspace drops every mark, stale ones too', async () => {
    await harness.runOn('markEveryFileInFolderRecursively', 'src', 'other')
    await harness.storage.update(
      path.join(harness.root.fsPath, 'gone.txt'),
      true
    )
    harness.answer('Unmark all')
    await commands.executeCommand('markFilesPlus.unmarkEveryFileInWorkspace')
    deepStrictEqual(harness.warningList, ['Unmark all files in the workspace?'])
    deepStrictEqual(harness.detailList, ['Marked now: 4 files.'])
    deepStrictEqual(harness.readMarkList(), [])
  })

  test('Unmark all files in the workspace only says so when nothing is marked', async () => {
    await commands.executeCommand('markFilesPlus.unmarkEveryFileInWorkspace')
    deepStrictEqual(harness.warningList, [])
    deepStrictEqual(harness.informationList, [
      'No files are marked in the workspace',
    ])
  })
})

suite('Renaming a marked file', () => {
  const harness = useTestHarness()

  test('Renaming a marked file moves its mark to the new name', async () => {
    const before = harness.uriOf('other/e.txt')
    const after = harness.uriOf('other/f.txt')
    await harness.runOn('markFile', 'other/e.txt')
    const published = harness.waitForPublished(after.fsPath)
    await renameFile(before, after)
    await published
    try {
      deepStrictEqual(harness.readMarkList(), ['other/f.txt'])
    } finally {
      await harness.runOn('unmarkFile', 'other/f.txt')
      await renameFile(after, before)
    }
  })
})
