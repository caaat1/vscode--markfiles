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
    {
      decided: '2026-12-23',
      entry: [
        'error',
        {
          bundledDependencies: false,
          devDependencies: true,
          includeInternal: true,
          includeTypes: true,
          optionalDependencies: false,
          peerDependencies: true,
        },
      ],
      files: [
        'src/test/runTest.mts',
        'src/test/suite/index.ts',
        'tool/gif/encode.mts',
        'tool/gif/image.mts',
        'tool/gif/recorder.mts',
        'tool/gif/stage.mts',
        'tool/gif/workbench.mts',
        'tool/vsix/write/script.mts',
      ],
      kind: 'relaxation',
      lesson:
        'a dependency rule asks who will run the file; for the runner of ' +
        'the tests, the packager and the GIF recorder, as for a test, that ' +
        'is the developer',
      reason:
        'the test runner, mocha’s entry, the VSIX writer and the GIF ' +
        'recorder run only where the extension is developed, so its ' +
        'devDependencies are installed, and the files list keeps them all ' +
        'out of the VSIX (user, 2026-12-23)',
      rule: 'import-x/no-extraneous-dependencies',
    },
    {
      decided: '2026-12-23',
      entry: 'off',
      files: [
        'src/test/fixture.ts',
        'src/test/suite/index.ts',
        'tool/gif/stage.mts',
        'tool/gif/write/script.mts',
      ],
      kind: 'relaxation',
      lesson:
        'a guard against untrusted input guards nothing where every input ' +
        'is the file’s own',
      reason:
        'the fixture writes inside the temporary folder it has just made, ' +
        'under names from its own map, and mocha’s entry lists its own ' +
        'folder for the test files; the GIF stage reads VS Code’s install ' +
        'folder and writes inside the temporary folder it has just made, ' +
        'and the GIF script writes one image per scene of its own list; ' +
        'none takes a path from outside (user, 2026-12-23; GIF tool, ' +
        '2026-12-24)',
      rule: 'security/detect-non-literal-fs-filename',
    },
    {
      decided: '2026-12-24',
      entry: 'off',
      files: [
        'tool/gif/(scene)/markfile.mts',
        'tool/gif/(scene)/scope.mts',
        'tool/gif/recorder.mts',
        'tool/gif/write/script.mts',
      ],
      kind: 'relaxation',
      lesson:
        'awaiting in a loop costs time only where the steps could run ' +
        'together; a loop driving one screen step by step is ordered by ' +
        'nature',
      reason:
        'the recorder moves the cursor and types one step at a time, ' +
        'capturing the screen after each; a scene opens a folder before ' +
        'its child row exists; the script records one scene at a time, ' +
        'since two VS Code windows at once would skew the settle times ' +
        '(user, 2026-12-24)',
      rule: 'no-await-in-loop',
    },
    {
      decided: '2026-12-23',
      entry: [
        'error',
        {
          allow: [
            { from: 'package', name: 'ExtensionContext', package: 'vscode' },
          ],
          checkParameterProperties: true,
          ignoreInferredTypes: true,
          treatMethodsAsReadonly: false,
        },
      ],
      files: ['src/extension.ts'],
      kind: 'relaxation',
      lesson:
        'a readonly parameter promises the callee leaves it alone; a ' +
        'context handed over to be filled is used as promised when filled',
      reason:
        'VS Code hands activate its ExtensionContext for the extension to ' +
        'push its disposables into subscriptions, which VS Code disposes ' +
        'when the extension stops; a readonly context would forbid the one ' +
        'change activate must make (user, 2026-12-23)',
      rule: '@typescript-eslint/prefer-readonly-parameter-types',
    },
    {
      decided: '2026-12-24',
      entry: [
        'error',
        {
          allow: [
            {
              from: 'file',
              name: 'GifRecorder',
              path: 'tool/gif/recorder.mts',
            },
            { from: 'lib', name: ['Uint32Array', 'Uint8Array'] },
            { from: 'package', name: 'GifWriter', package: 'omggif' },
            {
              from: 'package',
              name: ['Locator', 'Page'],
              package: 'playwright-core',
            },
          ],
          checkParameterProperties: true,
          ignoreInferredTypes: true,
          treatMethodsAsReadonly: false,
        },
      ],
      files: [
        'tool/gif/(scene)/markfile.mts',
        'tool/gif/(scene)/scope.mts',
        'tool/gif/change.mts',
        'tool/gif/change/band.mts',
        'tool/gif/cursor.mts',
        'tool/gif/encode.mts',
        'tool/gif/image.mts',
        'tool/gif/palette.mts',
        'tool/gif/recorder.mts',
        'tool/gif/scene.mts',
        'tool/gif/workbench.mts',
      ],
      kind: 'relaxation',
      lesson:
        'TypeScript has no readonly typed array and the rule counts methods ' +
        'as mutable, so a buffer, a writer or a driven window can only be ' +
        'allowed by name; a map can give way to a lookup function in a ' +
        'readonly record',
      reason:
        'the GIF tool’s images are typed arrays the cursor is drawn into, ' +
        'omggif’s GifWriter grows its output with every frame, and ' +
        'Playwright’s Page and Locator and the GifRecorder drive one window ' +
        'and keep its state; none can be typed readonly, while every other ' +
        'parameter type stays checked (user, 2026-12-24)',
      rule: '@typescript-eslint/prefer-readonly-parameter-types',
    },
    {
      decided: '2026-12-23',
      entry: 'off',
      files: ['src/markStore.ts'],
      kind: 'relaxation',
      lesson:
        'a rule that knows a class only by its name hits every library ' +
        'reusing the name; the import says which class it is',
      reason:
        'the store creates VS Code’s own EventEmitter, not Node’s: its event ' +
        'is the Event that onDidChangeFileDecorations takes, which an ' +
        'EventTarget cannot give; the rule matches the name EventEmitter, ' +
        'skips only a fixed list of packages without vscode, and has no ' +
        'option to add one (user, 2026-12-23)',
      rule: 'unicorn/prefer-event-target',
    },
    {
      decided: '2026-12-23',
      entry: ['error', { checkSiblingsOnly: true }],
      files: ['CHANGELOG.md'],
      kind: 'relaxation',
      lesson:
        'a format that repeats its section names under every entry needs ' +
        'them unique within the entry, not across the file',
      reason:
        'Keep a Changelog gives every version its own Added, Changed and ' +
        'Fixed sections; checking siblings only still catches a section ' +
        'doubled within one version (user, 2026-12-23)',
      rule: 'markdown/no-duplicate-headings',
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
