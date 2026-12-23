import * as vscode from "vscode";
import { extension, createTestFile, removeTestFile } from "../utils";

suite("Provider Test Suite", () => {
  let extensionContext: vscode.ExtensionContext;

  suiteSetup(async () => {
    await createTestFile("file3.html");
    extensionContext = await extension.activate();
  });

  test("Test mark file", async () => {
    await vscode.commands.executeCommand(
      "markFilesPlus.markUnmarkSelectedFile",
    );
    // await vscode.commands.executeCommand('markfiles.writeMarkedFilesToDisk');
    console.log("keys : \n");
    console.log(extensionContext);
  });

  suiteTeardown(async () => {
    await removeTestFile();
  });
});
