import { deepStrictEqual, strictEqual } from 'node:assert/strict'
import path from 'node:path'
import {
  ConfigurationTarget,
  TreeItemCollapsibleState,
  type Uri,
  commands,
  workspace,
} from 'vscode'

import { configSection, markedFileViewSettingName } from '../../manifest.ts'
import { MarkStore } from '../../markStore.ts'
import { MarkedFileTree } from '../../markedFileTree.ts'
import { message } from '../../message.ts'
import { useTestHarness } from '../harness.ts'

const { None: leafState } = TreeItemCollapsibleState

function isShown(): boolean | undefined {
  return workspace
    .getConfiguration(configSection)
    .get<boolean>(markedFileViewSettingName)
}

function readLineList(
  tree: Readonly<MarkedFileTree>,
  folder?: Readonly<Uri>,
  indent = ''
): readonly string[] {
  return tree.getChildren(folder).flatMap((uri) => {
    const line = `${indent}${path.basename(uri.fsPath)}`
    if (tree.getTreeItem(uri).collapsibleState === leafState) {
      return line
    }
    return [`${line}/`, ...readLineList(tree, uri, `${indent}  `)]
  })
}

suite('Marked Files view: the tree', () => {
  const harness = useTestHarness()

  async function readTree(): Promise<readonly string[]> {
    const store = new MarkStore(harness.storage)
    await store.load()
    const tree = new MarkedFileTree(store)
    const lineList = readLineList(tree)
    store.dispose()
    return lineList
  }

  test('The tree holds the marked files under their folders, folders first', async () => {
    await harness.runOn('markSelection', 'src/nested/b.txt', 'src/a.txt')
    await harness.runOn('markFile', 'ignored.txt')
    deepStrictEqual(await readTree(), [
      'src/',
      '  nested/',
      '    b.txt',
      '  a.txt',
      'ignored.txt',
    ])
  })

  test('The tree is empty when nothing is marked', async () => {
    deepStrictEqual(await readTree(), [])
  })

  test('The tree puts a marked file outside the workspace under its folder', async () => {
    const outside = path.join(path.dirname(harness.root.fsPath), 'out', 'x.txt')
    await harness.storage.update(outside, true)
    deepStrictEqual(await readTree(), ['out/', '  x.txt'])
  })

  test('Unmark file unmarks a file that is gone', async () => {
    const gone = harness.uriOf('gone.txt')
    await harness.storage.update(gone.fsPath, true)
    await harness.runOn('unmarkFile', 'gone.txt')
    deepStrictEqual(harness.readMarkList(), [])
  })
})

suite('Marked Files view: showing and hiding it', () => {
  const harness = useTestHarness()

  teardown(async () => {
    await workspace
      .getConfiguration(configSection)
      .update(markedFileViewSettingName, undefined, ConfigurationTarget.Global)
  })

  test('The view is shown by default', () => {
    strictEqual(isShown(), true)
  })

  test('Hiding the view says how to bring it back, and showing undoes it', async () => {
    await commands.executeCommand('markFilesPlus.hideMarkedFileView')
    strictEqual(isShown(), false)
    deepStrictEqual(harness.informationList, [
      message.notice.hiddenMarkedFileView,
    ])
    await commands.executeCommand('markFilesPlus.showMarkedFileView')
    strictEqual(isShown(), true)
  })
})
