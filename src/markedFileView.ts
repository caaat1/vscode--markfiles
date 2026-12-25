import { type Disposable, window } from 'vscode'

import { markedFileViewId, markedFileViewSettingName } from './manifest.ts'
import type { MarkStore } from './markStore.ts'
import { MarkedFileTree } from './markedFileTree.ts'
import { message } from './message.ts'
import { switchSetting } from './settingSwitch.ts'

function createMarkedFileView(
  store: Readonly<MarkStore>
): readonly Disposable[] {
  const view = window.createTreeView(markedFileViewId, {
    showCollapseAll: true,
    treeDataProvider: new MarkedFileTree(store),
  })
  return [
    view,
    store.onDidChange(() => {
      view.title = message.view.title(store.readPathList().length)
    }),
  ]
}

async function hideMarkedFileView(): Promise<undefined> {
  await switchSetting(markedFileViewSettingName, false)
  await window.showInformationMessage(message.notice.hiddenMarkedFileView)
}

async function showMarkedFileView(): Promise<undefined> {
  await switchSetting(markedFileViewSettingName, true)
}

export { createMarkedFileView, hideMarkedFileView, showMarkedFileView }
