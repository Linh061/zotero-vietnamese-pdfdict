/**
 * Normalize text to NFC form for consistent Vietnamese diacritics display.
 * Vietnamese characters like ả, ộ, ễ can be represented in different Unicode
 * normalization forms (NFD vs NFC). NFC ensures consistent display across
 * different systems and fonts.
 */
export function normalizeText(text: string): string {
  return text.normalize("NFC");
}

export function stripEmptyLines(str: string, trimStart: boolean = false): string {
  const lines = str.split("\n");
  const filtered = lines.filter((line) => line.trim() !== "");
  if (trimStart) {
    return filtered.join("\n");
  }
  return filtered.join("\n");
}
