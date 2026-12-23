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
type ManifestMenuItem = { command: string; when?: string };
type ManifestMenus = {
  commandPalette: ManifestMenuItem[];
  "explorer/context": ManifestMenuItem[];
};
type ManifestContributes = {
  colors: ManifestColor[];
  commands: ManifestCommand[];
  configuration: ManifestConfiguration;
  menus: ManifestMenus;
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

  test("Every command in the explorer's context menu is hidden from the command palette", () => {
    const hidden = new Set(
      contributes.menus.commandPalette
        .filter(({ when }) => when === "false")
        .map(({ command }) => command),
    );
    const shown = contributes.menus["explorer/context"]
      .map(({ command }) => command)
      .filter((command) => !hidden.has(command));
    assert.deepStrictEqual(shown, []);
  });

  test("The manifest contributes the colour the code marks files with", () => {
    assert.deepStrictEqual(
      contributes.colors.map(({ id }) => id),
      [markedFileColorId],
    );
  });
});
