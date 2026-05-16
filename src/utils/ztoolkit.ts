import { ZoteroToolkit } from "zotero-plugin-toolkit";

export function createZToolkit(): ZToolkit {
  return new ZoteroToolkit() as unknown as ZToolkit;
}
