import { hideFromExplorerMenu, showInExplorerMenu } from './explorerMenu.ts'
import { chooseMarkedFileIcon } from './markedFileIcon.ts'
import { hideMarkedFileView, showMarkedFileView } from './markedFileView.ts'

type SettingCommandHandler = () => Promise<undefined>

const settingCommandById: Readonly<Record<string, SettingCommandHandler>> = {
  'markFilesPlus.chooseMarkedFileIcon': chooseMarkedFileIcon,
  'markFilesPlus.hideFromExplorerMenu': hideFromExplorerMenu,
  'markFilesPlus.hideMarkedFileView': hideMarkedFileView,
  'markFilesPlus.showInExplorerMenu': showInExplorerMenu,
  'markFilesPlus.showMarkedFileView': showMarkedFileView,
}

export { settingCommandById }
