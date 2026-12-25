const configSection = 'markFilesPlus'

const explorerMenuSettingName = 'showInExplorerMenu'

const explorerMenuSettingId = `${configSection}.${explorerMenuSettingName}`

const explorerMenuContextKey = `config.${explorerMenuSettingId}`

const extensionId = 'fibber.mark-files-plus'

const markedFileColorId = `${configSection}.markedFileColor`

const markedFileIconSettingName = 'markedFileIcon'

const markedFileViewId = `${configSection}.markedFileView`

const markedFileViewSettingName = 'showMarkedFileView'

const markedFileViewSettingId = `${configSection}.${markedFileViewSettingName}`

const markedFileViewContextKey = `config.${markedFileViewSettingId}`

const markedPathMapContextKey = `${configSection}.markedPathMap`

export {
  configSection,
  explorerMenuContextKey,
  explorerMenuSettingName,
  extensionId,
  markedFileColorId,
  markedFileIconSettingName,
  markedFileViewContextKey,
  markedFileViewId,
  markedFileViewSettingName,
  markedPathMapContextKey,
}
