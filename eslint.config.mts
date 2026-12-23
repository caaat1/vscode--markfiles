import type { Linter } from 'eslint'
import {
  type Project,
  buildLayerList,
  buildProject,
} from '@fibber/eslint-config-taut'

import packageJson from './package.json' with { type: 'json' }

const taut: Project = buildProject({
  decision: [],
  layer: buildLayerList({ engines: packageJson.engines.node }),
})

const config: Linter.Config[] = [
  {
    ignores: ['.vscode-test/', 'out/'],
  },
  ...taut.config,
  {
    settings: {
      'import-x/core-modules': ['vscode'],
      node: { allowModules: ['vscode'] },
    },
  },
]

export { taut }
export default config
