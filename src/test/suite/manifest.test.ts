import { deepStrictEqual, ok, strictEqual } from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { type Extension, commands, extensions } from 'vscode'

import {
  configSection,
  explorerMenuContextKey,
  extensionId,
  markedFileColorId,
  markedFileIconSettingName,
  markedFileViewContextKey,
  markedFileViewId,
  markedPathMapContextKey,
} from '../../manifest.ts'
import { describeIconProblem } from '../../markedFileIcon.ts'
import { message } from '../../message.ts'
import { isObject } from '../object.ts'

type ManifestMenuItem = Readonly<{ command: string; when?: string }>

type ManifestView = Readonly<{ id: string; when?: string }>

type ManifestMenuMap = Readonly<{
  commandPalette: readonly ManifestMenuItem[]
  'explorer/context': readonly ManifestMenuItem[]
}>

type ManifestContributes = Readonly<{
  colors: readonly Readonly<{ id: string }>[]
  commands: readonly Readonly<{ category?: string; command: string }>[]
  configuration: Readonly<{ properties: Readonly<Record<string, unknown>> }>
  menus: ManifestMenuMap
  views: Readonly<{ explorer: readonly ManifestView[] }>
}>

type Manifest = Readonly<{
  contributes: ManifestContributes
  dependencies: Readonly<Record<string, string>>
  displayName: string
  files: readonly string[]
  name: string
  publisher: string
}>

type WhenContext = Readonly<Record<string, unknown>>

const iconSampleList = [
  '📌',
  '●',
  'M',
  'OK',
  '✅✅',
  '⚠️',
  '👍🏽',
  '👨‍💻',
  '1️⃣',
  '🇳🇱',
  '',
  '  ',
  'abc',
  '✅✅✅',
]

const file = '/workspace/src/a.txt'

const folder = '/workspace/src'

const folderCommandList = [
  'markFilesPlus.markEveryFileInFolder',
  'markFilesPlus.markEveryFileInFolderRecursively',
  'markFilesPlus.unmarkEveryFileInFolder',
  'markFilesPlus.unmarkEveryFileInFolderRecursively',
]

const selectionCommandList = [
  'markFilesPlus.markSelection',
  'markFilesPlus.markSelectionRecursively',
  'markFilesPlus.unmarkSelection',
  'markFilesPlus.unmarkSelectionRecursively',
]

const contextBySituation: Readonly<Record<string, WhenContext>> = {
  'one file, before any mark is published': { resourcePath: file },
  'one folder': {
    explorerResourceIsFolder: true,
    [markedPathMapContextKey]: {},
    resourcePath: folder,
  },
  'one folder at the path of a marked file it replaced': {
    explorerResourceIsFolder: true,
    [markedPathMapContextKey]: { [folder]: true },
    resourcePath: folder,
  },
  'one marked file': {
    [markedPathMapContextKey]: { [file]: true },
    resourcePath: file,
  },
  'one unmarked file': { [markedPathMapContextKey]: {}, resourcePath: file },
  'several items, right-clicked on a folder': {
    explorerResourceIsFolder: true,
    listMultiSelection: true,
    [markedPathMapContextKey]: {},
    resourcePath: folder,
  },
  'several items, right-clicked on a marked file': {
    listMultiSelection: true,
    [markedPathMapContextKey]: { [file]: true },
    resourcePath: file,
  },
}

const offeredCommandListBySituation: Readonly<
  Record<string, readonly string[]>
> = {
  'one file, before any mark is published': ['markFilesPlus.markFile'],
  'one folder': folderCommandList,
  'one folder at the path of a marked file it replaced': folderCommandList,
  'one marked file': ['markFilesPlus.unmarkFile'],
  'one unmarked file': ['markFilesPlus.markFile'],
  'several items, right-clicked on a folder': selectionCommandList,
  'several items, right-clicked on a marked file': selectionCommandList,
}

function isIn(item: unknown, source: unknown): boolean {
  if (typeof item !== 'string') {
    return false
  }
  if (Array.isArray(source)) {
    return source.includes(item)
  }
  return isObject(source) && Object.hasOwn(source, item)
}

