import path from 'node:path'

import ignore from 'ignore'
import {
  type OutputChannel,
  RelativePattern,
  Uri,
  window,
  workspace,
} from 'vscode'

import type { MarkStore } from './markStore.ts'
import { isExisting } from './workspaceFile.ts'

type ScopeFileExport = Readonly<{
  lineList: readonly string[]
  uri: Readonly<Uri>
}>

async function isOverwriteConfirmed(
  exportList: readonly ScopeFileExport[]
): Promise<boolean> {
  const existingList = await Promise.all(
    exportList.map(async ({ uri }) => await isExisting(uri))
  )
  if (!existingList.includes(true)) {
    return true
  }
  const answer = await window.showInformationMessage(
    'This operation will overwrite the existing scope file. ' +
      'Do you want to continue?',
    'Yes',
    'No'
  )
  return answer === 'Yes'
}

function toScopePath(root: Readonly<Uri>, file: Readonly<Uri>): string {
  return path.relative(root.fsPath, file.fsPath).split(path.sep).join('/')
}

function trimLeadingDotSlash(pattern: string): string {
  if (pattern.startsWith('./')) {
    return pattern.slice('./'.length)
  }
  return pattern
}

class ScopeFile {
  readonly #output: Readonly<OutputChannel>

  readonly #store: Readonly<MarkStore>

  public constructor(
    store: Readonly<MarkStore>,
    output: Readonly<OutputChannel>
  ) {
    this.#store = store
    this.#output = output
  }

  public async export(): Promise<undefined> {
    this.#output.appendLine('Exporting marked files to scope file')
    const name = await window.showInputBox({
      placeHolder: 'File name',
      prompt: 'Please enter a name for the exported file',
      value: 'scope',
    })
    if (name === undefined || name === '') {
      return
    }
    const exportList = this.#readExportList(name)
    if (await isOverwriteConfirmed(exportList)) {
      await Promise.all(
        exportList.map(async (each) => {
          await this.#write(each)
        })
      )
    }
  }

  public async load(): Promise<undefined> {
    await Promise.all(
      (workspace.workspaceFolders ?? []).map(async ({ uri }) => {
        await this.#loadIn(uri)
      })
    )
  }

  public async reload(): Promise<undefined> {
    const answer = await window.showInformationMessage(
      'This operation will clear all marked files. Do you want to continue?',
      'Yes',
      'No'
    )
    if (answer !== 'Yes') {
      return
    }
    await this.#store.clear()
    await this.load()
    await window.showInformationMessage(
      'Loaded marked files from scope file(s)'
    )
  }

  async #loadIn(root: Readonly<Uri>): Promise<undefined> {
    const scopeUri = Uri.joinPath(root, 'scope.txt')
    if (!(await isExisting(scopeUri))) {
      return
    }
    const decoder = new TextDecoder()
    const text = decoder.decode(await workspace.fs.readFile(scopeUri))
    const matcher = ignore().add(
      text.split(/\r?\n/v).map((pattern) => trimLeadingDotSlash(pattern))
    )
    const fileList = await workspace.findFiles(
      new RelativePattern(root, '**/*')
    )
    this.#output.appendLine(`Loaded patterns from ${scopeUri.fsPath}`)
    await this.#store.mark(
      fileList.filter((file) => matcher.ignores(toScopePath(root, file)))
    )
  }

  #readExport(root: Readonly<Uri>, name: string): ScopeFileExport {
    const pathList = this.#store
      .readPathList()
      .filter(
        (markedPath) =>
          workspace.getWorkspaceFolder(Uri.file(markedPath))?.uri.fsPath ===
          root.fsPath
      )
    return {
      lineList: pathList.map((markedPath) =>
        toScopePath(root, Uri.file(markedPath))
      ),
      uri: Uri.joinPath(root, `${name}.txt`),
    }
  }

  #readExportList(name: string): readonly ScopeFileExport[] {
    const folderList = workspace.workspaceFolders ?? []
    if (folderList.length === 0) {
      this.#output.appendLine('No opened project - aborting')
    }
    return folderList
      .map(({ uri }) => this.#readExport(uri, name))
      .filter(({ lineList }) => lineList.length > 0)
  }

  async #write({ lineList, uri }: ScopeFileExport): Promise<undefined> {
    this.#output.appendLine(`Exporting marked files to file ${uri.fsPath}`)
    const encoder = new TextEncoder()
    await workspace.fs.writeFile(uri, encoder.encode(lineList.join('\n')))
  }
}

export { ScopeFile }
