import * as vscode from "vscode";
import {
  configurationSection,
  DecorationProvider,
  FolderReach,
} from "./fileDecorationProvider";

type ExplorerCommandRun = (uris: vscode.Uri[]) => Promise<void>;

let provider: DecorationProvider;
let outputChannel: vscode.OutputChannel;
let storage: vscode.Memento;

// This method is called when the extension is activated
export function activate(context: vscode.ExtensionContext) {
  //create WS storage
  storage = context.workspaceState;
  if (!storage) {
    vscode.window.showInformationMessage(
      "Please create a workspace to save the marked files",
    );
  }
  //initialize output channel
  outputChannel = vscode.window.createOutputChannel("Mark Files Plus");

  //register the decoration provider
  provider = new DecorationProvider();
  context.subscriptions.push(
    vscode.window.registerFileDecorationProvider(provider),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand(
      "markFilesPlus.markUnmarkActiveFile",
      async (tabFile?: unknown) => {
        const uri =
          tabFile instanceof vscode.Uri
            ? tabFile
            : vscode.window.activeTextEditor?.document.uri;
        if (uri) {
          await provider.markOrUnmarkFiles([uri]);
        }
      },
    ),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand(
      "markFilesPlus.writeMarkedFilesToDisk",
      async () => {
        await provider.exportMarkedFilesToFile();
      },
    ),
  );

  const mark =
    (reach: FolderReach): ExplorerCommandRun =>
    (uris) =>
      provider.markAllFilesIn(uris, reach);
  const unmark =
    (reach: FolderReach): ExplorerCommandRun =>
    (uris) =>
      provider.unmarkAllFilesIn(uris, reach);
  const explorerCommands: Readonly<Record<string, ExplorerCommandRun>> = {
    "markFilesPlus.markAllFilesInFolder": mark("shallow"),
    "markFilesPlus.markAllFilesInFolderRecursively": mark("recursive"),
    "markFilesPlus.markFile": mark("shallow"),
    "markFilesPlus.markSelectedItems": mark("shallow"),
    "markFilesPlus.markSelectedItemsRecursively": mark("recursive"),
    "markFilesPlus.unmarkAllFilesInFolder": unmark("shallow"),
    "markFilesPlus.unmarkAllFilesInFolderRecursively": unmark("recursive"),
    "markFilesPlus.unmarkFile": unmark("shallow"),
    "markFilesPlus.unmarkSelectedItems": unmark("shallow"),
    "markFilesPlus.unmarkSelectedItemsRecursively": unmark("recursive"),
  };
  for (const [command, run] of Object.entries(explorerCommands)) {
    context.subscriptions.push(
      vscode.commands.registerCommand(
        command,
        (clickedFile?: vscode.Uri, selectedFiles?: vscode.Uri[]) =>
          run(readExplorerSelection(clickedFile, selectedFiles)),
      ),
    );
  }

  context.subscriptions.push(
    vscode.commands.registerCommand(
      "markFilesPlus.unmarkAllFilesInWorkspace",
      () => provider.unmarkAllFilesInWorkspace(),
    ),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand(
      "markFilesPlus.reloadFromScopeFile",
      async () => {
        provider.loadFromScopeFile(true);
        vscode.window.showInformationMessage(
          "Loading marked files from scope file(s)",
        );
      },
    ),
  );

  context.subscriptions.push(
    //listen to configuration changes
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration(configurationSection)) {
        provider.configChanged();
      }
    }),
  );

  context.subscriptions.push(
    vscode.workspace.onDidRenameFiles(async (rename) => {
      if (rename.files.length === 0) {
        return;
      }

      for (const file of rename.files) {
        await provider.handleFileRename(file.oldUri, file.newUri);
      }
    }),
  );
  return context;
}

//print to the output channel
export const printChannelOutput = (content: string, reveal = false): void => {
  outputChannel.appendLine(content);
  if (reveal) {
    outputChannel.show(true);
  }
};

export const getStorage = () => {
  return storage;
};

const readExplorerSelection = (
  clickedFile?: vscode.Uri,
  selectedFiles?: vscode.Uri[],
): vscode.Uri[] => selectedFiles ?? (clickedFile ? [clickedFile] : []);

// This method is called when the extension is deactivated
export function deactivate() {}
