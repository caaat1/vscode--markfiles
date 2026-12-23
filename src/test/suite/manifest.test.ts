import * as assert from "assert";
import * as vscode from "vscode";
import {
  configurationSection,
  markedFileColorId,
} from "../../fileDecorationProvider";
import { extension } from "../utils";

type ManifestCommand = { command: string };
type ManifestColor = { id: string };
type ManifestConfiguration = { properties: Record<string, unknown> };
type ManifestContributes = {
  colors: ManifestColor[];
  commands: ManifestCommand[];
  configuration: ManifestConfiguration;
};
type Manifest = { contributes: ManifestContributes };

suite("Manifest", () => {
  const { contributes } = extension.packageJSON as Manifest;

  test("Every command the manifest contributes is registered", async () => {
    await extension.activate();
    const registered = new Set(await vscode.commands.getCommands(true));
    const unregistered = contributes.commands
      .map(({ command }) => command)
      .filter((command) => !registered.has(command));
    assert.deepStrictEqual(unregistered, []);
  });

  test("Every setting the manifest contributes is in the section the code reads", () => {
    const outside = Object.keys(contributes.configuration.properties).filter(
      (key) => !key.startsWith(`${configurationSection}.`),
    );
    assert.deepStrictEqual(outside, []);
  });

  test("The manifest contributes the colour the code marks files with", () => {
    assert.deepStrictEqual(
      contributes.colors.map(({ id }) => id),
      [markedFileColorId],
    );
  });
});
