import { deepStrictEqual } from 'node:assert/strict'
import path from 'node:path'

import {
  readFixtureFileShownList,
  readFixtureFileShownListIn,
  readFixtureFileShownListOutside,
} from '../fixture.ts'
import { useTestHarness } from '../harness.ts'

suite('Mark file and Unmark file', () => {
  const harness = useTestHarness()

  test('Mark file marks the file, and Unmark file unmarks it without asking', async () => {
    await harness.runOn('markFile', 'src/a.txt')
    deepStrictEqual(harness.readMarkList(), ['src/a.txt'])
    await harness.runOn('unmarkFile', 'src/a.txt')
    deepStrictEqual(harness.readMarkList(), [])
    deepStrictEqual(harness.warningList, [])
  })

  test('Marking and unmarking publish the marked paths the menus check', async () => {
    await harness.runOn('markFile', 'src/a.txt')
    deepStrictEqual(harness.published.at(-1), {
      [harness.uriOf('src/a.txt').fsPath]: true,
    })
    await harness.runOn('unmarkFile', 'src/a.txt')
    deepStrictEqual(harness.published.at(-1), {})
  })
})

suite('Mark all files in the folder', () => {
  const harness = useTestHarness()

  test('Mark all files in the folder marks its own files and none in its subfolders', async () => {
    await harness.runOn('markEveryFileInFolder', '.')
    deepStrictEqual(harness.readMarkList(), ['.gitignore', 'ignored.txt'])
    deepStrictEqual(harness.warningList, [])
  })

  test('Mark all files in the folder says so when its files are all in subfolders', async () => {
    await harness.runOn('markEveryFileInFolder', 'node_modules')
    deepStrictEqual(harness.readMarkList(), [])
    deepStrictEqual(harness.informationList, [
      'No files in node_modules, only in its subfolders',
    ])
  })

  test('Mark all files in the folder asks first when its own files are partly marked', async () => {
    await harness.runOn('markFile', 'ignored.txt')
    harness.answer('Mark all')
    await harness.runOn('markEveryFileInFolder', '.')
    deepStrictEqual(harness.warningList, [
      `Mark all files in ${path.basename(harness.root.fsPath)}?`,
    ])
    deepStrictEqual(harness.readMarkList(), ['.gitignore', 'ignored.txt'])
  })

  test('Mark all files in the folder only says so when they are all marked', async () => {
    await harness.runOn('markEveryFileInFolder', 'src')
    await harness.runOn('markEveryFileInFolder', 'src')
    deepStrictEqual(harness.warningList, [])
    deepStrictEqual(harness.informationList, [
      'All files in src are marked already',
    ])
  })
})

suite('Mark all files in the folder recursively', () => {
  const harness = useTestHarness()

  test('Mark all files in the folder recursively marks every file the Explorer shows under the folder', async () => {
    await harness.runOn('markEveryFileInFolderRecursively', '.')
    deepStrictEqual(harness.readMarkList(), readFixtureFileShownList())
    deepStrictEqual(harness.warningList, [])
  })

  test('Mark all files in the folder recursively asks first if partly marked; cancelling changes nothing', async () => {
    await harness.runOn('markEveryFileInFolder', 'src/nested')
    await harness.runOn('markEveryFileInFolderRecursively', 'src')
    deepStrictEqual(harness.warningList, [
      'Mark all files in src and its subfolders?',
    ])
    deepStrictEqual(harness.readMarkList(), ['src/nested/b.txt'])
  })

  test('Mark all files in the folder recursively marks the rest of a partly marked folder once confirmed', async () => {
    await harness.runOn('markEveryFileInFolder', 'src/nested')
    harness.answer('Mark all')
    await harness.runOn('markEveryFileInFolderRecursively', 'src')
    deepStrictEqual(harness.readMarkList(), readFixtureFileShownListIn('src'))
  })
})

