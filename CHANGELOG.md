# Change Log

All notable changes to "Mark & Pin Files", called "Mark Files Plus" until 2.5.0, and to "Mark Files" before it, are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.5.1] - 2026-12-25

### Changed

- The extension is called Mark & Pin Files, in place of Mark Files Plus: on the Marketplace, in the command palette and in the Output panel. Its ID, `fibber.mark-files-plus`, its command IDs and its settings stay, and so do your marks.
- The Marketplace finds the extension by "marked files" too.

## [2.5.0] - 2026-12-25

### Added

- The Marked Files view, in the explorer's side bar, lists the marked files as a folder tree, to open or unmark them from there. It starts collapsed. `Hide the Marked Files view` and `Show the Marked Files view`, in the command palette, switch the new setting `markFilesPlus.showMarkedFileView`, on by default.
- `Choose the symbol for marked files`, in the command palette, sets the symbol from a short list, or any other you enter.

### Fixed

- The setting `markFilesPlus.markedFileIcon` accepts every single emoji, such as 👨‍💻 and 👍🏽, and letters. With a value VS Code would refuse, files are marked with the default 📌.
- `Unmark file` unmarks a file deleted since, in place of failing.

## [2.4.0] - 2026-12-25

### Added

- Every command is in the command palette, under `Mark Files Plus`. The commands of the explorer's context menu take what is selected in the explorer when it has the focus, or else the active editor's file.
- The explorer's context menu can do without the commands: `Hide the commands from the explorer's context menu` and `Show the commands in the explorer's context menu`, in the command palette, switch the new setting `markFilesPlus.showInExplorerMenu`, on by default.
- The Marketplace finds the extension by "pin", "pushpin" and similar words.

### Fixed

- Renaming or moving a folder in VS Code keeps the marks on the files under it, in place of losing them.

## [2.3.1] - 2026-12-24

### Changed

- The description and the README name every way to mark at once: one file, a folder, or any mix of selected files and folders.
- The README's GIFs are new recordings of this fork's menus and scope file, under the heading "Mark and unmark files from the explorer's context menu" in place of "Mark/Unmark files from contextual menus".
- The author is KGolov, with vquelque, who wrote Mark Files, listed as a contributor.

## [2.3.0] - 2026-12-23

### Changed

- Requires VS Code 1.101 or later, in place of 1.76.
- The command IDs no longer use plurals. Keybindings to the old IDs need the new ones:

  | Old ID                                            | New ID                                             |
  | ------------------------------------------------- | -------------------------------------------------- |
  | `markFilesPlus.markAllFilesInFolder`              | `markFilesPlus.markEveryFileInFolder`              |
  | `markFilesPlus.markAllFilesInFolderRecursively`   | `markFilesPlus.markEveryFileInFolderRecursively`   |
  | `markFilesPlus.markSelectedItems`                 | `markFilesPlus.markSelection`                      |
  | `markFilesPlus.markSelectedItemsRecursively`      | `markFilesPlus.markSelectionRecursively`           |
  | `markFilesPlus.unmarkAllFilesInFolder`            | `markFilesPlus.unmarkEveryFileInFolder`            |
  | `markFilesPlus.unmarkAllFilesInFolderRecursively` | `markFilesPlus.unmarkEveryFileInFolderRecursively` |
  | `markFilesPlus.unmarkAllFilesInWorkspace`         | `markFilesPlus.unmarkEveryFileInWorkspace`         |
  | `markFilesPlus.unmarkSelectedItems`               | `markFilesPlus.unmarkSelection`                    |
  | `markFilesPlus.unmarkSelectedItemsRecursively`    | `markFilesPlus.unmarkSelectionRecursively`         |
  | `markFilesPlus.writeMarkedFilesToDisk`            | `markFilesPlus.exportToScopeFile`                  |

- The package no longer holds the extension's tests and lint configuration.
- The license is in `LICENSE` and the icon's notice in `THIRD_PARTY_NOTICES.md`, in place of `LICENSE.md` and `NOTICE.md`.

### Fixed

- `Reload marked files from scope file` changes nothing when its question is dismissed, in place of going ahead.
- `Export marked files to a file` asks once before overwriting, and writes nothing unless the answer is `Yes`.
- In a workspace of several folders, each folder's `scope.txt` marks only that folder's files, in place of failing on the other folders' files.
- At startup, a mark left on a file deleted since no longer keeps the explorer's context menu from telling marked files apart.

## [2.2.0] - 2026-12-23

### Changed

- The explorer's context menu offers only what fits the item right-clicked:
  - a file: `Mark file`, or `Unmark file` once it is marked;
  - a folder: `Mark all files in the folder`, `Mark all files in the folder recursively`, `Unmark all files in the folder` and `Unmark all files in the folder recursively`;
  - one of several selected items: `Mark selected items`, `Mark selected items recursively`, `Unmark selected items` and `Unmark selected items recursively`, for each selected file and each selected folder's own files, or recursively every file under each selected folder. They ask first only when a folder is selected, as the marks of files picked one by one are in sight.
