import path from 'node:path'

import { isPathWithin } from './folderPath.ts'

function readChildPath(folderPath: string, markedPath: string): string {
  const [name = ''] = path.relative(folderPath, markedPath).split(path.sep)
  return path.join(folderPath, name)
}

function sortByName(pathList: readonly string[]): readonly string[] {
  return pathList.toSorted((left, right) =>
    path
      .basename(left)
      .localeCompare(path.basename(right), undefined, { numeric: true })
  )
}

function readChildPathList(
  markedPathList: readonly string[],
  folderPath: string
): readonly string[] {
  const withinList = markedPathList.filter(
    (markedPath) =>
      markedPath !== folderPath && isPathWithin(markedPath, folderPath)
  )
  const fileList = withinList.filter(
    (each) => path.dirname(each) === folderPath
  )
  const subfolderPathSet = new Set(
    withinList
      .filter((each) => path.dirname(each) !== folderPath)
      .map((each) => readChildPath(folderPath, each))
  )
  return [...sortByName([...subfolderPathSet]), ...sortByName(fileList)]
}

export { readChildPathList, sortByName }
