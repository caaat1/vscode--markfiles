import path from 'node:path'
import type { Uri } from 'vscode'

import type { ExplorerTarget } from './explorerTarget.ts'
import type { FolderReach } from './folderReach.ts'
import { message } from './message.ts'

function describeMarkedDirectly(
  count: number,
  subfolderMarkCount: number
): string {
  if (subfolderMarkCount === 0) {
    return message.detail.markedNow(count)
  }
  return message.detail.markedNowKeptInSubfolder(count, subfolderMarkCount)
}

function describeMarkedWithin(
  count: number,
  subfolderMarkCount: number
): string {
  if (subfolderMarkCount === 0) {
    return message.detail.markedNow(count)
  }
  return message.detail.markedNowPartInSubfolder(count, subfolderMarkCount)
}

function describeNoneMarked(place: string, subfolderMarkCount: number): string {
  if (subfolderMarkCount > 0) {
    return message.notice.noneMarkedOnlyInSubfolder(place)
  }
  return message.notice.noneMarked(place)
}

function describeNoTarget(target: ExplorerTarget): string {
  const {
    notice: { noTarget },
  } = message
  if (target === 'file') {
    return noTarget.file
  }
  if (target === 'folder') {
    return noTarget.folder
  }
  return noTarget.selection
}

function describeSelection(uriList: readonly Readonly<Uri>[]): string {
  const [uri] = uriList
  if (uri === undefined || uriList.length !== 1) {
    return message.place.selection
  }
  const name = path.basename(uri.fsPath)
  if (name === '') {
    return message.place.named(uri.fsPath)
  }
  return message.place.named(name)
}

function describePlace(
  uriList: readonly Readonly<Uri>[],
  reach: FolderReach
): string {
  const selection = describeSelection(uriList)
  if (reach === 'shallow') {
    return selection
  }
  return message.place.withSubfolder(selection)
}

export {
  describeMarkedDirectly,
  describeMarkedWithin,
  describeNoTarget,
  describeNoneMarked,
  describePlace,
}
