type FolderReach = 'recursive' | 'shallow'

function readFolderReachPattern(reach: FolderReach): string {
  if (reach === 'recursive') {
    return '**/*'
  }
  return '*'
}

export { type FolderReach, readFolderReachPattern }
