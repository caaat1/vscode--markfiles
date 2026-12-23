import * as assert from "assert";
import * as vscode from "vscode";
import {
  configurationSection,
  markedFileColorId,
  markedPathsContextKey,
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
type WhenContext = Readonly<Record<string, unknown>>;
type MenuSituation = { context: WhenContext; name: string };

const isWhenTermTrue = (term: string, context: WhenContext): boolean => {
  const membership = /^(\S+)\s+(not\s+)?in\s+(\S+)$/.exec(term);
  if (membership) {
    const [, itemKey, negation, sourceKey] = membership;
    const item = context[itemKey];
    const source = context[sourceKey];
    const found =
      typeof item === "string" &&
      (Array.isArray(source)
        ? source.includes(item)
        : typeof source === "object" &&
          source !== null &&
          Object.prototype.hasOwnProperty.call(source, item));
    return negation ? !found : found;
  }
  const negated = /^!(\w+)$/.exec(term);
  if (negated) {
    return !context[negated[1]];
  }
  if (/^\w+$/.test(term)) {
    return Boolean(context[term]);
  }
  throw new Error(`The test's model of when clauses doesn't read "${term}"`);
};

const isWhenTrue = (when: string | undefined, context: WhenContext) =>
  when === undefined ||
  when.split("&&").every((term) => isWhenTermTrue(term.trim(), context));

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

  test("The explorer's context menu checks marks in the context key the code publishes", () => {
    const keys = contributes.menus["explorer/context"].flatMap(({ when }) =>
      Array.from((when ?? "").matchAll(/\bin\s+(\S+)/g), (match) => match[1]),
    );
    assert.ok(keys.length > 0);
    assert.deepStrictEqual(Array.from(new Set(keys)), [markedPathsContextKey]);
  });

  test("The explorer's context menu offers the commands that fit what is selected", () => {
    const file = "/workspace/src/a.txt";
    const folder = "/workspace/src";
    const situations: MenuSituation[] = [
      {
        context: { resourcePath: file },
        name: "one file, before any mark is published",
      },
      {
        context: { resourcePath: file, [markedPathsContextKey]: {} },
        name: "one unmarked file",
      },
      {
        context: {
          resourcePath: file,
          [markedPathsContextKey]: { [file]: true },
        },
        name: "one marked file",
      },
      {
        context: {
          explorerResourceIsFolder: true,
          resourcePath: folder,
          [markedPathsContextKey]: {},
        },
        name: "one folder",
      },
      {
        context: {
          explorerResourceIsFolder: true,
          resourcePath: folder,
          [markedPathsContextKey]: { [folder]: true },
        },
        name: "one folder at the path of a marked file it replaced",
      },
      {
        context: {
          listMultiSelection: true,
          resourcePath: file,
          [markedPathsContextKey]: { [file]: true },
        },
        name: "several items, right-clicked on a marked file",
      },
      {
        context: {
          explorerResourceIsFolder: true,
          listMultiSelection: true,
          resourcePath: folder,
          [markedPathsContextKey]: {},
        },
        name: "several items, right-clicked on a folder",
      },
    ];
    const folderCommands = [
      "markFilesPlus.markAllFilesInFolder",
      "markFilesPlus.markAllFilesInFolderRecursively",
      "markFilesPlus.unmarkAllFilesInFolder",
      "markFilesPlus.unmarkAllFilesInFolderRecursively",
    ];
    const selectedItemsCommands = [
      "markFilesPlus.markSelectedItems",
      "markFilesPlus.markSelectedItemsRecursively",
      "markFilesPlus.unmarkSelectedItems",
      "markFilesPlus.unmarkSelectedItemsRecursively",
    ];
    const offered = Object.fromEntries(
      situations.map(({ context, name }) => [
        name,
        contributes.menus["explorer/context"]
          .filter(({ when }) => isWhenTrue(when, context))
          .map(({ command }) => command),
      ]),
    );
    assert.deepStrictEqual(offered, {
      "one file, before any mark is published": ["markFilesPlus.markFile"],
      "one unmarked file": ["markFilesPlus.markFile"],
      "one marked file": ["markFilesPlus.unmarkFile"],
      "one folder": folderCommands,
      "one folder at the path of a marked file it replaced": folderCommands,
      "several items, right-clicked on a marked file": selectedItemsCommands,
      "several items, right-clicked on a folder": selectedItemsCommands,
    });
  });

  test("The manifest contributes the colour the code marks files with", () => {
    assert.deepStrictEqual(
      contributes.colors.map(({ id }) => id),
      [markedFileColorId],
    );
  });
});
