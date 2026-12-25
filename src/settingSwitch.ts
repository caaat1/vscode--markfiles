import { ConfigurationTarget, workspace } from 'vscode'

import { configSection } from './manifest.ts'

function readConfigTarget(settingName: string): ConfigurationTarget {
  const inspected = workspace
    .getConfiguration(configSection)
    .inspect<boolean>(settingName)
  if (inspected?.workspaceValue === undefined) {
    return ConfigurationTarget.Global
  }
  return ConfigurationTarget.Workspace
}

async function switchSetting(
  settingName: string,
  isOn: boolean
): Promise<undefined> {
  await workspace
    .getConfiguration(configSection)
    .update(settingName, isOn, readConfigTarget(settingName))
}

export { switchSetting }
