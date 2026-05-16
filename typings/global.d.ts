/// <reference types="zotero-types" />

declare const _globalThis: {
  [key: string]: any;
  Zotero: _ZoteroTypes.Zotero;
  crypto: Crypto;
  TextEncoder: typeof TextEncoder;
  ztoolkit: ZToolkit;
  addon: import("../src/addon").default;
};

declare const __env__: "development" | "production";

declare var addon: import("../src/addon").default;

interface ZToolkit {
  log: (...args: any[]) => void;
  ExtraField: {
    getExtraField: (item: any, field: string) => string | undefined;
    setExtraField: (item: any, field: string, value: string) => void;
  };
  unregisterAll: () => void;
  [key: string]: any;
}

declare var ztoolkit: ZToolkit;

declare namespace _ZoteroTypes {
  namespace Reader {
    interface EventParams<T> {
      popup: HTMLDivElement;
      reader: {
        itemID: number;
      };
      [key: string]: any;
    }
  }
}

// XUL element base class provided by Zotero runtime
declare class XULElementBase extends HTMLElement {
  get content(): DocumentFragment;
  initialized: boolean;
  connectedCallback(): void;
  init(): void;
  destroy(): void;
  _handleWindowUnload(): void;
}

// MozXULElement provided by Zotero runtime
declare namespace MozXULElement {
  function parseXULToFragment(xul: string): DocumentFragment;
  function insertFTLIfNeeded(ftl: string): void;
}
