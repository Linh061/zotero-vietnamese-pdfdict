import { config } from "../../package.json";

export function registerShortcuts() {
  // Shortcuts are not needed for dictionary-only plugin
  // Zotero.Keyboard may not be available in some Zotero versions
  // @ts-ignore - Zotero types
  if (typeof Zotero.Keyboard?.registerShortcut !== "function") {
    ztoolkit.log("Zotero.Keyboard.registerShortcut is not available, skipping shortcut registration");
    return;
  }

  // @ts-ignore - Zotero types
  Zotero.Keyboard.registerShortcut(
    `${config.addonRef}-translate-reader`,
    "Translate in Reader",
    "T",
    {
      command: () => {
        // No-op for dictionary plugin
      },
    },
  );

  // @ts-ignore - Zotero types
  Zotero.Keyboard.registerShortcut(
    `${config.addonRef}-translate-library`,
    "Translate Selected Items",
    "Ctrl+Shift+T",
    {
      command: () => {
        // No-op for dictionary plugin
      },
    },
  );
}