- The folder commands that reach into subfolders have the IDs `markFilesPlus.markAllFilesInFolderRecursively` and `markFilesPlus.unmarkAllFilesInFolderRecursively`, in place of `…AndSubfolders`. Keybindings to the old IDs need the new ones.

### Removed

- `Mark/Unmark selected file(s)` (`markFilesPlus.markUnmarkSelectedFile`), which the commands above replace. On a folder it failed with an ENOENT error on Windows, as it built each file's path from the folder's address (`file:///d%3A/…`) in place of its path.

### Fixed

- `Mark/Unmark current file` in an editor tab's context menu acts on that tab's file, not on the active editor's.

## [2.1.0] - 2026-12-23

### Changed

- `Mark all files` and `Unmark all files` act on the folder's own files only, and leave its subfolders as they are. In 2.0.0 they reached into every subfolder.

### Added

- `Mark all files, subfolders included` and `Unmark all files, subfolders included` in a folder's context menu, acting on every file under the folder.
- The confirmations say how far they reach. Unmarking a folder's own files says how many marks its subfolders keep; unmarking with subfolders included says how many of the marks are in subfolders.
- When a folder has files, or marks, only in its subfolders, `Mark all files` and `Unmark all files` say so.

## [2.0.0] - 2026-12-23 \[YANKED\]

### Changed

- Published as Mark Files Plus (`fibber.mark-files-plus`), a fork of Mark Files by vquelque.
- Commands, settings and the colour moved from `markfiles.` to `markFilesPlus.`, so the two extensions' commands don't clash. Settings from Mark Files need entering again, and its marks carry over only through a scope file (see the readme).
- The Output channel is named Mark Files Plus.

## [1.2.1] - 2026-12-23

### Changed

- The icon shows 📌, the pushpin that marks files by default, in place of the round pushpin 📍. It draws the Pushpin of Microsoft's Fluent Emoji (MIT License, see `NOTICE.md`), which is how Windows 11 draws 📌.

## [1.2.0] - 2026-12-23

### Added

- `Mark all files` and `Unmark all files` in a folder's context menu in the explorer, acting on every selected folder. All files are those the explorer shows in the folder. A confirmation is asked whenever existing marks would be lost.
- `Unmark all files in the workspace` in the command palette. It also drops the marks of files that no longer exist.

## [1.1.4] - 2024-08-22

- Fix: Support relative paths starting with `./` in scope file (Thanks @X1pherW0lf)

## [1.1.3] - 2024-07-02

- Fix: Import/Export marked files from scope file on Windows systems.

## [1.1.2] - 2024-06-03

- Fix: empty decoration errors in last vscode builds
- Bump dependencies

## [1.1.1] - 2023-05-11

### Added

- Mark/Unmark folders from the file explorer (this will mark/unmark every subfile/subfolder)

### Changed

- Formatted files using Prettier.

## [1.1.0] - 2023-04-11

### Added

- Mark/Unmark multiple files from the file explorer (Thanks @UsmannK)
- Switch to '.gitignore format' for the `scope.txt` file (Thanks @DavidBDiligence)
- Switch from disk-based storage to workspace memory (for future web compatibility)
- Add a feature to export marked files to a custom file on disk

## [1.0.0] - 2023-03-12

[Unreleased]: https://github.com/caaat1/vscode--markfiles/compare/v2.5.1...HEAD
[2.5.1]: https://github.com/caaat1/vscode--markfiles/compare/v2.5.0...v2.5.1
[2.5.0]: https://github.com/caaat1/vscode--markfiles/compare/v2.4.0...v2.5.0
[2.4.0]: https://github.com/caaat1/vscode--markfiles/compare/v2.3.1...v2.4.0
[2.3.1]: https://github.com/caaat1/vscode--markfiles/compare/v2.3.0...v2.3.1
[2.3.0]: https://github.com/caaat1/vscode--markfiles/compare/v2.2.0...v2.3.0
[2.2.0]: https://github.com/caaat1/vscode--markfiles/compare/v2.1.0...v2.2.0
[2.1.0]: https://github.com/caaat1/vscode--markfiles/compare/v2.0.0...v2.1.0
[2.0.0]: https://github.com/caaat1/vscode--markfiles/compare/v1.2.1...v2.0.0
[1.2.1]: https://github.com/caaat1/vscode--markfiles/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/caaat1/vscode--markfiles/compare/v1.1.4...v1.2.0
[1.1.4]: https://github.com/caaat1/vscode--markfiles/compare/v1.1.3...v1.1.4
[1.1.3]: https://github.com/caaat1/vscode--markfiles/compare/v1.1.2...v1.1.3
[1.1.2]: https://github.com/caaat1/vscode--markfiles/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/caaat1/vscode--markfiles/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/caaat1/vscode--markfiles/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/caaat1/vscode--markfiles/releases/tag/v1.0.0
