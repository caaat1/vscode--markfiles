import { rmSync } from "fs";
import * as path from "path";

import { runTests } from "@vscode/test-electron";
import { createFixture } from "./fixture";

async function main() {
  const workspacePath = createFixture();
  try {
    // The folder containing the Extension Manifest package.json
    // Passed to `--extensionDevelopmentPath`
    const extensionDevelopmentPath = path.resolve(__dirname, "../../");

    // The path to the extension test script
    // Passed to --extensionTestsPath
    const extensionTestsPath = path.resolve(__dirname, "./suite/index");

    // Download VS Code, unzip it and run the integration test
    await runTests({
      extensionDevelopmentPath,
      extensionTestsPath,
      launchArgs: [workspacePath],
    });
  } catch (err) {
    console.error("Failed to run tests");
    process.exitCode = 1;
  } finally {
    rmSync(workspacePath, { force: true, maxRetries: 5, recursive: true });
  }
}

main();
