import { window } from 'vscode'

import { explorerMenuSettingName } from './manifest.ts'
import { message } from './message.ts'
import { switchSetting } from './settingSwitch.ts'

async function hideFromExplorerMenu(): Promise<undefined> {
  await switchSetting(explorerMenuSettingName, false)
  await window.showInformationMessage(message.notice.hiddenFromExplorerMenu)
}

async function showInExplorerMenu(): Promise<undefined> {
  await switchSetting(explorerMenuSettingName, true)
}

export { hideFromExplorerMenu, showInExplorerMenu }
