import {
  type CancellationToken,
  FileDecoration,
  type FileDecorationProvider,
  ThemeColor,
  type Uri,
  type WorkspaceConfiguration,
  workspace,
} from 'vscode'

import { configSection, markedFileColorId } from './manifest.ts'
import type { MarkStore, MarkStoreChangeEvent } from './markStore.ts'
import { readMarkedFileIcon } from './markedFileIcon.ts'
import { message } from './message.ts'

function hasStyle(style: unknown, part: 'color' | 'icon'): boolean {
  return style === part || style === 'both'
}

function readMarkBadge(
  config: Readonly<WorkspaceConfiguration>
): string | undefined {
  if (!hasStyle(config.get('colorMarkedFile'), 'icon')) {
    return undefined
  }
  return readMarkedFileIcon()
}

function readMarkColor(
  config: Readonly<WorkspaceConfiguration>
): ThemeColor | undefined {
  if (!hasStyle(config.get('colorMarkedFile'), 'color')) {
    return undefined
  }
  return new ThemeColor(markedFileColorId)
}

function createMarkDecoration(): FileDecoration {
  const config = workspace.getConfiguration(configSection)
  const decoration = new FileDecoration(
    readMarkBadge(config),
    message.tooltip.marked,
    readMarkColor(config)
  )
  decoration.propagate = true
  return decoration
}

class MarkDecorationProvider implements FileDecorationProvider {
  readonly #store: Readonly<MarkStore>

  public constructor(store: Readonly<MarkStore>) {
    this.#store = store
  }

  public get onDidChangeFileDecorations(): MarkStoreChangeEvent {
    return this.#store.onDidChange
  }

  public provideFileDecoration(
    uri: Readonly<Uri>,
    token: Readonly<CancellationToken>
  ): FileDecoration | undefined {
    if (token.isCancellationRequested || !this.#store.isMarked(uri.fsPath)) {
      return undefined
    }
    return createMarkDecoration()
  }
}

export { MarkDecorationProvider }
