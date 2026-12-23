import * as assert from "assert";
import * as path from "path";
import * as vscode from "vscode";
import { markedPathsContextKey } from "../../fileDecorationProvider";
import { fixtureFileExcluded, fixtureFiles } from "../fixture";
import { extension } from "../utils";

suite("Mark and unmark from the explorer's context menu", () => {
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
  const runOn = (command: string, items: string[]) =>
    vscode.commands.executeCommand(command, uriOf(items[0]), items.map(uriOf));
  const markFile = (file: string) => runOn("markFilesPlus.markFile", [file]);
  const unmarkFile = (file: string) =>
    runOn("markFilesPlus.unmarkFile", [file]);
  const markAll = (...folders: string[]) =>
    runOn("markFilesPlus.markAllFilesInFolder", folders);
  const markAllRecursively = (...folders: string[]) =>
    runOn("markFilesPlus.markAllFilesInFolderRecursively", folders);
  const unmarkAll = (...folders: string[]) =>
    runOn("markFilesPlus.unmarkAllFilesInFolder", folders);
  const unmarkAllRecursively = (...folders: string[]) =>
    runOn("markFilesPlus.unmarkAllFilesInFolderRecursively", folders);
  const markSelected = (...items: string[]) =>
    runOn("markFilesPlus.markSelectedItems", items);
  const markSelectedRecursively = (...items: string[]) =>
    runOn("markFilesPlus.markSelectedItemsRecursively", items);
  const unmarkSelected = (...items: string[]) =>
    runOn("markFilesPlus.unmarkSelectedItems", items);
  const unmarkSelectedRecursively = (...items: string[]) =>
    runOn("markFilesPlus.unmarkSelectedItemsRecursively", items);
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

  test("Mark file marks the file, and Unmark file unmarks it without asking", async () => {
    await markFile("src/a.txt");
    assert.deepStrictEqual(readMarks(), ["src/a.txt"]);
    await unmarkFile("src/a.txt");
    assert.deepStrictEqual(readMarks(), []);
    assert.deepStrictEqual(warnings, []);
  });

  test("Marking and unmarking publish the marked paths the menus check", async () => {
    const { executeCommand } = vscode.commands;
    const published: unknown[] = [];
    Object.assign(vscode.commands, {
      executeCommand: (command: string, ...rest: unknown[]) => {
        if (command === "setContext" && rest[0] === markedPathsContextKey) {
          published.push(rest[1]);
        }
        return executeCommand(command, ...rest);
      },
    });
    try {
      await markFile("src/a.txt");
      assert.deepStrictEqual(published[published.length - 1], {
        [uriOf("src/a.txt").fsPath]: true,
      });
      await unmarkFile("src/a.txt");
      assert.deepStrictEqual(published[published.length - 1], {});
    } finally {
      Object.assign(vscode.commands, { executeCommand });
    }
  });

  test("Mark all files in the folder marks its own files and none in its subfolders", async () => {
    await markAll(".");
    assert.deepStrictEqual(readMarks(), [".gitignore", "ignored.txt"]);
    assert.deepStrictEqual(warnings, []);
  });

  test("Mark all files in the folder says so when its files are all in subfolders", async () => {
    await markAll("node_modules");
    assert.deepStrictEqual(readMarks(), []);
    assert.deepStrictEqual(informations, [
      "No files in node_modules, only in its subfolders",
    ]);
  });

  test("Mark all files in the folder recursively marks every file the Explorer shows under the folder", async () => {
    await markAllRecursively(".");
    assert.deepStrictEqual(readMarks(), shownFiles);
    assert.deepStrictEqual(warnings, []);
  });

  test("Mark all files in the folder asks first when its own files are partly marked", async () => {
    await markFile("ignored.txt");
    answer = "Mark all";
    await markAll(".");
    assert.deepStrictEqual(warnings, [
      `Mark all files in ${path.basename(root.fsPath)}?`,
    ]);
    assert.deepStrictEqual(readMarks(), [".gitignore", "ignored.txt"]);
  });

  test("Mark all files in the folder recursively asks first in a partly marked folder, and cancelling changes nothing", async () => {
    await markAll("src/nested");
    await markAllRecursively("src");
    assert.deepStrictEqual(warnings, [
      "Mark all files in src and its subfolders?",
    ]);
    assert.deepStrictEqual(readMarks(), ["src/nested/b.txt"]);
  });

  test("Mark all files in the folder recursively marks the rest of a partly marked folder once confirmed", async () => {
    await markAll("src/nested");
    answer = "Mark all";
    await markAllRecursively("src");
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
    await markAllRecursively(".");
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

  test("Unmark all files in the folder recursively unmarks everything under the folder once confirmed", async () => {
    await markAllRecursively(".");
    answer = "Unmark all";
    await unmarkAllRecursively("src");
    assert.deepStrictEqual(warnings, [
      "Unmark all files in src and its subfolders?",
    ]);
    assert.deepStrictEqual(details, [
      "Marked now: 2 files, 1 of them in subfolders.",
    ]);
    assert.deepStrictEqual(readMarks(), shownFilesOutside("src"));
  });

  test("Unmark all files in the folder keeps the marks when cancelled, at either reach", async () => {
    await markAllRecursively(".");
    await unmarkAll("src");
    await unmarkAllRecursively("src");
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
    await unmarkAllRecursively("src");
    assert.deepStrictEqual(readMarks(), []);
  });

  test("Mark selected items marks each selected file and each selected folder's own files", async () => {
    await markSelected("src", "other/e.txt");
    assert.deepStrictEqual(readMarks(), ["other/e.txt", "src/a.txt"]);
  });

  test("Mark selected items recursively marks each selected file and every file under each selected folder", async () => {
    await markSelectedRecursively("src", "ignored.txt");
    assert.deepStrictEqual(readMarks(), [
      "ignored.txt",
      "src/a.txt",
      "src/nested/b.txt",
    ]);
  });

  test("Mark selected items marks partly marked files without asking when no folder is selected", async () => {
    await markFile("ignored.txt");
    await markSelected("ignored.txt", "other/e.txt");
    assert.deepStrictEqual(warnings, []);
    assert.deepStrictEqual(readMarks(), ["ignored.txt", "other/e.txt"]);
  });

  test("Unmark selected items unmarks the selected files without asking when no folder is selected", async () => {
    await markSelected("ignored.txt", "other/e.txt");
    await unmarkSelected("ignored.txt", "other/e.txt");
    assert.deepStrictEqual(warnings, []);
    assert.deepStrictEqual(readMarks(), []);
  });

  test("Unmark selected items asks first when a folder is selected, and cancelling changes nothing", async () => {
    await markAllRecursively(".");
    await unmarkSelected("src", "other/e.txt");
    assert.deepStrictEqual(warnings, ["Unmark all files in the selection?"]);
    assert.deepStrictEqual(readMarks(), shownFiles);
  });

  test("Unmark selected items recursively unmarks the selected files and everything under the selected folders", async () => {
    await markAllRecursively(".");
    answer = "Unmark all";
    await unmarkSelectedRecursively("src", "ignored.txt");
    assert.deepStrictEqual(warnings, [
      "Unmark all files in the selection and its subfolders?",
    ]);
    assert.deepStrictEqual(details, [
      "Marked now: 3 files, 1 of them in subfolders.",
    ]);
    assert.deepStrictEqual(
      readMarks(),
      shownFilesOutside("src").filter((file) => file !== "ignored.txt"),
    );
  });

  test("Unmark all files in the workspace drops every mark, stale ones too", async () => {
    await markAllRecursively("src", "other");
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
