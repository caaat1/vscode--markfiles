const configSection = 'markFilesPlus'

const explorerMenuSettingName = 'showInExplorerMenu'

const explorerMenuSettingId = `${configSection}.${explorerMenuSettingName}`

const explorerMenuContextKey = `config.${explorerMenuSettingId}`

const extensionId = 'fibber.mark-files-plus'

const markedFileColorId = `${configSection}.markedFileColor`

const markedPathMapContextKey = `${configSection}.markedPathMap`

export {
  configSection,
  explorerMenuContextKey,
  explorerMenuSettingName,
  extensionId,
  markedFileColorId,
  markedPathMapContextKey,
}
