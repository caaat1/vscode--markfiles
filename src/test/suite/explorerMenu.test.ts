import { deepStrictEqual, strictEqual } from 'node:assert/strict'
import { ConfigurationTarget, commands, workspace } from 'vscode'

import { configSection, explorerMenuSettingName } from '../../manifest.ts'
import { message } from '../../message.ts'
import { useTestHarness } from '../harness.ts'

function isShown(): boolean | undefined {
  return workspace
    .getConfiguration(configSection)
    .get<boolean>(explorerMenuSettingName)
}

async function writeSetting(
  value: boolean | undefined,
  target: ConfigurationTarget
): Promise<undefined> {
  await workspace
    .getConfiguration(configSection)
    .update(explorerMenuSettingName, value, target)
}

suite("Showing the commands in the explorer's context menu", () => {
  const harness = useTestHarness()

  teardown(async () => {
    await writeSetting(undefined, ConfigurationTarget.Workspace)
    await writeSetting(undefined, ConfigurationTarget.Global)
  })

  test('The commands are shown by default', () => {
    strictEqual(isShown(), true)
  })

  test('Hiding says where the commands stay, and showing undoes it', async () => {
    await commands.executeCommand('markFilesPlus.hideFromExplorerMenu')
    strictEqual(isShown(), false)
    deepStrictEqual(harness.informationList, [
      message.notice.hiddenFromExplorerMenu,
    ])
    await commands.executeCommand('markFilesPlus.showInExplorerMenu')
    strictEqual(isShown(), true)
  })

  test("Showing overrides a workspace's own setting", async () => {
    await writeSetting(false, ConfigurationTarget.Workspace)
    await commands.executeCommand('markFilesPlus.showInExplorerMenu')
    strictEqual(isShown(), true)
  })
})
