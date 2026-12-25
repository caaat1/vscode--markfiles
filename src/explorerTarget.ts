import path from 'node:path'
import { Uri, commands, env } from 'vscode'

import { hasFolder, isExisting } from './workspaceFile.ts'

type ExplorerTarget = 'file' | 'folder' | 'selection'

async function copySelectedPathText(): Promise<string> {
  const { clipboard } = env
  const keptText = await clipboard.readText()
  try {
    await clipboard.writeText('')
    await commands.executeCommand('copyFilePath')
    return await clipboard.readText()
  } finally {
    await clipboard.writeText(keptText)
  }
}

async function isSelectedPath(line: string): Promise<boolean> {
  return path.isAbsolute(line) && (await isExisting(Uri.file(line)))
}

async function readFileOrFolderListAt(
  uri: Readonly<Uri>,
  target: Exclude<ExplorerTarget, 'selection'>
): Promise<readonly Readonly<Uri>[]> {
  const isFolder = await hasFolder([uri])
  if (isFolder === (target === 'folder')) {
    return [uri]
  }
  if (isFolder) {
    return []
  }
  return [Uri.file(path.dirname(uri.fsPath))]
}

async function readTargetListAt(
  selectedPath: string,
  target: ExplorerTarget
): Promise<readonly Readonly<Uri>[]> {
  if (!(await isSelectedPath(selectedPath))) {
    return []
  }
  const uri = Uri.file(selectedPath)
  if (target === 'selection') {
    return [uri]
  }
  return await readFileOrFolderListAt(uri, target)
}

async function readExplorerTargetList(
  target: ExplorerTarget
): Promise<readonly Readonly<Uri>[]> {
  const text = await copySelectedPathText()
  const targetList = await Promise.all(
    text
      .split(/\r?\n/v)
      .map(async (line) => await readTargetListAt(line, target))
  )
  const targetByPath = new Map(
    targetList.flat().map((uri) => [uri.fsPath, uri])
  )
  return targetByPath.values().toArray()
}

export { type ExplorerTarget, readExplorerTargetList }
