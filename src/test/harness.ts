import { ok } from 'node:assert/strict'
import path from 'node:path'
import {
  type ExtensionContext,
  type Memento,
  type MessageOptions,
  Uri,
  commands,
  env,
  extensions,
  window,
  workspace,
} from 'vscode'

import { extensionId, markedPathMapContextKey } from '../manifest.ts'
import { message } from '../message.ts'

import { compareByCodeUnit } from './fixture.ts'
import { isObject } from './object.ts'

type TestHarnessExecuteCommand = typeof commands.executeCommand

type TestHarnessWindow = Readonly<
  Pick<
    typeof window,
    | 'showInformationMessage'
    | 'showInputBox'
    | 'showQuickPick'
    | 'showWarningMessage'
  >
>

type TestHarnessPickFake = Readonly<{
  showQuickPick: (itemList: unknown) => Thenable<unknown>
}>

type TestHarnessWindowFake = Omit<TestHarnessWindow, 'showQuickPick'> &
  TestHarnessPickFake

function isHolding(value: unknown, markedPath: string): boolean {
  return isObject(value) && Object.hasOwn(value, markedPath)
}

class TestHarness {
  public readonly detailList: (string | undefined)[] = []

  public readonly informationList: string[] = []

  public readonly published: unknown[] = []

  public readonly warningList: string[] = []

  #answer: string | undefined

  #executeCommand: TestHarnessExecuteCommand | undefined

  #input: string | undefined

  #nextPublished: PromiseWithResolvers<unknown> = Promise.withResolvers()

  #pick: string | undefined

  #root: Uri | undefined

  #selection: readonly string[] | undefined

  #storage: Memento | undefined

  #window: TestHarnessWindow | undefined

  public get root(): Uri {
    ok(this.#root !== undefined)
    return this.#root
  }

  public get storage(): Memento {
    ok(this.#storage !== undefined)
    return this.#storage
  }

  public answer(value: string | undefined): void {
    this.#answer = value
  }

  public enter(value: string | undefined): void {
    this.#input = value
  }

  public pick(label: string): void {
    this.#pick = label
  }

  public readMarkList(): readonly string[] {
    return this.storage
      .keys()
      .map((key) =>
        path.relative(this.root.fsPath, key).split(path.sep).join('/')
      )
      .toSorted(compareByCodeUnit)
  }

  public async reset(): Promise<undefined> {
    this.answer(message.button.unmarkAll)
    await commands.executeCommand('markFilesPlus.unmarkEveryFileInWorkspace')
    this.#answer = undefined
    this.#input = undefined
    this.#pick = undefined
    this.#selection = undefined
    this.detailList.length = 0
    this.informationList.length = 0
    this.published.length = 0
    this.warningList.length = 0
  }

  public async runOn(
    command: string,
    ...itemList: readonly string[]
  ): Promise<undefined> {
    const [first] = itemList
    ok(first !== undefined)
    await commands.executeCommand(
      `markFilesPlus.${command}`,
      this.uriOf(first),
      itemList.map((item) => this.uriOf(item))
    )
  }

  public select(...itemList: readonly string[]): void {
    this.#selection = itemList.map((item) => this.uriOf(item).fsPath)
  }

  public async start(): Promise<undefined> {
    const [folder] = workspace.workspaceFolders ?? []
    const extension = extensions.getExtension<ExtensionContext>(extensionId)
    ok(folder !== undefined && extension !== undefined)
    const { uri } = folder
    const { workspaceState } = await extension.activate()
    this.#root = uri
    this.#storage = workspaceState
    this.#fakeWindow()
    this.#fakeExecuteCommand()
  }

  public stop(): void {
    Object.assign(window, this.#window)
    Object.assign(commands, { executeCommand: this.#executeCommand })
  }

  public uriOf(file: string): Uri {
    return Uri.joinPath(this.root, file)
  }

  public async waitForPublished(markedPath: string): Promise<undefined> {
    const value = await this.#nextPublished.promise
    if (!isHolding(value, markedPath)) {
      await this.waitForPublished(markedPath)
    }
  }

  #buildWindowFake(): TestHarnessWindowFake {
    return {
      showInformationMessage: (text: string): Thenable<string | undefined> => {
        this.informationList.push(text)
        return Promise.resolve(this.#answer)
      },
      showInputBox: (): Thenable<string | undefined> =>
        Promise.resolve(this.#input),
      showQuickPick: (itemList: unknown): Thenable<unknown> =>
        this.#pickItem(itemList),
      showWarningMessage: (
        text: string,
        options?: Readonly<MessageOptions>
      ): Thenable<string | undefined> => {
        this.warningList.push(text)
        this.detailList.push(options?.detail)
        return Promise.resolve(this.#answer)
      },
    }
  }

  #fakeExecuteCommand(): void {
    const { executeCommand } = commands
    this.#executeCommand = executeCommand
    Object.assign(commands, {
      executeCommand: async (
        command: string,
        ...rest: readonly unknown[]
      ): Promise<unknown> => {
        if (command === 'copyFilePath' && this.#selection !== undefined) {
          await env.clipboard.writeText(this.#selection.join('\r\n'))
          return undefined
        }
        const result: unknown = await executeCommand(command, ...rest)
        this.#record(command, rest)
        return result
      },
    })
  }

  #fakeWindow(): void {
    this.#window = {
      showInformationMessage: window.showInformationMessage,
      showInputBox: window.showInputBox,
      showQuickPick: window.showQuickPick,
      showWarningMessage: window.showWarningMessage,
    }
    Object.assign(window, this.#buildWindowFake())
  }

  #pickItem(itemList: unknown): Thenable<unknown> {
    ok(Array.isArray(itemList))
    const choiceList: readonly unknown[] = itemList
    return Promise.resolve(
      choiceList.find(
        (item) => isObject(item) && Reflect.get(item, 'label') === this.#pick
      )
    )
  }

  #record(command: string, rest: readonly unknown[]): void {
    const [key, value] = rest
    if (command !== 'setContext' || key !== markedPathMapContextKey) {
      return
    }
    this.published.push(value)
    this.#nextPublished.resolve(value)
    this.#nextPublished = Promise.withResolvers()
  }
}

function useTestHarness(): TestHarness {
  const harness = new TestHarness()
  suiteSetup(async () => {
    await harness.start()
  })
  setup(async () => {
    await harness.reset()
  })
  suiteTeardown(() => {
    harness.stop()
  })
  return harness
}

export { type TestHarness, useTestHarness }