suite('Unmark all files in the folder', () => {
  const harness = useTestHarness()

  test("Unmark all files in the folder unmarks its own files and keeps its subfolders' marks", async () => {
    await harness.runOn('markEveryFileInFolderRecursively', '.')
    harness.answer('Unmark all')
    await harness.runOn('unmarkEveryFileInFolder', 'src')
    deepStrictEqual(harness.warningList, ['Unmark all files in src?'])
    deepStrictEqual(harness.detailList, [
      'Marked now: 1 file. Subfolders keep their 1 file marked.',
    ])
    deepStrictEqual(
      harness.readMarkList(),
      readFixtureFileShownList().filter((file) => file !== 'src/a.txt')
    )
  })

  test('Unmark all files in the folder says so when only its subfolders hold marks', async () => {
    await harness.runOn('markEveryFileInFolder', 'src/nested')
    await harness.runOn('unmarkEveryFileInFolder', 'src')
    deepStrictEqual(harness.warningList, [])
    deepStrictEqual(harness.informationList, [
      'No files are marked in src, only in its subfolders',
    ])
    deepStrictEqual(harness.readMarkList(), ['src/nested/b.txt'])
  })

  test('Unmark all files in the folder keeps the marks when cancelled, at either reach', async () => {
    await harness.runOn('markEveryFileInFolderRecursively', '.')
    await harness.runOn('unmarkEveryFileInFolder', 'src')
    await harness.runOn('unmarkEveryFileInFolderRecursively', 'src')
    deepStrictEqual(harness.readMarkList(), readFixtureFileShownList())
  })
})

suite('Unmark all files in the folder recursively', () => {
  const harness = useTestHarness()

  test('Unmark all files in the folder recursively unmarks everything under the folder once confirmed', async () => {
    await harness.runOn('markEveryFileInFolderRecursively', '.')
    harness.answer('Unmark all')
    await harness.runOn('unmarkEveryFileInFolderRecursively', 'src')
    deepStrictEqual(harness.warningList, [
      'Unmark all files in src and its subfolders?',
    ])
    deepStrictEqual(harness.detailList, [
      'Marked now: 2 files, 1 of them in subfolders.',
    ])
    deepStrictEqual(
      harness.readMarkList(),
      readFixtureFileShownListOutside('src')
    )
  })

  test('Unmark all files in the folder drops the marks of files gone from it, at either reach', async () => {
    const { fsPath: source } = harness.uriOf('src')
    await harness.storage.update(path.join(source, 'gone.txt'), true)
    await harness.storage.update(path.join(source, 'nested', 'gone.txt'), true)
    harness.answer('Unmark all')
    await harness.runOn('unmarkEveryFileInFolder', 'src')
    deepStrictEqual(harness.readMarkList(), ['src/nested/gone.txt'])
    await harness.runOn('unmarkEveryFileInFolderRecursively', 'src')
    deepStrictEqual(harness.readMarkList(), [])
  })
})

suite('Mark selected items', () => {
  const harness = useTestHarness()

  test("Mark selected items marks each selected file and each selected folder's own files", async () => {
    await harness.runOn('markSelection', 'src', 'other/e.txt')
    deepStrictEqual(harness.readMarkList(), ['other/e.txt', 'src/a.txt'])
  })

  test('Mark selected items recursively marks selected files and every file under selected folders', async () => {
    await harness.runOn('markSelectionRecursively', 'src', 'ignored.txt')
    deepStrictEqual(harness.readMarkList(), [
      'ignored.txt',
      'src/a.txt',
      'src/nested/b.txt',
    ])
  })

  test('Mark selected items marks partly marked files without asking when no folder is selected', async () => {
    await harness.runOn('markFile', 'ignored.txt')
    await harness.runOn('markSelection', 'ignored.txt', 'other/e.txt')
    deepStrictEqual(harness.warningList, [])
    deepStrictEqual(harness.readMarkList(), ['ignored.txt', 'other/e.txt'])
  })
})

suite('Unmark selected items', () => {
  const harness = useTestHarness()

  test('Unmark selected items unmarks the selected files without asking when no folder is selected', async () => {
    await harness.runOn('markSelection', 'ignored.txt', 'other/e.txt')
    await harness.runOn('unmarkSelection', 'ignored.txt', 'other/e.txt')
    deepStrictEqual(harness.warningList, [])
    deepStrictEqual(harness.readMarkList(), [])
  })

  test('Unmark selected items asks first when a folder is selected, and cancelling changes nothing', async () => {
    await harness.runOn('markEveryFileInFolderRecursively', '.')
    await harness.runOn('unmarkSelection', 'src', 'other/e.txt')
    deepStrictEqual(harness.warningList, ['Unmark all files in the selection?'])
    deepStrictEqual(harness.readMarkList(), readFixtureFileShownList())
  })

  test('Unmark selected items recursively unmarks selected files and everything under selected folders', async () => {
    await harness.runOn('markEveryFileInFolderRecursively', '.')
    harness.answer('Unmark all')
    await harness.runOn('unmarkSelectionRecursively', 'src', 'ignored.txt')
    deepStrictEqual(harness.detailList, [
      'Marked now: 3 files, 1 of them in subfolders.',
    ])
    deepStrictEqual(
      harness.readMarkList(),
      readFixtureFileShownListOutside('src').filter(
        (file) => file !== 'ignored.txt'
      )
    )
  })
})
