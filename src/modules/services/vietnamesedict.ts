import { TranslateService } from "./base";

/**
 * Vietnamese Dictionary Service
 *
 * Uses the local dictionary data (vietnamese_dictionary_compact.json)
 * to provide offline word lookups with:
 * - IPA pronunciation
 * - Vietnamese definitions
 * - Chinese definitions
 * - Han-Nom characters
 * - Han-Viet readings
 */
export const VietnameseDict: TranslateService = {
  id: "vietnamesedict",
  type: "word",
  name: "Vietnamese Dictionary",

  async translate(data) {
    // Normalize Unicode to NFC form to handle Vietnamese diacritics correctly
    const word = data.raw.toLowerCase().trim().normalize("NFC");

    // Try to load dictionary from the addon's data directory
    let dictionary: Record<string, any> = {};
    try {
      const response = await Zotero.HTTP.request(
        "GET",
        "resource://zoterovipdfdict/data/vietnamese_dictionary_compact.json",
        { responseType: "json" },
      );
      dictionary = response.response;
    } catch (e) {
      // Fallback: try loading from relative path
      try {
        const response = await Zotero.HTTP.request(
          "GET",
          "chrome://zoterovipdfdict/content/data/vietnamese_dictionary_compact.json",
          { responseType: "json" },
        );
        dictionary = response.response;
      } catch (e2) {
        throw `Failed to load dictionary data. Please ensure the dictionary file is installed correctly.`;
      }
    }

    const entry = dictionary[word];

    if (!entry) {
      // Try partial match for compound words
      const partialMatches = Object.keys(dictionary).filter(
        (key) => key.includes(word) || word.includes(key),
      );
      if (partialMatches.length > 0) {
        const topMatches = partialMatches.slice(0, 5);
        let result = `Word "${word}" not found. Did you mean:\n`;
        for (const match of topMatches) {
          const e = dictionary[match];
          result += `\n• ${match}`;
          if (e.pos) result += ` (${e.pos})`;
          if (e.glosses?.length) {
            result += `: ${e.glosses.filter((g: string) => g).slice(0, 2).join("; ")}`;
          }
        }
        data.result = result;
        return;
      }
      throw `Word "${word}" not found in Vietnamese dictionary.`;
    }

    let result = "";

    // Pronunciation
    if (entry.pronunciations?.length) {
      const uniqueIpas = new Set<string>();
      for (const p of entry.pronunciations) {
        if (p.ipa && !uniqueIpas.has(p.ipa)) {
          uniqueIpas.add(p.ipa);
          result += `📢 ${p.ipa}`;
          if (p.region) result += ` (${p.region})`;
          result += "\n";
        }
      }
    }

    // Part of speech
    if (entry.pos) {
      result += `[${entry.pos}] `;
    }

    // Vietnamese definitions (NFC normalized)
    if (entry.glosses?.length) {
      const viGlosses = entry.glosses.filter((g: string) => g);
      if (viGlosses.length > 0) {
        result += "\n" + viGlosses.map((g: string) => g.normalize("NFC")).join("\n");
      }
    }

    // Chinese definitions
    if (entry.glosses_zh?.length) {
      const zhGlosses = entry.glosses_zh.filter((g: string) => g);
      if (zhGlosses.length > 0) {
        result += "\n---\n中文: " + zhGlosses.map((g: string) => g.normalize("NFC")).join("\n");
      }
    }

    // Han-Nom characters (NFC normalized)
    if (entry.han_nom?.length) {
      result += "\n喃字: " + entry.han_nom.map((c: string) => c.normalize("NFC")).join(" ");
    }

    // Han-Viet readings (NFC normalized)
    if (entry.han_viet?.length) {
      result += "\n汉越音: " + entry.han_viet.map((r: string) => r.normalize("NFC")).join(" ");
    }

    data.result = result.normalize("NFC");
  },
};
