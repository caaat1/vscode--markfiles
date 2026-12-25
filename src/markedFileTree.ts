import path from 'node:path'
import {
  Disposable,
  type TreeDataProvider,
  TreeItem,
  TreeItemCollapsibleState,
  Uri,
  workspace,
} from 'vscode'

import type { MarkStore } from './markStore.ts'
import { readChildPathList, sortByName } from './markedPathTree.ts'
import { message } from './message.ts'

type MarkedFileTreeChangeEvent = NonNullable<
  TreeDataProvider<Uri>['onDidChangeTreeData']
>

function readRootPath(markedPath: string): string {
  const folder = workspace.getWorkspaceFolder(Uri.file(markedPath))
  return folder?.uri.fsPath ?? path.dirname(markedPath)
}

function isOnlyWorkspaceFolder(folderPath: string): boolean {
  const { workspaceFolders: folderList = [] } = workspace
  return (
    folderList.length === 1 &&
    folderList.every(({ uri }) => uri.fsPath === folderPath)
  )
}

function readTopPathList(markedPathList: readonly string[]): readonly string[] {
  const rootPathList = sortByName([
    ...new Set(markedPathList.map((each) => readRootPath(each))),
  ])
  const [rootPath] = rootPathList
  if (
    rootPath !== undefined &&
    rootPathList.length === 1 &&
    isOnlyWorkspaceFolder(rootPath)
  ) {
    return readChildPathList(markedPathList, rootPath)
  }
  return rootPathList
}

function createFileItem(uri: Readonly<Uri>): TreeItem {
  const item = new TreeItem(uri, TreeItemCollapsibleState.None)
  item.command = {
    arguments: [uri],
    command: 'vscode.open',
    title: message.view.open,
  }
  item.contextValue = 'markedFile'
  return item
}

function createFolderItem(uri: Readonly<Uri>): TreeItem {
  const item = new TreeItem(uri, TreeItemCollapsibleState.Expanded)
  item.contextValue = 'markedFolder'
  if (workspace.getWorkspaceFolder(uri) === undefined) {
    const { fsPath } = uri
    item.description = fsPath
  }
  return item
}

function createChangeEvent(
  store: Readonly<MarkStore>
): MarkedFileTreeChangeEvent {
  function subscribe(listener: (changed: undefined) => unknown): Disposable {
    function refreshWholeTree(): void {
      listener(undefined)
    }
    return Disposable.from(
      store.onDidChange(refreshWholeTree),
      workspace.onDidChangeWorkspaceFolders(refreshWholeTree)
    )
  }
  return subscribe
}

class MarkedFileTree implements TreeDataProvider<Uri> {
  public readonly onDidChangeTreeData: MarkedFileTreeChangeEvent

  readonly #store: Readonly<MarkStore>

  public constructor(store: Readonly<MarkStore>) {
    this.#store = store
    this.onDidChangeTreeData = createChangeEvent(store)
  }

  public getChildren(folder?: Readonly<Uri>): Uri[] {
    return this.#readChildPathList(folder).map((each) => Uri.file(each))
  }

  public getTreeItem(uri: Readonly<Uri>): TreeItem {
    if (this.#store.isMarked(uri.fsPath)) {
      return createFileItem(uri)
    }
    return createFolderItem(uri)
  }

  #readChildPathList(folder?: Readonly<Uri>): readonly string[] {
    const markedPathList = this.#store.readPathList()
    if (folder === undefined) {
      return readTopPathList(markedPathList)
    }
    return readChildPathList(markedPathList, folder.fsPath)
  }
}

export { MarkedFileTree }
