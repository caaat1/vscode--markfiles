import { rm } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { createVSIX } from '@vscode/vsce'

import packageJson from '../../../package.json' with { type: 'json' }

const root = fileURLToPath(new URL('../../../', import.meta.url))

await rm(new URL('../../../out/', import.meta.url), {
  force: true,
  recursive: true,
})
await createVSIX({
  cwd: root,
  packagePath: path.join(root, 'vsix', `${packageJson.version}.vsix`),
  useYarn: true,
})
