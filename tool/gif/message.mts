const message = {
  error: {
    cliMissing: (installPath: string): string =>
      `No resources/app/out/cli.js under ${installPath}.`,
    elementHidden: (locator: string): string => `Not on screen: ${locator}.`,
    installFailed: (vsixPath: string): string =>
      `Could not install ${vsixPath} into the recording's VS Code.`,
    vsixMissing: (vsixPath: string): string =>
      `${vsixPath} is missing: run yarn package first.`,
  },
} as const

export { message }
