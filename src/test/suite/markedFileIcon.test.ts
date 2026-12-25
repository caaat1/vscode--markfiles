import { deepStrictEqual, strictEqual } from 'node:assert/strict'
import { ConfigurationTarget, commands, workspace } from 'vscode'

import { configSection, markedFileIconSettingName } from '../../manifest.ts'
import {
  describeIconProblem,
  readMarkedFileIcon,
} from '../../markedFileIcon.ts'
import { message } from '../../message.ts'
import { useTestHarness } from '../harness.ts'

const iconAcceptedList = [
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
] as const

const iconRefusedList = ['', '  ', 'abc', '✅✅✅'] as const

const chooseCommand = 'markFilesPlus.chooseMarkedFileIcon'

async function writeSetting(
  name: string,
  value: string | undefined
): Promise<undefined> {
  await workspace
    .getConfiguration(configSection)
    .update(name, value, ConfigurationTarget.Global)
}

suite('Choosing the symbol for marked files', () => {
  const harness = useTestHarness()

  teardown(async () => {
    await writeSetting(markedFileIconSettingName, undefined)
    await writeSetting('colorMarkedFile', undefined)
  })

  test('A symbol picked from the list becomes the one files are marked with', async () => {
    harness.pick('✅')
    await commands.executeCommand(chooseCommand)
    strictEqual(readMarkedFileIcon(), '✅')
    deepStrictEqual(harness.informationList, [])
  })

  test('Other… takes any symbol, without the spaces around it', async () => {
    harness.pick(message.iconPick.other)
    harness.enter(' 🦊 ')
    await commands.executeCommand(chooseCommand)
    strictEqual(readMarkedFileIcon(), '🦊')
  })

  test('Cancelling the list or the field keeps the symbol', async () => {
    await commands.executeCommand(chooseCommand)
    harness.pick(message.iconPick.other)
    await commands.executeCommand(chooseCommand)
    strictEqual(readMarkedFileIcon(), '📌')
  })

  test('Choosing a symbol says so when files are marked by color only', async () => {
    await writeSetting('colorMarkedFile', 'color')
    harness.pick('⭐')
    await commands.executeCommand(chooseCommand)
    deepStrictEqual(harness.informationList, [message.notice.iconNotShown])
  })
})

suite('The symbols files can be marked with', () => {
  useTestHarness()

  teardown(async () => {
    await writeSetting(markedFileIconSettingName, undefined)
  })

  test('One or two characters are accepted, an emoji counting as one', () => {
    const refused = iconAcceptedList.filter(
      (icon) => describeIconProblem(icon) !== undefined
    )
    deepStrictEqual(refused, [])
  })

  test('Nothing, spaces and three characters are refused', () => {
    const accepted = iconRefusedList.filter(
      (icon) => describeIconProblem(icon) === undefined
    )
    deepStrictEqual(accepted, [])
  })

  test('A setting VS Code would refuse falls back to the default symbol', async () => {
    await writeSetting(markedFileIconSettingName, '✅✅✅')
    strictEqual(readMarkedFileIcon(), '📌')
  })
})