function isManifest(value: unknown): value is Manifest {
  return (
    isObject(value) &&
    Object.hasOwn(value, 'contributes') &&
    Object.hasOwn(value, 'dependencies') &&
    Object.hasOwn(value, 'displayName') &&
    Object.hasOwn(value, 'files') &&
    Object.hasOwn(value, 'name') &&
    Object.hasOwn(value, 'publisher')
  )
}

async function readPackageDependencyList(
  root: string,
  name: string
): Promise<readonly string[]> {
  const packagePath = path.join(root, 'node_modules', name, 'package.json')
  const parsed: unknown = JSON.parse(await readFile(packagePath, 'utf8'))
  ok(isObject(parsed))
  const dependencyMap: unknown = Reflect.get(parsed, 'dependencies') ?? {}
  ok(isObject(dependencyMap))
  return Object.keys(dependencyMap)
}

async function readRuntimeDependencyList(
  root: string,
  nameList: readonly string[],
  knownList: readonly string[] = []
): Promise<readonly string[]> {
  const unseenList = [...new Set(nameList)].filter(
    (name) => !knownList.includes(name)
  )
  if (unseenList.length === 0) {
    return knownList
  }
  const nextList = await Promise.all(
    unseenList.map(async (name) => await readPackageDependencyList(root, name))
  )
  return await readRuntimeDependencyList(root, nextList.flat(), [
    ...knownList,
    ...unseenList,
  ])
}

function isMembershipTrue(
  item: string,
  rest: readonly string[],
  context: WhenContext
): boolean {
  const source = rest.at(-1) ?? ''
  const operator = rest.slice(0, -1).join(' ')
  if (operator === 'in') {
    return isIn(context[item], context[source])
  }
  if (operator === 'not in') {
    return !isIn(context[item], context[source])
  }
  throw new Error(`The test's model of when clauses lacks "${operator}"`)
}

function isTruthy(value: unknown): boolean {
  return value !== undefined && value !== false
}

function isWhenTermTrue(term: string, context: WhenContext): boolean {
  const [subject = '', ...rest] = term.split(/\s+/v)
  if (rest.length > 0) {
    return isMembershipTrue(subject, rest, context)
  }
  if (subject.startsWith('!')) {
    return !isTruthy(context[subject.slice(1)])
  }
  return isTruthy(context[subject])
}

function isWhenTrue(when: string | undefined, context: WhenContext): boolean {
  return (
    when === undefined ||
    when.split('&&').every((term) => isWhenTermTrue(term.trim(), context))
  )
}

function readExtension(): Extension<unknown> {
  const extension: Extension<unknown> | undefined =
    extensions.getExtension(extensionId)
  ok(extension !== undefined)
  return extension
}

function readManifest(): Manifest {
  const extension: Readonly<{ packageJSON: unknown }> = readExtension()
  const { packageJSON: manifest } = extension
  ok(isManifest(manifest))
  return manifest
}

suite('Manifest', () => {
  const { contributes, dependencies, displayName, files, name, publisher } =
    readManifest()

  test('The manifest names the extension the code looks up', () => {
    deepStrictEqual(`${publisher}.${name}`, extensionId)
  })

  test('Every command the manifest contributes is registered', async () => {
    await readExtension().activate()
    const registered = new Set(await commands.getCommands(true))
    const unregistered = contributes.commands
      .map(({ command }) => command)
      .filter((command) => !registered.has(command))
    deepStrictEqual(unregistered, [])
  })

  test("The command palette offers every command under the extension's name", () => {
    const unnamed = contributes.commands
      .filter(({ category }) => category !== displayName)
      .map(({ command }) => command)
    deepStrictEqual(unnamed, [])
  })

  test('Every setting the manifest contributes is in the section the code reads', () => {
    const outside = Object.keys(contributes.configuration.properties).filter(
      (key) => !key.startsWith(`${configSection}.`)
    )
    deepStrictEqual(outside, [])
  })

  test('The manifest contributes the colour the code marks files with', () => {
    deepStrictEqual(
      contributes.colors.map(({ id }) => id),
      [markedFileColorId]
    )
  })

  test('The package ships every runtime dependency, and the ones they need', async () => {
    const runtimeList = await readRuntimeDependencyList(
      readExtension().extensionPath,
      Object.keys(dependencies)
    )
    const unshipped = runtimeList.filter(
      (dependency) => !files.includes(`node_modules/${dependency}/`)
    )
    deepStrictEqual(unshipped, [])
  })
})

