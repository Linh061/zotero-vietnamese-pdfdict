import { config, homepage } from "../../package.json";
import { getString } from "../utils/locale";

export function registerPrefsWindow() {
  // @ts-ignore - Zotero types
  Zotero.PreferencePanes.register({
    pluginID: config.addonID,
    src: `chrome://${config.addonRef}/content/preferences.xhtml`,
    label: getString("pref-title"),
    image: `chrome://${config.addonRef}/content/icons/favicon.png`,

    helpURL: homepage,
  });
}

export function registerPrefsScripts(_window: Window) {
  // This function is called when the prefs window is opened
  // @ts-ignore - Plugin instance is not typed
  const addonInstance = Zotero[config.addonInstance];
  if (addonInstance) {
    addonInstance.data.prefs.window = _window;
  }

  // Load FTL files for preferences localization
  try {
    (_window as any).MozXULElement.insertFTLIfNeeded(
      `${config.addonRef}-preferences.ftl`,
    );
  } catch (e) {
    console.error("Failed to load preferences FTL", e);
  }
}
