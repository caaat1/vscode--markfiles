import type { Linter } from 'eslint'
import {
  type Project,
  buildLayerList,
  buildProject,
  fileCode,
} from '@fibber/eslint-config-taut'

import packageJson from './package.json' with { type: 'json' }

const shownTextMessage = 'Shown text belongs in src/message.ts'

const shownTextMessageMethod = 'show(?:Error|Information|Warning)Message'

const shownTextValue =
  ':matches(BinaryExpression[operator="+"], Literal, TemplateLiteral)'

function selectShownTextCall(method: string): string {
  return `CallExpression[callee.property.name=/^(?:${method})$/]`
}

function selectShownTextArgument(method: string): string {
  return `${selectShownTextCall(method)} > ${shownTextValue}`
}

function selectShownTextOption(method: string, key: string): string {
  const property = `Property[key.name=/^(?:${key})$/]`
  return `${selectShownTextCall(method)} ${property} > ${shownTextValue}`
}

const shownTextSelectorList = [
  selectShownTextArgument('appendLine|createOutputChannel'),
  selectShownTextArgument(shownTextMessageMethod),
  selectShownTextOption(shownTextMessageMethod, 'detail'),
  selectShownTextOption(
    'showInputBox|showQuickPick',
    'placeHolder|prompt|title'
  ),
  `NewExpression[callee.name="FileDecoration"] > ${shownTextValue}`,
]

const taut: Project = buildProject({
  decision: [
    {
      decided: '2026-12-23',
      files: [...fileCode],
      kind: 'policy',
      options: shownTextSelectorList.map((selector) => ({
        message: shownTextMessage,
        selector,
      })),
      reason:
        'the text a person reads stays in one module, ' +
        'where its wording is reviewed as a whole (user, 2026-12-23)',
      rule: 'no-restricted-syntax',
    },
  ],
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
      node: {
        allowModules: ['vscode'],
        convertPath: {
          'src/**/*.mts': [String.raw`^src/(.+)\.mts$`, 'out/$1.mjs'],
          'src/**/*.ts': [String.raw`^src/(.+)\.ts$`, 'out/$1.js'],
        },
      },
    },
  },
]

export { taut }
export default config
