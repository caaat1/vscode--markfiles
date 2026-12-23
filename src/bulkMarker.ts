import { type OutputChannel, type Uri, window } from 'vscode'

import {
  describeMarkedDirectly,
  describeMarkedWithin,
  describeNoneMarked,
  describePlace,
} from './describe.ts'
import { isPathDirectlyIn, isPathWithin } from './folderPath.ts'
import type { FolderReach } from './folderReach.ts'
import type { MarkStore } from './markStore.ts'
import { message } from './message.ts'
import { findEveryFileIn, hasFolder } from './workspaceFile.ts'

type BulkMarkerMarkedPathListByReach = Readonly<
  Record<FolderReach, readonly string[]>
>

type BulkMarkerMarkRequest = Readonly<{
  fileList: readonly Readonly<Uri>[]
  place: string
  reach: FolderReach
  unmarkedList: readonly Readonly<Uri>[]
  uriList: readonly Readonly<Uri>[]
}>

type BulkMarkerUnmarkRequest = Readonly<{
  detail: string
  emptyNotice: string
  isConfirming: boolean
  pathList: readonly string[]
  place: string
}>

async function describeNothingToMark({
  fileList,
  place,
  reach,
  unmarkedList,
  uriList,
}: BulkMarkerMarkRequest): Promise<string | undefined> {
  if (unmarkedList.length > 0) {
    return undefined
  }
  if (fileList.length > 0) {
    return message.notice.allMarked(place)
  }
  if (reach === 'recursive') {
    return message.notice.noFile(place)
  }
  const subfolderFileList = await findEveryFileIn(uriList, 'recursive')
  if (subfolderFileList.length > 0) {
    return message.notice.noFileOnlyInSubfolder(place)
  }
  return message.notice.noFile(place)
}

async function isMarkAllConfirmed({
  fileList,
  place,
  unmarkedList,
  uriList,
}: BulkMarkerMarkRequest): Promise<boolean> {
  if (unmarkedList.length === fileList.length || !(await hasFolder(uriList))) {
    return true
  }
  const answer = await window.showWarningMessage(
    message.question.markAll(place),
    {
      detail: message.detail.markAll(unmarkedList.length, fileList.length),
      modal: true,
    },
    message.button.markAll
  )
  return answer === message.button.markAll
}

async function isMarkingWanted(
  request: BulkMarkerMarkRequest
): Promise<boolean> {
  const notice = await describeNothingToMark(request)
  if (notice === undefined) {
    return await isMarkAllConfirmed(request)
  }
  await window.showInformationMessage(notice)
  return false
}

async function isUnmarkAllConfirmed(
  place: string,
  detail: string
): Promise<boolean> {
  const answer = await window.showWarningMessage(
    message.question.unmarkAll(place),
    { detail, modal: true },
    message.button.unmarkAll
  )
  return answer === message.button.unmarkAll
}

class BulkMarker {
  readonly #output: Readonly<OutputChannel>

  readonly #store: Readonly<MarkStore>

  public constructor(
    store: Readonly<MarkStore>,
    output: Readonly<OutputChannel>
  ) {
    this.#store = store
    this.#output = output
  }

  public async markEveryFileIn(
    uriList: readonly Readonly<Uri>[],
    reach: FolderReach
  ): Promise<undefined> {
    const fileList = await findEveryFileIn(uriList, reach)
    const unmarkedList = fileList.filter(
      (file) => !this.#store.isMarked(file.fsPath)
    )
    const place = describePlace(uriList, reach)
    const request = { fileList, place, reach, unmarkedList, uriList }
    if (!(await isMarkingWanted(request))) {
      return
    }
    await this.#store.mark(unmarkedList)
    this.#output.appendLine(
      message.output.line.marked(unmarkedList.length, place)
    )
  }

  public async unmarkEveryFileIn(
    uriList: readonly Readonly<Uri>[],
    reach: FolderReach
  ): Promise<undefined> {
    const place = describePlace(uriList, reach)
    const { recursive, shallow } = this.#readMarkedPathListByReach(uriList)
    const subfolderMarkCount = recursive.length - shallow.length
    const isConfirming = await hasFolder(uriList)
    if (reach === 'recursive') {
      await this.#unmark({
        detail: describeMarkedWithin(recursive.length, subfolderMarkCount),
        emptyNotice: describeNoneMarked(place, 0),
        isConfirming,
        pathList: recursive,
        place,
      })
      return
    }
    await this.#unmark({
      detail: describeMarkedDirectly(shallow.length, subfolderMarkCount),
      emptyNotice: describeNoneMarked(place, subfolderMarkCount),
      isConfirming,
      pathList: shallow,
      place,
    })
  }

  public async unmarkEveryFileInWorkspace(): Promise<undefined> {
    const pathList = this.#store.readPathList()
    await this.#unmark({
      detail: message.detail.markedNow(pathList.length),
      emptyNotice: describeNoneMarked(message.place.workspace, 0),
      isConfirming: true,
      pathList,
      place: message.place.workspace,
    })
  }

  #readMarkedPathListByReach(
    uriList: readonly Readonly<Uri>[]
  ): BulkMarkerMarkedPathListByReach {
    const recursive = this.#store
      .readPathList()
      .filter((markedPath) =>
        uriList.some((uri) => isPathWithin(markedPath, uri.fsPath))
      )
    const shallow = recursive.filter((markedPath) =>
      uriList.some((uri) => isPathDirectlyIn(markedPath, uri.fsPath))
    )
    return { recursive, shallow }
  }

  async #unmark({
    detail,
    emptyNotice,
    isConfirming,
    pathList,
    place,
  }: BulkMarkerUnmarkRequest): Promise<undefined> {
    if (pathList.length === 0) {
      await window.showInformationMessage(emptyNotice)
      return
    }
    if (isConfirming && !(await isUnmarkAllConfirmed(place, detail))) {
      return
    }
    await this.#store.unmark(pathList)
    this.#output.appendLine(
      message.output.line.unmarked(pathList.length, place)
    )
  }
}

export { BulkMarker }
