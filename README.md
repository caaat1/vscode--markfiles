# Mark & Pin Files

**Mark & Pin Files** marks files in the file explorer with a push pin 📌, or a symbol or color you choose: one by one, by folder, or by any mix of selected files and folders. It is a fork of [Mark Files](https://marketplace.visualstudio.com/items?itemName=vquelque.markfiles) by vquelque, adding commands that mark or unmark all files in a folder or in a selection, with or without subfolders. It was called Mark Files Plus until version 2.5.0; its settings and your marks stay as they were.

## Coming from Mark Files

- Marks don't carry over, as each extension keeps its own. To bring them along, run `Export marked files to a file` in Mark Files and keep the name `scope`; then disable Mark Files, and run `Reload marked files from scope file` in Mark & Pin Files.
- Disable or uninstall Mark Files, so only one extension marks your files.
- Settings moved from `markfiles.` to `markFilesPlus.`.

## Features

The extension allows you to mark/unmark files by:

- Providing a `scope.txt` file in the workspace root folder. The file contains a list of patterns for files to include in the scope. The patterns are written using the [.gitignore format](https://git-scm.com/docs/gitignore#_pattern_format), e.g., `**.sol` to include all Solidity files in all directories.
- Right clicking in the explorer, whose context menu offers what fits the item:
  - on a file, `Mark file`, or `Unmark file` once it is marked;
  - on a folder, `Mark all files in the folder` or `Unmark all files in the folder`, for the files the explorer shows directly in it, or `Mark all files in the folder recursively` or `Unmark all files in the folder recursively`, for every file under it;
  - on one of several selected items, `Mark selected items` or `Unmark selected items`, for each selected file and each selected folder's own files, or `Mark selected items recursively` or `Unmark selected items recursively`, for each selected file and every file under each selected folder.

  When a folder is among the items, a confirmation is asked whenever existing marks would be lost.

- Right clicking on an editor tab and selecting `Mark/Unmark current file` from the context menu, for that tab's file.
- Running any of these commands from the command palette, where they are listed under `Mark & Pin Files`, along with `Unmark all files in the workspace`. The explorer's commands take what is selected in the explorer when it has the focus, or else the active editor's file. To read the selection they use VS Code's own Copy Path, then put the clipboard's text back; anything else on the clipboard, such as an image, is lost.

The Marked Files view, in the explorer's side bar, lists the marked files as a folder tree, with their number in its title. Click a file to open it; the button beside a file or a folder unmarks it. When you don't need the view, hide it with `Hide the Marked Files view`, in the view's `…` menu or the command palette, and bring it back with `Show the Marked Files view`.

Note that the marked files are stored in the workspace local storage. In case of multi-root workspaces, if you don't save the workspace, the marks will be discarded if the workspace is closed. You can also export the marked files to a file on disk by invoking the `Export marked files to a file` command. For multi-root workspaces, marked files will be exported to individual files located at the root of each opened folder. Marked files exported to disk can be re-imported by naming the export file as `scope.txt`, and using the import feature.

### Mark and unmark files from the explorer's context menu

![Marking a file, a folder and a mixed selection from the explorer's context menu, then unmarking a folder recursively](image/markfile.gif)

### Import marks from `scope.txt` file

![Mark files from scope file](image/scope.gif)

## Extension Settings

This extension contributes the following settings:

- `markFilesPlus.colorMarkedFile`: Choose whether to mark files by adding an icon, changing the color of the file name or both.
- `markFilesPlus.markedFileIcon`: Choose the symbol to use for marked files: one or two characters, an emoji counting as one. `Choose the symbol for marked files`, in the command palette, offers a few, and takes any other.
- `markFilesPlus.autoloadFromScope`: Choose whether to load marks from `scope.txt` at startup when no file in the workspace is marked. Off by default.
- `markFilesPlus.showInExplorerMenu`: Choose whether the explorer's context menu shows the commands. On by default. The command palette offers them either way, and switches this setting with `Hide the commands from the explorer's context menu` and `Show the commands in the explorer's context menu`.
- `markFilesPlus.showMarkedFileView`: Choose whether the explorer's side bar has the Marked Files view. On by default.

The color used to mark files can be changed by modifying the following key in your `settings.json` file:

```json
"workbench.colorCustomizations": {
    "markFilesPlus.markedFileColor": "#7ad108"
}
```

## Release Notes

Check [CHANGELOG.md](CHANGELOG.md)
