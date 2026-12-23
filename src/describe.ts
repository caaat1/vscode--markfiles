import path from 'node:path'

import type { Uri } from 'vscode'

import type { FolderReach } from './folderReach.ts'

function describeFileCount(count: number): string {
  if (count === 1) {
    return '1 file'
  }
  return `${String(count)} files`
}

function describeMarkedNow(count: number): string {
  return `Marked now: ${describeFileCount(count)}`
}

function describeMarkedDirectly(
  count: number,
  subfolderMarkCount: number
): string {
  if (subfolderMarkCount === 0) {
    return `${describeMarkedNow(count)}.`
  }
  const kept = describeFileCount(subfolderMarkCount)
  return `${describeMarkedNow(count)}. Subfolders keep their ${kept} marked.`
}

function describeMarkedWithin(
  count: number,
  subfolderMarkCount: number
): string {
  if (subfolderMarkCount === 0) {
    return `${describeMarkedNow(count)}.`
  }
  const inSubfolder = String(subfolderMarkCount)
  return `${describeMarkedNow(count)}, ${inSubfolder} of them in subfolders.`
}

function describeNoneMarked(place: string, subfolderMarkCount: number): string {
  if (subfolderMarkCount > 0) {
    return `No files are marked ${place}, only in its subfolders`
  }
  return `No files are marked ${place}`
}

function describeSelection(uriList: readonly Readonly<Uri>[]): string {
  const [uri] = uriList
  if (uri === undefined || uriList.length !== 1) {
    return 'in the selection'
  }
  const name = path.basename(uri.fsPath)
  if (name === '') {
    return `in ${uri.fsPath}`
  }
  return `in ${name}`
}

function describePlace(
  uriList: readonly Readonly<Uri>[],
  reach: FolderReach
): string {
  const selection = describeSelection(uriList)
  if (reach === 'shallow') {
    return selection
  }
  return `${selection} and its subfolders`
}

export {
  describeFileCount,
  describeMarkedDirectly,
  describeMarkedNow,
  describeMarkedWithin,
  describeNoneMarked,
  describePlace,
}
