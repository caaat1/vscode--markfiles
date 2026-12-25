import { window } from 'vscode'

import { explorerMenuSettingName } from './manifest.ts'
import { message } from './message.ts'
import { writeSetting } from './setting.ts'

async function hideFromExplorerMenu(): Promise<undefined> {
  await writeSetting(explorerMenuSettingName, false)
  await window.showInformationMessage(message.notice.hiddenFromExplorerMenu)
}

async function showInExplorerMenu(): Promise<undefined> {
  await writeSetting(explorerMenuSettingName, true)
}

export { hideFromExplorerMenu, showInExplorerMenu }
