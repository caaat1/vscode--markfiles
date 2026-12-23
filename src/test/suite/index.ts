import { once } from 'node:events'
import { readdir } from 'node:fs/promises'
import path from 'node:path'

import Mocha from 'mocha'

const testTimeout = 1_000_000

async function run(): Promise<undefined> {
  const mocha = new Mocha({ timeout: testTimeout, ui: 'tdd' })
  const nameList = await readdir(__dirname)
  for (const name of nameList) {
    if (name.endsWith('.test.js')) {
      mocha.addFile(path.resolve(__dirname, name))
    }
  }
  const runner = mocha.run()
  await once(runner, 'end')
  if (runner.failures > 0) {
    throw new Error(`${String(runner.failures)} tests failed.`)
  }
}

export { run }
