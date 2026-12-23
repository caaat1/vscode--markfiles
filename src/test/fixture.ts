import { execFileSync } from "child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import * as path from "path";

export const fixtureFileExcluded = "src/c.log";

export const fixtureFiles: Readonly<Record<string, string>> = {
  ".gitignore": "build/\nignored.txt\n",
  ".vscode/settings.json": JSON.stringify({
    "files.exclude": { "**/*.log": true },
  }),
  "build/d.txt": "",
  "ignored.txt": "",
  "node_modules/pkg/index.js": "",
  "other/e.txt": "",
  "src/a.txt": "",
  [fixtureFileExcluded]: "",
  "src/nested/b.txt": "",
};

export function createFixture(): string {
  const root = mkdtempSync(path.join(tmpdir(), "markfiles-"));
  for (const [file, content] of Object.entries(fixtureFiles)) {
    const filePath = path.join(root, file);
    mkdirSync(path.dirname(filePath), { recursive: true });
    writeFileSync(filePath, content);
  }
  execFileSync("git", ["init", "--quiet"], { cwd: root });
  return root;
}
