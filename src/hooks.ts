import { config } from "../package.json";
import { initLocale } from "./utils/locale";
import {
  registerPrefsScripts,
  registerPrefsWindow,
} from "./modules/preferenceWindow";
import { setDefaultPrefSettings } from "./modules/defaultPrefs";
import { registerReaderTabPanel } from "./modules/tabpanel";

async function onStartup() {
  await Promise.all([
    Zotero.initializationPromise,
    Zotero.unlockPromise,
    Zotero.uiReadyPromise,
  ]);

  if (__env__ === "development") {
    const loadDevToolWhen = `Plugin ${config.addonID} startup`;
    // @ts-ignore - Plugin instance is not typed
    const addonInstance = Zotero[config.addonInstance];
    if (addonInstance) {
      addonInstance.data.ztoolkit.log(loadDevToolWhen);
    }
  }

  initLocale();

  setDefaultPrefSettings();

  registerPrefsWindow();

  // Register reader tab panel during startup (ItemPaneManager.registerSection must be called early)
  registerReaderTabPanel();

  // Load custom elements into existing windows (Zotero doesn't call onMainWindowLoad for existing windows)
  await Promise.all(
    Zotero.getMainWindows().map((win) => onMainWindowLoad(win)),
  );
}

async function onMainWindowLoad(win: Window): Promise<void> {
  // Guard: skip if custom elements are already loaded in this window
  if ((win as any).__zoterovipdfdictLoaded) return;
  (win as any).__zoterovipdfdictLoaded = true;

  await new Promise((resolve) => {
    if (win.document.readyState !== "complete") {
      win.document.addEventListener("readystatechange", () => {
        if (win.document.readyState === "complete") {
          resolve(void 0);
        }
      });
    }
    resolve(void 0);
  });

  await Promise.all([
    Zotero.initializationPromise,
    Zotero.unlockPromise,
    Zotero.uiReadyPromise,
  ]);

  // Load custom elements into the window scope so customElements.define()
  // runs in the window's context (not the sandbox's)
  Services.scriptloader.loadSubScript(
    `chrome://${config.addonRef}/content/scripts/customElements.js`,
    win,
  );


  (win as any).MozXULElement.insertFTLIfNeeded(
    `${config.addonRef}-mainWindow.ftl`,
  );
}

async function onMainWindowUnload(win: Window): Promise<void> {
  win.document
    .querySelector(`[href="${config.addonRef}-mainWindow.ftl"]`)
    ?.remove();
}

function onShutdown(): void {
  // @ts-ignore - Plugin instance is not typed
  const addonInstance = Zotero[config.addonInstance];
  if (addonInstance) {
    addonInstance.data.ztoolkit.unregisterAll();
    addonInstance.data.alive = false;
  }
  Zotero.getMainWindows().forEach((win) => {
    onMainWindowUnload(win);
  });
  // @ts-ignore - Plugin instance is not typed
  delete Zotero[config.addonInstance];
}

function onNotify(
  event: string,
  type: string,
  ids: Array<string | number>,
  extraData: { [key: string]: any },
) {
  // No-op for now
}

function onPrefsLoad(event: Event) {
  registerPrefsScripts((event.target as any).ownerGlobal);
}

export default {
  onStartup,
  onMainWindowLoad,
  onMainWindowUnload,
  onShutdown,
  onNotify,
  onPrefsLoad,
};
