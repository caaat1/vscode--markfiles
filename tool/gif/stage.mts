import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { access, mkdir, mkdtemp, readdir, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

import { downloadAndUnzipVSCode } from '@vscode/test-electron'
import {
  type ElectronApplication,
  type Page,
  _electron as electron,
} from 'playwright-core'

import { message } from './message.mts'

type GifStage = Readonly<{
  executablePath: string
  extensionPath: string
  rootPath: string
}>

type GifScenePath = Readonly<{ demoPath: string; userPath: string }>

type GifSession = Readonly<{ app: ElectronApplication; page: Page }>

const vscodeVersion = '1.151.1'

const viewportSize = { height: 640, width: 800 } as const

const startSettleMs = 2000

const demoFolderName = 'demo'

const electronRunAsNodeKey = 'ELECTRON_RUN_AS_NODE'

const demoFileList = [
  ['doc/faq.md', '# FAQ\n\n**Can I change an order?** Until it ships.\n'],
  ['doc/guide.md', '# Guide\n\nAdd an item to the cart, then check out.\n'],
  ['package.json', '{\n  "name": "demo",\n  "private": true\n}\n'],
  ['readme.md', '# Demo\n\nA small shop, for showing Mark & Pin Files.\n'],
  [
    'src/cart/cart.ts',
    'export type Cart = { itemList: string[] }\n\n' +
      'export function createCart(): Cart {\n  return { itemList: [] }\n}\n',
  ],
  [
    'src/cart/item.ts',
    'export type Item = { name: string; priceCents: number }\n',
  ],
  [
    'src/cart/price.ts',
    'export function formatPrice(cents: number): string {\n' +
      '  return (cents / 100).toFixed(2)\n}\n',
  ],
  ['src/index.ts', "export const shopName = 'Demo'\n"],
  [
    'src/user/address.ts',
    'export type Address = { city: string; street: string }\n',
  ],
  ['src/user/user.ts', 'export type User = { email: string; name: string }\n'],
  [
    'src/util/date.ts',
    'export function formatDate(date: Date): string {\n' +
      '  return date.toISOString().slice(0, 10)\n}\n',
  ],
  [
    'src/util/text.ts',
    'export function capitalize(text: string): string {\n' +
      '  return text.charAt(0).toUpperCase() + text.slice(1)\n}\n',
  ],
] as const

const userSettingMap = {
  'chat.disableAIFeatures': true,
  'editor.minimap.enabled': false,
  'explorer.compactFolders': false,
  'extensions.autoCheckUpdates': false,
  'extensions.autoUpdate': false,
  'telemetry.telemetryLevel': 'off',
  'update.mode': 'none',
  'window.commandCenter': false,
  'window.dialogStyle': 'custom',
  'window.menuStyle': 'custom',
  'workbench.enableExperiments': false,
  'workbench.hover.delay': 60_000,
  'workbench.layoutControl.enabled': false,
  'workbench.list.openMode': 'doubleClick',
  'workbench.secondarySideBar.defaultVisibility': 'hidden',
  'workbench.startupEditor': 'none',
  'workbench.tips.enabled': false,
} as const

async function isExisting(filePath: string): Promise<boolean> {
  try {
    await access(filePath)
    return true
  } catch {
    return false
  }
}

async function readCliPath(executablePath: string): Promise<string> {
  const installPath = path.dirname(executablePath)
  const cliTail = path.join('resources', 'app', 'out', 'cli.js')
  const nameList = await readdir(installPath)
  try {
    return await Promise.any(
      nameList.map(async (name) => {
        const cliPath = path.join(installPath, name, cliTail)
        await access(cliPath)
        return cliPath
      })
    )
  } catch (error) {
    throw new Error(message.error.cliMissing(installPath), { cause: error })
  }
}

async function installExtension(
  stage: GifStage,
  vsixPath: string
): Promise<undefined> {
  const child = spawn(
    stage.executablePath,
    [
      await readCliPath(stage.executablePath),
      `--extensions-dir=${stage.extensionPath}`,
      `--user-data-dir=${path.join(stage.rootPath, 'install')}`,
      '--install-extension',
      vsixPath,
    ],
    { env: { [electronRunAsNodeKey]: '1' }, stdio: 'ignore' }
  )
  await once(child, 'exit')
  if (child.exitCode !== 0) {
    throw new Error(message.error.installFailed(vsixPath))
  }
}

async function writeGifStage(vsixPath: string): Promise<GifStage> {
  if (!(await isExisting(vsixPath))) {
    throw new Error(message.error.vsixMissing(vsixPath))
  }
  const rootPath = await mkdtemp(path.join(os.tmpdir(), 'mark-files-plus-gif-'))
  const stage = {
    executablePath: await downloadAndUnzipVSCode(vscodeVersion),
    extensionPath: path.join(rootPath, 'extension'),
    rootPath,
  }
  await installExtension(stage, vsixPath)
  return stage
}

async function writeDemoFile(demoPath: string): Promise<undefined> {
  await Promise.all(
    demoFileList.map(async ([file, text]) => {
      const filePath = path.join(demoPath, file)
      await mkdir(path.dirname(filePath), { recursive: true })
      await writeFile(filePath, text)
    })
  )
}

async function writeUserSetting(userPath: string): Promise<undefined> {
  const settingPath = path.join(userPath, 'User', 'settings.json')
  await mkdir(path.dirname(settingPath), { recursive: true })
  await writeFile(settingPath, JSON.stringify(userSettingMap))
}

async function writeScene(
  stage: GifStage,
  sceneName: string
): Promise<GifScenePath> {
  const scenePath = path.join(stage.rootPath, sceneName)
  const demoPath = path.join(scenePath, demoFolderName)
  const userPath = path.join(scenePath, 'user')
  await writeDemoFile(demoPath)
  await writeUserSetting(userPath)
  return { demoPath, userPath }
}

async function openGifSession(
  stage: GifStage,
  sceneName: string
): Promise<GifSession> {
  const { demoPath, userPath } = await writeScene(stage, sceneName)
  const app = await electron.launch({
    args: [
      `--user-data-dir=${userPath}`,
      `--extensions-dir=${stage.extensionPath}`,
      '--disable-features=CalculateNativeWinOcclusion',
      '--disable-workspace-trust',
      '--skip-welcome',
      '--skip-release-notes',
      '--new-window',
      demoPath,
    ],
    executablePath: stage.executablePath,
  })
  const page = await app.firstWindow()
  await page.setViewportSize(viewportSize)
  await page
    .locator('.explorer-folders-view .monaco-list-row')
    .first()
    .waitFor()
  await page.waitForTimeout(startSettleMs)
  return { app, page }
}

export { type GifSession, type GifStage, openGifSession, writeGifStage }
