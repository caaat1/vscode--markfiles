# Mark Files Plus

**Mark Files Plus** marks files in the file explorer, one by one or every file in a folder at once. It is a fork of [Mark Files](https://marketplace.visualstudio.com/items?itemName=vquelque.markfiles) by vquelque, adding commands that mark or unmark all files in a folder, with or without its subfolders.

## Coming from Mark Files

- Marks don't carry over, as each extension keeps its own. To bring them along, run `Export marked files to a file` in Mark Files and keep the name `scope`; then disable Mark Files, and run `Reload marked files from scope file` in Mark Files Plus.
- Disable or uninstall Mark Files, so only one extension marks your files.
- Settings moved from `markfiles.` to `markFilesPlus.`.

## Features

The extension allows you to mark/unmark files by:

- Providing a `scope.txt` file in the workspace root folder. The file contains a list of patterns for files to include in the scope. The patterns are written using the [.gitignore format](https://git-scm.com/docs/gitignore#_pattern_format), e.g., `**.sol` to include all Solidity files in all directories.
- Selecting one or more files in the explorer and clicking on `Mark/Unmark selected file(s)` from the context menu. Folders in the selection are left as they are: the folder commands below handle them.
- Right clicking on an editor tab and selecting `Mark/Unmark current file` from the context menu, for that tab's file.
- Right clicking on a folder in the explorer and selecting `Mark all files in the folder` or `Unmark all files in the folder`, for the files the explorer shows directly in it (or in each selected folder), or `Mark all files in the folder and subfolders` or `Unmark all files in the folder and subfolders`, for every file under it. A confirmation is asked whenever existing marks would be lost.
- Running `Unmark all files in the workspace` from the command palette.

Note that the marked files are stored in the workspace local storage. In case of mulit-root workspaces, if you don't save the workspace, the marks will be discarded if the workspace is closed. You can also export the marked files to a file on disk by invoking the `Export maked files to a file` command. For multi-root workspaces, marked files will be exported to individual files located at the root of each opened foler. Marked files exported to disk can be re-imported by naming the export file as `scope.txt`, and using the import feature.

### Mark/Unmark files from contextual menus

![Mark/Unmark files](images/markfile.gif)

### Import marks from `scope.txt` file

![Mark files from scope file](images/scope.gif)

## Extension Settings

This extension contributes the following settings:

- `markFilesPlus.colorMarkedFile`: Choose whether to mark files by adding an icon, changing the color of the file name or both.
- `markFilesPlus.markedFileIcon`: Choose the symbol to use for marked files. Note that the symbol must be a single unicode character.

The color used to mark files can be changed by modifying the following key in your `settings.json` file:

```json
"workbench.colorCustomizations": {
    "markFilesPlus.markedFileColor": "#7ad108"
}
```

## Release Notes

Check [CHANGELOG.md](CHANGELOG.md)
