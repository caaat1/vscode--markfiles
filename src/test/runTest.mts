import { rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

import { runTests } from '@vscode/test-electron'

import { createFixture } from './fixture.ts'

const workspacePath = await createFixture()
try {
  await runTests({
    extensionDevelopmentPath: fileURLToPath(new URL('../..', import.meta.url)),
    extensionTestsPath: fileURLToPath(new URL('suite/', import.meta.url)),
    launchArgs: [workspacePath],
  })
} finally {
  await rm(workspacePath, { force: true, maxRetries: 5, recursive: true })
}
