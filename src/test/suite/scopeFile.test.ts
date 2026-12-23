import { deepStrictEqual } from 'node:assert/strict'
import { type Uri, commands, workspace } from 'vscode'

import { message } from '../../message.ts'
import { compareByCodeUnit } from '../fixture.ts'
import { useTestHarness } from '../harness.ts'

async function readLineList(uri: Readonly<Uri>): Promise<readonly string[]> {
  const decoder = new TextDecoder()
  const content = await workspace.fs.readFile(uri)
  return decoder.decode(content).split('\n').toSorted(compareByCodeUnit)
}

async function writeText(uri: Readonly<Uri>, text: string): Promise<undefined> {
  const encoder = new TextEncoder()
  await workspace.fs.writeFile(uri, encoder.encode(text))
}

suite('Scope file', () => {
  const harness = useTestHarness()

  teardown(async () => {
    const found = await workspace.findFiles('scope.txt')
    if (found.length > 0) {
      await workspace.fs.delete(harness.uriOf('scope.txt'))
    }
  })

  test('Export marked files writes the marked paths, relative to the workspace folder, to the named file', async () => {
    await harness.runOn('markSelection', 'src/a.txt', 'src/nested/b.txt')
    harness.enter('scope')
    await commands.executeCommand('markFilesPlus.exportToScopeFile')
    deepStrictEqual(await readLineList(harness.uriOf('scope.txt')), [
      'src/a.txt',
      'src/nested/b.txt',
    ])
  })

  test('Reload marked files from scope file replaces the marks with its pattern matches once confirmed', async () => {
    await writeText(harness.uriOf('scope.txt'), 'src/**\n./other/e.txt')
    await harness.runOn('markFile', 'ignored.txt')
    harness.answer(message.button.yes)
    await commands.executeCommand('markFilesPlus.reloadFromScopeFile')
    deepStrictEqual(harness.readMarkList(), [
      'other/e.txt',
      'src/a.txt',
      'src/nested/b.txt',
    ])
  })

  test('Reload marked files from scope file keeps the marks when not confirmed', async () => {
    await writeText(harness.uriOf('scope.txt'), 'src/**')
    await harness.runOn('markFile', 'ignored.txt')
    await commands.executeCommand('markFilesPlus.reloadFromScopeFile')
    deepStrictEqual(harness.readMarkList(), ['ignored.txt'])
  })
})
