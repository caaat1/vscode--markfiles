import path from 'node:path'

function withTrailingSeparator(folderPath: string): string {
  if (folderPath.endsWith(path.sep)) {
    return folderPath
  }
  return `${folderPath}${path.sep}`
}

function isPathDirectlyIn(filePath: string, folderPath: string): boolean {
  return filePath === folderPath || path.dirname(filePath) === folderPath
}

function isPathWithin(filePath: string, folderPath: string): boolean {
  return (
    filePath === folderPath ||
    filePath.startsWith(withTrailingSeparator(folderPath))
  )
}

export { isPathDirectlyIn, isPathWithin }
