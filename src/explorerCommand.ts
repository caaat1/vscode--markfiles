import { Uri, window } from 'vscode'

import type { BulkMarker } from './bulkMarker.ts'
import { describeNoTarget } from './describe.ts'
import {
  type ExplorerTarget,
  readExplorerTargetList,
} from './explorerTarget.ts'
import type { FolderReach } from './folderReach.ts'

type ExplorerCommand = Readonly<{
  action: 'mark' | 'unmark'
  reach: FolderReach
  target: ExplorerTarget
}>

const explorerCommandById: Readonly<Record<string, ExplorerCommand>> = {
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
  { action, reach, target }: ExplorerCommand,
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

export { explorerCommandById, readMenuTargetList, runExplorerCommand }
