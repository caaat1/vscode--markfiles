import { ConfigurationTarget, window, workspace } from 'vscode'

import { configSection, explorerMenuSettingName } from './manifest.ts'
import { message } from './message.ts'

function readConfigTarget(): ConfigurationTarget {
  const inspected = workspace
    .getConfiguration(configSection)
    .inspect<boolean>(explorerMenuSettingName)
  if (inspected?.workspaceValue === undefined) {
    return ConfigurationTarget.Global
  }
  return ConfigurationTarget.Workspace
}

async function writeExplorerMenuSetting(isShown: boolean): Promise<undefined> {
  await workspace
    .getConfiguration(configSection)
    .update(explorerMenuSettingName, isShown, readConfigTarget())
}

async function hideFromExplorerMenu(): Promise<undefined> {
  await writeExplorerMenuSetting(false)
  await window.showInformationMessage(message.notice.hiddenFromExplorerMenu)
}

async function showInExplorerMenu(): Promise<undefined> {
  await writeExplorerMenuSetting(true)
}

export { hideFromExplorerMenu, showInExplorerMenu }
