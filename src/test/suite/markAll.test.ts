import * as assert from "assert";
import * as path from "path";
import * as vscode from "vscode";
import { fixtureFileExcluded, fixtureFiles } from "../fixture";
import { extension } from "../utils";

suite("Mark all files and unmark all files", () => {
  const shownFiles = Object.keys(fixtureFiles)
    .filter((file) => file !== fixtureFileExcluded)
    .sort();
  const { showInformationMessage, showWarningMessage } = vscode.window;
  const informations: string[] = [];
  const warnings: string[] = [];
  let answer: string | undefined;
  let root: vscode.Uri;
  let storage: vscode.Memento;

  const uriOf = (file: string) => vscode.Uri.joinPath(root, file);
  const runOnFolders = (command: string, folders: string[]) =>
    vscode.commands.executeCommand(
      command,
      uriOf(folders[0]),
      folders.map(uriOf),
    );
  const markAll = (...folders: string[]) =>
    runOnFolders("markFilesPlus.markAllFilesInFolder", folders);
  const unmarkAll = (...folders: string[]) =>
    runOnFolders("markFilesPlus.unmarkAllFilesInFolder", folders);
  const unmarkAllInWorkspace = () =>
    vscode.commands.executeCommand("markFilesPlus.unmarkAllFilesInWorkspace");
  const readMarks = () =>
    storage
      .keys()
      .map((key) => path.relative(root.fsPath, key).split(path.sep).join("/"))
      .sort();
  const shownFilesIn = (...folders: string[]) =>
    shownFiles.filter((file) =>
      folders.some((folder) => file.startsWith(`${folder}/`)),
    );
  const shownFilesOutside = (folder: string) =>
    shownFiles.filter((file) => !file.startsWith(`${folder}/`));

  suiteSetup(async () => {
    const [workspaceFolder] = vscode.workspace.workspaceFolders ?? [];
    assert.ok(workspaceFolder);
    root = workspaceFolder.uri;
    const context: vscode.ExtensionContext = await extension.activate();
    storage = context.workspaceState;
    Object.assign(vscode.window, {
      showInformationMessage: async (message: string) => {
        informations.push(message);
        return undefined;
      },
      showWarningMessage: async (message: string) => {
        warnings.push(message);
        return answer;
      },
    });
  });

  setup(async () => {
    answer = "Unmark all";
    await unmarkAllInWorkspace();
    answer = undefined;
    informations.length = 0;
    warnings.length = 0;
  });

  suiteTeardown(() => {
    Object.assign(vscode.window, {
      showInformationMessage,
      showWarningMessage,
    });
  });

  test("Mark all files marks every file the Explorer shows in the folder", async () => {
    await markAll(".");
    assert.deepStrictEqual(readMarks(), shownFiles);
    assert.deepStrictEqual(warnings, []);
  });

  test("Mark all files marks inside each selected folder and nowhere else", async () => {
    await markAll("src", "other");
    assert.deepStrictEqual(readMarks(), shownFilesIn("src", "other"));
  });

  test("Mark all files asks first in a partly marked folder, and cancelling changes nothing", async () => {
    await markAll("src/nested");
    await markAll("src");
    assert.deepStrictEqual(warnings, ["Mark all files in src?"]);
    assert.deepStrictEqual(readMarks(), shownFilesIn("src/nested"));
  });

  test("Mark all files in a partly marked folder marks the rest once confirmed", async () => {
    await markAll("src/nested");
    answer = "Mark all";
    await markAll("src");
    assert.deepStrictEqual(readMarks(), shownFilesIn("src"));
  });

  test("Mark all files in a fully marked folder only says so", async () => {
    await markAll("src");
    await markAll("src");
    assert.deepStrictEqual(warnings, []);
    assert.deepStrictEqual(informations, [
      "All files in src are marked already",
    ]);
  });

  test("Unmark all files unmarks inside the folder only, once confirmed", async () => {
    await markAll(".");
    answer = "Unmark all";
    await unmarkAll("src");
    assert.deepStrictEqual(warnings, ["Unmark all files in src?"]);
    assert.deepStrictEqual(readMarks(), shownFilesOutside("src"));
  });

  test("Unmark all files keeps the marks when cancelled", async () => {
    await markAll(".");
    await unmarkAll("src");
    assert.deepStrictEqual(readMarks(), shownFiles);
  });

  test("Unmark all files drops the mark of a file gone from the folder", async () => {
    await storage.update(path.join(root.fsPath, "src", "gone.txt"), true);
    answer = "Unmark all";
    await unmarkAll("src");
    assert.deepStrictEqual(readMarks(), []);
  });

  test("Unmark all files in the workspace drops every mark, stale ones too", async () => {
    await markAll("src", "other");
    await storage.update(path.join(root.fsPath, "gone.txt"), true);
    answer = "Unmark all";
    await unmarkAllInWorkspace();
    assert.deepStrictEqual(warnings, ["Unmark all files in the workspace?"]);
    assert.deepStrictEqual(readMarks(), []);
  });

  test("Unmark all files in the workspace only says so when nothing is marked", async () => {
    await unmarkAllInWorkspace();
    assert.deepStrictEqual(warnings, []);
    assert.deepStrictEqual(informations, [
      "No files are marked in the workspace",
    ]);
  });
});
