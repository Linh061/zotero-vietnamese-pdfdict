import { config } from "../../package.json";

export function initLocale() {
  // @ts-ignore - addon instance not typed
  const addon = Zotero[config.addonInstance];
  addon.data.locale.current = Zotero.locale;
}

export function getString(name: string): string {
  // @ts-ignore - addon instance not typed
  const addon = Zotero[config.addonInstance];
  const locale = addon.data.locale.current || Zotero.locale;
  try {
    return Zotero.getString(`${config.addonRef}.${name}`, [], locale);
  } catch {
    return name;
  }
}

/**
 * Get the locale ID with addonRef prefix for use in data-l10n-id attributes.
 * This generates the full key that matches the FTL file message IDs.
 */
export function getLocaleID(id: string): string {
  return `${config.addonRef}-${id}`;
}
