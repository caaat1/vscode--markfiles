import {
  EventEmitter,
  FileType,
  type Memento,
  Uri,
  commands,
  workspace,
} from 'vscode'

import { isPathWithin } from './folderPath.ts'
import { markedPathMapContextKey } from './manifest.ts'

type MarkStoreChangeEvent = EventEmitter<Uri[]>['event']

class MarkStore {
  readonly #changeEmitter = new EventEmitter<Uri[]>()

  readonly #markedPathSet = new Set<string>()

  readonly #storage: Readonly<Memento>

  public constructor(storage: Readonly<Memento>) {
    this.#storage = storage
  }

  public get onDidChange(): MarkStoreChangeEvent {
    return this.#changeEmitter.event
  }

  public async clear(): Promise<undefined> {
    await this.unmark(this.readPathList())
  }

  public dispose(): void {
    this.#changeEmitter.dispose()
  }

  public isMarked(markedPath: string): boolean {
    return this.#markedPathSet.has(markedPath)
  }

  public async load(): Promise<number> {
    const storedPathList = this.#storage.keys()
    for (const storedPath of storedPathList) {
      this.#markedPathSet.add(storedPath)
    }
    this.refresh()
    await this.#publish()
    return storedPathList.length
  }

  public async mark(uriList: readonly Readonly<Uri>[]): Promise<undefined> {
    for (const uri of uriList) {
      this.#markedPathSet.add(uri.fsPath)
    }
    await Promise.all(
      uriList.map(async (uri) => {
        await this.#storage.update(uri.fsPath, true)
      })
    )
    this.#changeEmitter.fire([...uriList])
    await this.#publish()
  }

  public readPathList(): readonly string[] {
    return [...new Set([...this.#markedPathSet, ...this.#storage.keys()])]
  }

  public refresh(): void {
    this.#changeEmitter.fire(
      [...this.#markedPathSet].map((markedPath) => Uri.file(markedPath))
    )
  }

  public async rename(
    source: Readonly<Uri>,
    target: Readonly<Uri>
  ): Promise<undefined> {
    const sourcePathList = [...this.#markedPathSet].filter((markedPath) =>
      isPathWithin(markedPath, source.fsPath)
    )
    if (sourcePathList.length === 0) {
      return
    }
    await this.unmark(sourcePathList)
    await this.mark(
      sourcePathList.map((markedPath) =>
        Uri.file(`${target.fsPath}${markedPath.slice(source.fsPath.length)}`)
      )
    )
  }

  public async toggle(uri: Readonly<Uri>): Promise<undefined> {
    const { type } = await workspace.fs.stat(uri)
    if (type !== FileType.File) {
      return
    }
    if (this.isMarked(uri.fsPath)) {
      await this.unmark([uri.fsPath])
      return
    }
    await this.mark([uri])
  }

  public async unmark(pathList: readonly string[]): Promise<undefined> {
    for (const markedPath of pathList) {
      this.#markedPathSet.delete(markedPath)
    }
    await Promise.all(
      pathList.map(async (markedPath) => {
        await this.#storage.update(markedPath, undefined)
      })
    )
    this.#changeEmitter.fire(pathList.map((markedPath) => Uri.file(markedPath)))
    await this.#publish()
  }

  async #publish(): Promise<undefined> {
    await commands.executeCommand(
      'setContext',
      markedPathMapContextKey,
      Object.fromEntries(
        [...this.#markedPathSet].map((markedPath) => [markedPath, true])
      )
    )
  }
}

export { MarkStore, type MarkStoreChangeEvent }
