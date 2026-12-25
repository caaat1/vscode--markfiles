function describeFileCount(count: number): string {
  if (count === 1) {
    return '1 file'
  }
  return `${String(count)} files`
}

const message = {
  button: {
    markAll: 'Mark all',
    no: 'No',
    unmarkAll: 'Unmark all',
    yes: 'Yes',
  },
  detail: {
    markAll: (unmarkedCount: number, fileCount: number): string =>
      `Unmarked now: ${String(unmarkedCount)} ` +
      `of ${describeFileCount(fileCount)}. ` +
      'Once all are marked, which ones they were is lost.',
    markedNow: (count: number): string =>
      `Marked now: ${describeFileCount(count)}.`,
    markedNowKeptInSubfolder: (count: number, keptCount: number): string =>
      `Marked now: ${describeFileCount(count)}. ` +
      `Subfolders keep their ${describeFileCount(keptCount)} marked.`,
    markedNowPartInSubfolder: (count: number, partCount: number): string =>
      `Marked now: ${describeFileCount(count)}, ` +
      `${String(partCount)} of them in subfolders.`,
  },
  iconPick: {
    current: (icon: string): string => `Marked files show ${icon} now`,
    name: {
      checkMark: 'Check mark',
      dot: 'Dot',
      eye: 'Eyes',
      pushPin: 'Push pin (default)',
      star: 'Star',
    },
    other: 'Other…',
  },
  input: {
    exportName: {
      placeHolder: 'File name',
      prompt: 'Please enter a name for the exported file',
    },
    icon: {
      problem: 'Enter one or two characters; an emoji counts as one',
      prompt: 'Type or paste the symbol for marked files',
    },
  },
  notice: {
    allMarked: (place: string): string =>
      `All files ${place} are marked already`,
    hiddenFromExplorerMenu:
      'The commands stay in the command palette, under Mark & Pin Files',
    hiddenMarkedFileView:
      'To bring the view back, run Show the Marked Files view ' +
      'from the command palette',
    iconNotShown:
      'Files are marked by color only now. To see the symbol, ' +
      'set markFilesPlus.colorMarkedFile to icon or both',
    loadedFromScopeFile: 'Loaded marked files from scope file(s)',
    noFile: (place: string): string => `No files ${place}`,
    noFileOnlyInSubfolder: (place: string): string =>
      `No files ${place}, only in its subfolders`,
    noTarget: {
      file: 'Select a file in the explorer first',
      folder: 'Select a folder in the explorer first',
      selection: 'Select files or folders in the explorer first',
    },
    noneMarked: (place: string): string => `No files are marked ${place}`,
    noneMarkedOnlyInSubfolder: (place: string): string =>
      `No files are marked ${place}, only in its subfolders`,
  },
  output: {
    line: {
      exportStarted: 'Exporting marked files to scope file',
      exportingTo: (fsPath: string): string =>
        `Exporting marked files to file ${fsPath}`,
      loadedFromStorage: 'Loaded files from workspace storage',
      loadedPatternFrom: (fsPath: string): string =>
        `Loaded patterns from ${fsPath}`,
      marked: (count: number, place: string): string =>
        `Marked ${describeFileCount(count)} ${place}`,
      noFolderOpen: 'No opened project - aborting',
      unmarked: (count: number, place: string): string =>
        `Unmarked ${describeFileCount(count)} ${place}`,
    },
    name: 'Mark & Pin Files',
  },
  place: {
    named: (name: string): string => `in ${name}`,
    selection: 'in the selection',
    withSubfolder: (place: string): string => `${place} and its subfolders`,
    workspace: 'in the workspace',
  },
  question: {
    markAll: (place: string): string => `Mark all files ${place}?`,
    overwriteScopeFile:
      'This operation will overwrite the existing scope file. ' +
      'Do you want to continue?',
    reloadFromScopeFile:
      'This operation will clear all marked files. Do you want to continue?',
    unmarkAll: (place: string): string => `Unmark all files ${place}?`,
  },
  tooltip: {
    marked: 'This file is marked',
  },
  view: {
    open: 'Open file',
    title: (count: number): string => `Marked Files (${String(count)})`,
  },
} as const

export { message }
