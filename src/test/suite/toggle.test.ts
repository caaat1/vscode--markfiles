import * as assert from "assert";
import * as path from "path";
import * as vscode from "vscode";
import { extension } from "../utils";

suite("Mark/Unmark current file", () => {
  const { showInformationMessage, showWarningMessage } = vscode.window;
  let root: vscode.Uri;
  let storage: vscode.Memento;

  const uriOf = (file: string) => vscode.Uri.joinPath(root, file);
  const toggleCurrent = (...tabFile: vscode.Uri[]) =>
    vscode.commands.executeCommand(
      "markFilesPlus.markUnmarkActiveFile",
      ...tabFile,
    );
  const readMarks = () =>
    storage
      .keys()
      .map((key) => path.relative(root.fsPath, key).split(path.sep).join("/"))
      .sort();

  suiteSetup(async () => {
    const [workspaceFolder] = vscode.workspace.workspaceFolders ?? [];
    assert.ok(workspaceFolder);
    root = workspaceFolder.uri;
    const context: vscode.ExtensionContext = await extension.activate();
    storage = context.workspaceState;
    Object.assign(vscode.window, {
      showInformationMessage: async () => undefined,
      showWarningMessage: async () => "Unmark all",
    });
  });

  setup(async () => {
    await vscode.commands.executeCommand(
      "markFilesPlus.unmarkAllFilesInWorkspace",
    );
  });

  teardown(async () => {
    await vscode.commands.executeCommand("workbench.action.closeAllEditors");
  });

  suiteTeardown(() => {
    Object.assign(vscode.window, {
      showInformationMessage,
      showWarningMessage,
    });
  });

  test("Mark/Unmark current file flips the file of the tab it is given, not the active editor's", async () => {
    await vscode.window.showTextDocument(uriOf("src/a.txt"));
    await toggleCurrent(uriOf("other/e.txt"));
    assert.deepStrictEqual(readMarks(), ["other/e.txt"]);
  });

  test("Mark/Unmark current file without a tab flips the active editor's file", async () => {
    await vscode.window.showTextDocument(uriOf("src/a.txt"));
    await toggleCurrent();
    assert.deepStrictEqual(readMarks(), ["src/a.txt"]);
  });
});