suite('Manifest: the symbol for marked files', () => {
  const { contributes } = readManifest()

  test('The setting explains a refused symbol as the command does', () => {
    const setting: unknown = Reflect.get(
      contributes.configuration.properties,
      `${configSection}.${markedFileIconSettingName}`
    )
    ok(isObject(setting))
    strictEqual(
      Reflect.get(setting, 'patternErrorMessage'),
      message.input.icon.problem
    )
  })
})

suite('Manifest: the pattern of the symbol setting', () => {
  const { contributes } = readManifest()

  test('The setting accepts and refuses the symbols the command does', () => {
    const setting: unknown = Reflect.get(
      contributes.configuration.properties,
      `${configSection}.${markedFileIconSettingName}`
    )
    ok(isObject(setting))
    const patternText = String(Reflect.get(setting, 'pattern'))

    /* eslint-disable-next-line security/detect-non-literal-regexp --
       the pattern comes from our own package.json, no outside input
       (user, 2026-12-25) */
    const pattern = new RegExp(patternText, 'v')
    const acceptedList = iconSampleList.filter((icon) => pattern.test(icon))
    deepStrictEqual(
      acceptedList,
      iconSampleList.filter((icon) => describeIconProblem(icon) === undefined)
    )
    ok(acceptedList.length > 0 && acceptedList.length < iconSampleList.length)
  })
})

suite('Manifest: the Marked Files view', () => {
  const { contributes } = readManifest()

  test('The manifest contributes the view the code fills, under its setting', () => {
    deepStrictEqual(
      contributes.views.explorer.map(({ id, when }) => [id, when]),
      [[markedFileViewId, markedFileViewContextKey]]
    )
  })
})

suite('Manifest: the command palette', () => {
  const { contributes } = readManifest()

  test('The command palette hides only the switch commands that would change nothing', () => {
    const hiddenListByState = [true, false].map((isShown) =>
      contributes.menus.commandPalette
        .filter(
          ({ when }) =>
            !isWhenTrue(when, {
              [explorerMenuContextKey]: isShown,
              [markedFileViewContextKey]: isShown,
            })
        )
        .map(({ command }) => command)
    )
    deepStrictEqual(hiddenListByState, [
      ['markFilesPlus.showInExplorerMenu', 'markFilesPlus.showMarkedFileView'],
      [
        'markFilesPlus.hideFromExplorerMenu',
        'markFilesPlus.hideMarkedFileView',
      ],
    ])
  })
})

suite("Manifest: the explorer's context menu", () => {
  const {
    contributes: { menus },
  } = readManifest()
  const { 'explorer/context': explorerMenu } = menus

  test("The explorer's context menu checks marks in the context key the code publishes", () => {
    const keyList = explorerMenu.flatMap(({ when = '' }) =>
      Array.from(
        when.matchAll(/\bin\s+(?<key>\S+)/gv),
        ({ groups }) => groups?.['key']
      )
    )
    ok(keyList.length > 0)
    deepStrictEqual([...new Set(keyList)], [markedPathMapContextKey])
  })

  test("The explorer's context menu offers the commands that fit what is selected", () => {
    const offered = Object.fromEntries(
      Object.entries(contextBySituation).map(([situation, context]) => [
        situation,
        explorerMenu
          .filter(({ when }) =>
            isWhenTrue(when, { ...context, [explorerMenuContextKey]: true })
          )
          .map(({ command }) => command),
      ])
    )
    deepStrictEqual(offered, offeredCommandListBySituation)
  })

  test("The explorer's context menu offers nothing once the commands are hidden", () => {
    const offered = Object.values(contextBySituation).flatMap((context) =>
      explorerMenu.filter(({ when }) =>
        isWhenTrue(when, { ...context, [explorerMenuContextKey]: false })
      )
    )
    deepStrictEqual(offered, [])
  })
})
