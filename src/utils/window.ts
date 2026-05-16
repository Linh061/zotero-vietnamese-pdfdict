export function getMainWindow(): Window | null {
  return Zotero.getMainWindows()[0] || null;
}

export function getReaderWindow(): Window | null {
  // @ts-ignore - Zotero types
  return Zotero.Reader.getReaderWindows?.()?.[0] || null;
}

export function isWindowAlive(win: Window): boolean {
  try {
    return !!(win && !win.closed && win.document);
  } catch {
    return false;
  }
}
