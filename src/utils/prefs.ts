import { config } from "../../package.json";

const PREFS_PREFIX = config.prefsPrefix;

export function getPref(prefKey: string) {
  return Zotero.Prefs.get(`${PREFS_PREFIX}.${prefKey}`, true);
}

export function setPref(prefKey: string, value: any) {
  Zotero.Prefs.set(`${PREFS_PREFIX}.${prefKey}`, value, true);
}

export function clearPref(prefKey: string) {
  Zotero.Prefs.clear(`${PREFS_PREFIX}.${prefKey}`, true);
}

export function getPrefJSON(prefKey: string) {
  const value = getPref(prefKey);
  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  }
  return value;
}
