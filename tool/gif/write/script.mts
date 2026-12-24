import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

import packageJson from '../../../package.json' with { type: 'json' }
import { gifSceneList } from '../(scene)/index.mts'
import { encodeGif } from '../encode.mts'
import { GifRecorder } from '../recorder.mts'
import { openGifSession, writeGifStage } from '../stage.mts'

const root = fileURLToPath(new URL('../../../', import.meta.url))

const recorderRest = { left: 560, top: 320 } as const

const { positionals: nameList } = parseArgs({ allowPositionals: true })

const stage = await writeGifStage(
  path.join(root, 'vsix', `${packageJson.version}.vsix`)
)

const sceneList = gifSceneList.filter(
  (scene) => nameList.length === 0 || nameList.includes(scene.name)
)

for (const scene of sceneList) {
  const session = await openGifSession(stage, scene.name)
  try {
    const recorder = new GifRecorder(session.page, recorderRest)
    await scene.play(recorder)
    const { byteList } = encodeGif(recorder.frameList)
    await writeFile(path.join(root, 'image', `${scene.name}.gif`), byteList)
  } finally {
    await session.app.close()
  }
}
