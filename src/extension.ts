import {
  type Disposable,
  type ExtensionContext,
  Uri,
  commands,
  window,
  workspace,
} from 'vscode'

import { BulkMarker } from './bulkMarker.ts'
import {
  type ExplorerTarget,
  readExplorerTargetList,
} from './explorerTarget.ts'
import { MarkDecorationProvider } from './fileDecorationProvider.ts'
import { describeNoTarget } from './describe.ts'
import { hideFromExplorerMenu, showInExplorerMenu } from './explorerMenu.ts'
import type { FolderReach } from './folderReach.ts'
import { configSection } from './manifest.ts'
import { MarkStore } from './markStore.ts'
import { message } from './message.ts'
import { ScopeFile } from './scopeFile.ts'

type ExtensionCommandHandler = (
  ...parameterList: readonly unknown[]
) => Promise<undefined>

type ExtensionExplorerCommand = Readonly<{
  action: 'mark' | 'unmark'
  reach: FolderReach
  target: ExplorerTarget
}>

type ExtensionWorkerMap = Readonly<{
  bulk: Readonly<BulkMarker>
  scope: Readonly<ScopeFile>
  store: Readonly<MarkStore>
}>

const explorerCommandById: Readonly<Record<string, ExtensionExplorerCommand>> =
  {
    'markFilesPlus.markEveryFileInFolder': {
      action: 'mark',
      reach: 'shallow',
      target: 'folder',
    },
    'markFilesPlus.markEveryFileInFolderRecursively': {
      action: 'mark',
      reach: 'recursive',
      target: 'folder',
    },
    'markFilesPlus.markFile': {
      action: 'mark',
      reach: 'shallow',
      target: 'file',
    },
    'markFilesPlus.markSelection': {
      action: 'mark',
      reach: 'shallow',
      target: 'selection',
    },
    'markFilesPlus.markSelectionRecursively': {
      action: 'mark',
      reach: 'recursive',
      target: 'selection',
    },
    'markFilesPlus.unmarkEveryFileInFolder': {
      action: 'unmark',
      reach: 'shallow',
      target: 'folder',
    },
    'markFilesPlus.unmarkEveryFileInFolderRecursively': {
      action: 'unmark',
      reach: 'recursive',
      target: 'folder',
    },
    'markFilesPlus.unmarkFile': {
      action: 'unmark',
      reach: 'shallow',
      target: 'file',
    },
    'markFilesPlus.unmarkSelection': {
      action: 'unmark',
      reach: 'shallow',
      target: 'selection',
    },
    'markFilesPlus.unmarkSelectionRecursively': {
      action: 'unmark',
      reach: 'recursive',
      target: 'selection',
    },
  }

function isAutoloadOn(): boolean {
  return (
    workspace
      .getConfiguration(configSection)
      .get<boolean>('autoloadFromScope') ?? false
  )
}

function readCurrentFile(tab: unknown): Uri | undefined {
  if (tab instanceof Uri) {
    return tab
  }
  return window.activeTextEditor?.document.uri
}

function readMenuTargetList(
  clicked: unknown,
  selected: unknown
): readonly Uri[] {
  if (Array.isArray(selected)) {
    const itemList: readonly unknown[] = selected
    return itemList.filter((item) => item instanceof Uri)
  }
  if (clicked instanceof Uri) {
    return [clicked]
  }
  return []
}

async function readCommandTargetList(
  menuTargetList: readonly Readonly<Uri>[],
  target: ExplorerTarget
): Promise<readonly Readonly<Uri>[]> {
  if (menuTargetList.length > 0) {
    return menuTargetList
  }
  return await readExplorerTargetList(target)
}

async function runExplorerCommand(
  bulk: Readonly<BulkMarker>,
  { action, reach, target }: ExtensionExplorerCommand,
  menuTargetList: readonly Readonly<Uri>[]
): Promise<undefined> {
  const uriList = await readCommandTargetList(menuTargetList, target)
  if (uriList.length === 0) {
    await window.showInformationMessage(describeNoTarget(target))
    return
  }
  if (action === 'mark') {
    await bulk.markEveryFileIn(uriList, reach)
    return
  }
  await bulk.unmarkEveryFileIn(uriList, reach)
}

async function toggleCurrentFile(
  store: Readonly<MarkStore>,
  tab: unknown
): Promise<undefined> {
  const uri = readCurrentFile(tab)
  if (uri !== undefined) {
    await store.toggle(uri)
  }
}

function buildCommandHandlerMap({
  bulk,
  scope,
  store,
}: ExtensionWorkerMap): ReadonlyMap<string, ExtensionCommandHandler> {
  async function exportToScopeFile(): Promise<undefined> {
    await scope.export()
  }
  async function reloadFromScopeFile(): Promise<undefined> {
    await scope.reload()
  }
  async function toggleActiveFile(tab: unknown): Promise<undefined> {
    await toggleCurrentFile(store, tab)
  }
  async function unmarkEveryFileInWorkspace(): Promise<undefined> {
    await bulk.unmarkEveryFileInWorkspace()
  }
  const handlerMap = new Map<string, ExtensionCommandHandler>([
    ['markFilesPlus.exportToScopeFile', exportToScopeFile],
    ['markFilesPlus.hideFromExplorerMenu', hideFromExplorerMenu],
    ['markFilesPlus.markUnmarkActiveFile', toggleActiveFile],
    ['markFilesPlus.reloadFromScopeFile', reloadFromScopeFile],
    ['markFilesPlus.showInExplorerMenu', showInExplorerMenu],
    ['markFilesPlus.unmarkEveryFileInWorkspace', unmarkEveryFileInWorkspace],
  ])
  for (const [command, explorerCommand] of Object.entries(
    explorerCommandById
  )) {
    handlerMap.set(command, async (clicked, selected) => {
      await runExplorerCommand(
        bulk,
        explorerCommand,
        readMenuTargetList(clicked, selected)
      )
    })
  }
  return handlerMap
}

function listenToWorkspace(store: Readonly<MarkStore>): readonly Disposable[] {
  return [
    workspace.onDidChangeConfiguration((event) => {
      if (event.affectsConfiguration(configSection)) {
        store.refresh()
      }
    }),
    workspace.onDidRenameFiles(async ({ files }) => {
      await Promise.all(
        files.map(async (rename) => {
          await store.rename(rename.oldUri, rename.newUri)
        })
      )
    }),
  ]
}

function registerEveryCommand(
  workerMap: ExtensionWorkerMap
): readonly Disposable[] {
  return [...buildCommandHandlerMap(workerMap)].map(([command, handler]) =>
    commands.registerCommand(command, handler)
  )
}

async function activate(context: ExtensionContext): Promise<ExtensionContext> {
  const output = window.createOutputChannel(message.output.name)
  const store = new MarkStore(context.workspaceState)
  const workerMap: ExtensionWorkerMap = {
    bulk: new BulkMarker(store, output),
    scope: new ScopeFile(store, output),
    store,
  }
  context.subscriptions.push(
    output,
    store,
    window.registerFileDecorationProvider(new MarkDecorationProvider(store)),
    ...registerEveryCommand(workerMap),
    ...listenToWorkspace(store)
  )
  const loadedCount = await store.load()
  if (loadedCount > 0) {
    output.appendLine(message.output.line.loadedFromStorage)
  } else if (isAutoloadOn()) {
    await workerMap.scope.load()
  }
  return context
}

export { activate }
