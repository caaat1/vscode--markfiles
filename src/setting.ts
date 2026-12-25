import { ConfigurationTarget, workspace } from 'vscode'

import { configSection } from './manifest.ts'

function readConfigTarget(settingName: string): ConfigurationTarget {
  const inspected = workspace
    .getConfiguration(configSection)
    .inspect(settingName)
  if (inspected?.workspaceValue === undefined) {
    return ConfigurationTarget.Global
  }
  return ConfigurationTarget.Workspace
}

async function writeSetting(
  settingName: string,
  value: boolean | string
): Promise<undefined> {
  await workspace
    .getConfiguration(configSection)
    .update(settingName, value, readConfigTarget(settingName))
}

export { writeSetting }
