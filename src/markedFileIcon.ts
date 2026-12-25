import { type QuickPickItem, window, workspace } from 'vscode'

import { configSection, markedFileIconSettingName } from './manifest.ts'
import { message } from './message.ts'
import { writeSetting } from './setting.ts'

const { iconPick } = message

const iconCharacterLimit = 2

const choiceList: readonly QuickPickItem[] = [
  { description: iconPick.name.pushPin, label: '📌' },
  { description: iconPick.name.checkMark, label: '✅' },
  { description: iconPick.name.star, label: '⭐' },
  { description: iconPick.name.eye, label: '👀' },
  { description: iconPick.name.dot, label: '●' },
  { label: iconPick.other },
]

function isIcon(text: string): boolean {
  const segmenter = new Intl.Segmenter()
  const { length: characterCount } = [...segmenter.segment(text)]
  return (
    characterCount > 0 &&
    characterCount <= iconCharacterLimit &&
    !/[\s\p{Control}]/v.test(text)
  )
}

function readMarkedFileIcon(): string {
  const config = workspace.getConfiguration(configSection)
  const icon = config.get<string>(markedFileIconSettingName)?.trim() ?? ''
  if (isIcon(icon)) {
    return icon
  }
  return config.inspect<string>(markedFileIconSettingName)?.defaultValue ?? ''
}

function describeIconProblem(text: string): string | undefined {
  if (isIcon(text.trim())) {
    return undefined
  }
  return message.input.icon.problem
}

async function askIcon(currentIcon: string): Promise<string | undefined> {
  const choice = await window.showQuickPick(choiceList, {
    placeHolder: iconPick.current(currentIcon),
  })
  if (choice?.label !== iconPick.other) {
    return choice?.label
  }
  const text = await window.showInputBox({
    prompt: message.input.icon.prompt,
    validateInput: describeIconProblem,
    value: currentIcon,
  })
  return text?.trim()
}

async function chooseMarkedFileIcon(): Promise<undefined> {
  const icon = await askIcon(readMarkedFileIcon())
  if (icon === undefined) {
    return
  }
  await writeSetting(markedFileIconSettingName, icon)
  const style = workspace.getConfiguration(configSection).get('colorMarkedFile')
  if (style === 'color') {
    await window.showInformationMessage(message.notice.iconNotShown)
  }
}

export { chooseMarkedFileIcon, describeIconProblem, readMarkedFileIcon }
