import * as assert from "assert";
import * as path from "path";
import * as vscode from "vscode";
import { fixtureFileExcluded, fixtureFiles } from "../fixture";
import { extension } from "../utils";

suite("Mark and unmark all files in the folder", () => {
  const shownFiles = Object.keys(fixtureFiles)
    .filter((file) => file !== fixtureFileExcluded)
    .sort();
  const { showInformationMessage, showWarningMessage } = vscode.window;
  const informations: string[] = [];
  const warnings: string[] = [];
  const details: (string | undefined)[] = [];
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
  const markAllWithSubfolders = (...folders: string[]) =>
    runOnFolders("markFilesPlus.markAllFilesInFolderAndSubfolders", folders);
  const unmarkAll = (...folders: string[]) =>
    runOnFolders("markFilesPlus.unmarkAllFilesInFolder", folders);
  const unmarkAllWithSubfolders = (...folders: string[]) =>
    runOnFolders("markFilesPlus.unmarkAllFilesInFolderAndSubfolders", folders);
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
      showWarningMessage: async (
        message: string,
        options?: vscode.MessageOptions,
      ) => {
        warnings.push(message);
        details.push(options?.detail);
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
    details.length = 0;
  });

  suiteTeardown(() => {
    Object.assign(vscode.window, {
      showInformationMessage,
      showWarningMessage,
    });
  });

  test("Mark all files in the folder marks its own files and none in its subfolders", async () => {
    await markAll(".");
    assert.deepStrictEqual(readMarks(), [".gitignore", "ignored.txt"]);
    assert.deepStrictEqual(warnings, []);
  });

  test("Mark all files in the folder marks each selected folder's own files", async () => {
    await markAll("src", "other");
    assert.deepStrictEqual(readMarks(), ["other/e.txt", "src/a.txt"]);
  });

  test("Mark all files in the folder says so when its files are all in subfolders", async () => {
    await markAll("node_modules");
    assert.deepStrictEqual(readMarks(), []);
    assert.deepStrictEqual(informations, [
      "No files in node_modules, only in its subfolders",
    ]);
  });

  test("Mark all files in the folder and subfolders marks every file the Explorer shows under the folder", async () => {
    await markAllWithSubfolders(".");
    assert.deepStrictEqual(readMarks(), shownFiles);
    assert.deepStrictEqual(warnings, []);
  });

  test("Mark all files in the folder and subfolders marks under each selected folder and nowhere else", async () => {
    await markAllWithSubfolders("src", "other");
    assert.deepStrictEqual(readMarks(), shownFilesIn("src", "other"));
  });

  test("Mark all files in the folder asks first when its own files are partly marked", async () => {
    await markAll("ignored.txt");
    answer = "Mark all";
    await markAll(".");
    assert.deepStrictEqual(warnings, [
      `Mark all files in ${path.basename(root.fsPath)}?`,
    ]);
    assert.deepStrictEqual(readMarks(), [".gitignore", "ignored.txt"]);
  });

  test("Mark all files in the folder and subfolders asks first in a partly marked folder, and cancelling changes nothing", async () => {
    await markAll("src/nested");
    await markAllWithSubfolders("src");
    assert.deepStrictEqual(warnings, [
      "Mark all files in src and its subfolders?",
    ]);
    assert.deepStrictEqual(readMarks(), ["src/nested/b.txt"]);
  });

  test("Mark all files in the folder and subfolders marks the rest of a partly marked folder once confirmed", async () => {
    await markAll("src/nested");
    answer = "Mark all";
    await markAllWithSubfolders("src");
    assert.deepStrictEqual(readMarks(), shownFilesIn("src"));
  });

  test("Mark all files in the folder only says so when they are all marked", async () => {
    await markAll("src");
    await markAll("src");
    assert.deepStrictEqual(warnings, []);
    assert.deepStrictEqual(informations, [
      "All files in src are marked already",
    ]);
  });

  test("Unmark all files in the folder unmarks its own files and keeps its subfolders' marks", async () => {
    await markAllWithSubfolders(".");
    answer = "Unmark all";
    await unmarkAll("src");
    assert.deepStrictEqual(warnings, ["Unmark all files in src?"]);
    assert.deepStrictEqual(details, [
      "Marked now: 1 file. Subfolders keep their 1 file marked.",
    ]);
    assert.deepStrictEqual(
      readMarks(),
      shownFiles.filter((file) => file !== "src/a.txt"),
    );
  });

  test("Unmark all files in the folder says so when only its subfolders hold marks", async () => {
    await markAll("src/nested");
    await unmarkAll("src");
    assert.deepStrictEqual(warnings, []);
    assert.deepStrictEqual(informations, [
      "No files are marked in src, only in its subfolders",
    ]);
    assert.deepStrictEqual(readMarks(), ["src/nested/b.txt"]);
  });

  test("Unmark all files in the folder and subfolders unmarks everything under the folder once confirmed", async () => {
    await markAllWithSubfolders(".");
    answer = "Unmark all";
    await unmarkAllWithSubfolders("src");
    assert.deepStrictEqual(warnings, [
      "Unmark all files in src and its subfolders?",
    ]);
    assert.deepStrictEqual(details, [
      "Marked now: 2 files, 1 of them in subfolders.",
    ]);
    assert.deepStrictEqual(readMarks(), shownFilesOutside("src"));
  });

  test("Unmark all files in the folder keeps the marks when cancelled, at either reach", async () => {
    await markAllWithSubfolders(".");
    await unmarkAll("src");
    await unmarkAllWithSubfolders("src");
    assert.deepStrictEqual(readMarks(), shownFiles);
  });

  test("Unmark all files in the folder drops the marks of files gone from it, at either reach", async () => {
    await storage.update(path.join(root.fsPath, "src", "gone.txt"), true);
    await storage.update(
      path.join(root.fsPath, "src", "nested", "gone.txt"),
      true,
    );
    answer = "Unmark all";
    await unmarkAll("src");
    assert.deepStrictEqual(readMarks(), ["src/nested/gone.txt"]);
    await unmarkAllWithSubfolders("src");
    assert.deepStrictEqual(readMarks(), []);
  });

  test("Unmark all files in the workspace drops every mark, stale ones too", async () => {
    await markAllWithSubfolders("src", "other");
    await storage.update(path.join(root.fsPath, "gone.txt"), true);
    answer = "Unmark all";
    await unmarkAllInWorkspace();
    assert.deepStrictEqual(warnings, ["Unmark all files in the workspace?"]);
    assert.deepStrictEqual(details, ["Marked now: 4 files."]);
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
