import type { Locator, Page } from 'playwright-core'

import packageJson from '../../package.json' with { type: 'json' }

function readCommandTitle(command: string): string {
  const entry = packageJson.contributes.commands.find(
    (each) => each.command === command
  )
  return entry?.title ?? command
}

function locateExplorerRow(page: Page, name: string): Locator {
  return page
    .locator('.explorer-folders-view .monaco-list-row .label-name')
    .getByText(name, { exact: true })
}

function locateMenu(page: Page): Locator {
  return page.locator('.monaco-menu')
}

function locateMenuItem(page: Page, command: string): Locator {
  return locateMenu(page)
    .locator('.action-label')
    .getByText(readCommandTitle(command), { exact: true })
}

function locateQuickInput(page: Page): Locator {
  return page.locator('.quick-input-widget')
}

function locateDialogButton(page: Page, label: string): Locator {
  return page
    .locator('.monaco-dialog-box')
    .getByRole('button', { exact: true, name: label })
}

function locateNotificationButton(page: Page, label: string): Locator {
  return page
    .locator('.notifications-toasts')
    .getByRole('button', { exact: true, name: label })
}

export {
  locateDialogButton,
  locateExplorerRow,
  locateMenu,
  locateMenuItem,
  locateNotificationButton,
  locateQuickInput,
  readCommandTitle,
}
