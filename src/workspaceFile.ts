import { FileType, RelativePattern, type Uri, workspace } from 'vscode'

import { type FolderReach, readFolderReachPattern } from './folderReach.ts'

function isFolderType(type: FileType): boolean {
  const folderTypeSet: ReadonlySet<number> = new Set([
    FileType.Directory,
    FileType.Directory + FileType.SymbolicLink,
  ])
  return folderTypeSet.has(type)
}

async function findEveryFileAt(
  uri: Readonly<Uri>,
  reach: FolderReach
): Promise<readonly Uri[]> {
  const { type } = await workspace.fs.stat(uri)
  if (!isFolderType(type)) {
    return [uri]
  }
  return await workspace.findFiles(
    new RelativePattern(uri, readFolderReachPattern(reach))
  )
}

async function findEveryFileIn(
  uriList: readonly Readonly<Uri>[],
  reach: FolderReach
): Promise<readonly Uri[]> {
  const found = await Promise.all(
    uriList.map(async (uri) => await findEveryFileAt(uri, reach))
  )
  const fileByPath = new Map(found.flat().map((file) => [file.fsPath, file]))
  return fileByPath.values().toArray()
}

async function isExisting(uri: Readonly<Uri>): Promise<boolean> {
  try {
    await workspace.fs.stat(uri)
    return true
  } catch {
    return false
  }
}

async function isExistingFolder(uri: Readonly<Uri>): Promise<boolean> {
  if (!(await isExisting(uri))) {
    return false
  }
  const { type } = await workspace.fs.stat(uri)
  return isFolderType(type)
}

async function hasFolder(uriList: readonly Readonly<Uri>[]): Promise<boolean> {
  const answerList = await Promise.all(
    uriList.map(async (uri) => await isExistingFolder(uri))
  )
  return answerList.includes(true)
}

export { findEveryFileIn, hasFolder, isExisting }
