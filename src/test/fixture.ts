import { strictEqual } from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

const fixtureFileExcluded = 'src/c.log'

const fixtureContentByShownFile: Readonly<Record<string, string>> = {
  '.gitignore': 'build/\nignored.txt\n',
  '.vscode/settings.json': '{"files.exclude":{"**/*.log":true}}',
  'build/d.txt': '',
  'ignored.txt': '',
  'node_modules/pkg/index.js': '',
  'other/e.txt': '',
  'src/a.txt': '',
  'src/nested/b.txt': '',
}

const fixtureContentByFile: Readonly<Record<string, string>> = {
  ...fixtureContentByShownFile,
  [fixtureFileExcluded]: '',
}

function compareByCodeUnit(left: string, right: string): number {
  if (left < right) {
    return -1
  }
  if (left > right) {
    return 1
  }
  return 0
}

async function initGit(root: string): Promise<undefined> {
  const git = spawn('git', ['init', '--quiet'], { cwd: root })
  await once(git, 'exit')
  strictEqual(git.exitCode, 0)
}

async function createFixture(): Promise<string> {
  const root = await mkdtemp(path.join(tmpdir(), 'markfiles-'))
  await Promise.all(
    Object.entries(fixtureContentByFile).map(async ([file, content]) => {
      const filePath = path.join(root, file)
      await mkdir(path.dirname(filePath), { recursive: true })
      await writeFile(filePath, content)
    })
  )
  await initGit(root)
  return root
}

function readFixtureFileShownList(): readonly string[] {
  return Object.keys(fixtureContentByShownFile).toSorted(compareByCodeUnit)
}

function readFixtureFileShownListIn(
  ...folderList: readonly string[]
): readonly string[] {
  return readFixtureFileShownList().filter((file) =>
    folderList.some((folder) => file.startsWith(`${folder}/`))
  )
}

function readFixtureFileShownListOutside(folder: string): readonly string[] {
  return readFixtureFileShownList().filter(
    (file) => !file.startsWith(`${folder}/`)
  )
}

export {
  compareByCodeUnit,
  createFixture,
  readFixtureFileShownList,
  readFixtureFileShownListIn,
  readFixtureFileShownListOutside,
}
