import { config } from "../../package.json";
import { getLocaleID } from "../utils/locale";
import { DictPanel } from "../elements/dictPanel";

let dictPaneKey = "";

export function registerReaderTabPanel() {
  // Register dictionary section only
  const dictKey = Zotero.ItemPaneManager.registerSection({
    paneID: "vietnamese-dictionary",

    pluginID: config.addonID,
    header: {
      l10nID: getLocaleID("dictPaneSection-header"),
      icon: `chrome://${config.addonRef}/content/icons/section-16.svg`,
    },
    sidenav: {
      l10nID: getLocaleID("dictPaneSection-sidenav"),
      icon: `chrome://${config.addonRef}/content/icons/section-20.svg`,
      // @ts-ignore
      orderable: false,
    },
    bodyXHTML: "<dict-plugin-panel />",
    onInit: ({ body, refresh }: { body: HTMLElement; refresh: () => void }) => {
      const paneUID = Zotero.Utilities.randomString(8);
      body.dataset.paneUid = paneUID;
      // @ts-ignore - Plugin instance is not typed
      const addonInstance = Zotero[config.addonInstance];
      if (addonInstance) {
        addonInstance.data.panel.activePanels[paneUID] = refresh;
      }
    },
    onDestroy: (options: any) => {
      const { body } = options;
      const paneUID = body.dataset.paneUid;
      // @ts-ignore - Plugin instance is not typed
      const addonInstance = Zotero[config.addonInstance];
      if (addonInstance) {
        delete addonInstance.data.panel.activePanels[paneUID];
      }
    },
    onRender: ({ body, item }: { body: HTMLElement; item: Zotero.Item }) => {
      const panel = body.querySelector("dict-plugin-panel") as unknown as DictPanel;
      panel.item = item;
      panel.render();
    },
    onItemChange: ({
      tabType,
      item,
      body,
      setEnabled,
    }: {
      tabType: string;
      item: Zotero.Item;
      body: HTMLElement;
      setEnabled: (enabled: boolean) => void;
    }) => {
      if (tabType !== "reader") {
        setEnabled(false);
      }
      body.dataset.itemID = String(item?.id);
      return true;
    },
    sectionButtons: [],
  });
  if (dictKey) dictPaneKey = dictKey;
}

export function updateReaderTabPanels() {
  // @ts-ignore - Plugin instance is not typed
  const addonInstance = Zotero[config.addonInstance];
  if (addonInstance) {
    Object.values(addonInstance.data.panel.activePanels).forEach((refresh: any) =>
      refresh(),
    );
  }
}
