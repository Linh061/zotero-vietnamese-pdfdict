import { config } from "../../package.json";
import { PluginCEBase } from "./base.js";

/**
 * Normalize text to NFC form for consistent Vietnamese diacritics display
 */
function normalizeText(text: string): string {
  return text.normalize("NFC");
}

interface DictEntry {
  pos: string;
  glosses: string[];
  glosses_zh: string[];
  han_nom: string[];
  han_viet: string[];
  pronunciations: { ipa: string; region?: string }[];
}

/**
 * DictPanel - a clean, minimal Vietnamese dictionary panel.
 * Only contains a search bar and results area.
 * Uses DOM API (not innerHTML) to avoid Zotero's XUL flattening of unsafe nodes.
 */
export class DictPanel extends PluginCEBase {
  _item: Zotero.Item | null = null;
  _dictionary: Record<string, DictEntry> | null = null;
  _reverseIndex: Map<string, string[]> | null = null;

  get item() {
    return this._item;
  }

  set item(val) {
    this._item = val;
  }

  get content() {
    // Use MozXULElement.parseXULToFragment to load CSS via <linkset>
    return MozXULElement.parseXULToFragment(`
      <linkset>
        <html:link
          rel="stylesheet"
          href="chrome://${config.addonRef}/content/styles/panel.css"
        ></html:link>
      </linkset>
      <div id="dict-container" class="dict-container">
        <div class="dict-search-bar">
          <html:input id="dict-word-input" type="text" class="dict-search-input" placeholder="查词" />
          <html:button id="dict-lookup" class="dict-search-btn">查词</html:button>
        </div>
        <div id="dict-result-area" class="dict-result-area"></div>
      </div>
    `);
  }

  init(): void {
    this._loadDictionary();

    this.querySelector("#dict-lookup")?.addEventListener("click", () => {
      this._doLookup();
    });

    this.querySelector("#dict-word-input")?.addEventListener("keypress", (e: Event) => {
      const ke = e as KeyboardEvent;
      if (ke.key === "Enter") {
        this._doLookup();
      }
    });
  }

  destroy(): void {}

  async _loadDictionary() {
    const paths = [
      "chrome://zoterovipdfdict/content/data/vietnamese_dictionary_compact.json",
    ];

    for (const path of paths) {
      try {
        const response = await fetch(path);
        if (response.ok) {
          this._dictionary = await response.json() as unknown as Record<string, DictEntry>;
          this._buildReverseIndex();
          console.log("Dictionary loaded successfully from", path);
          return;
        }
      } catch (e) {
        console.log("Failed to load dictionary from", path, e);
      }
    }

    console.log("Failed to load dictionary data from all paths");
  }

  _buildReverseIndex() {
    if (!this._dictionary) return;
    this._reverseIndex = new Map();

    for (const [word, entry] of Object.entries(this._dictionary)) {
      for (const gloss of entry.glosses) {
        const cleanGloss = gloss.replace(/[\[\]]/g, "").toLowerCase().trim();
        if (!cleanGloss) continue;
        const words = cleanGloss.split(/[\s,;]+/);
        for (const w of words) {
          if (w.length < 2) continue;
          if (!this._reverseIndex.has(w)) {
            this._reverseIndex.set(w, []);
          }
          this._reverseIndex.get(w)!.push(word);
        }
      }

      for (const gloss of entry.glosses_zh) {
        const cleanGloss = gloss.replace(/[\[\]]/g, "").trim();
        if (!cleanGloss) continue;
        if (!this._reverseIndex.has(cleanGloss)) {
          this._reverseIndex.set(cleanGloss, []);
        }
        this._reverseIndex.get(cleanGloss)!.push(word);
      }
    }
  }

  /**
   * Create a text node or highlighted <mark> element for a matched portion.
   * Uses DOM API to avoid Zotero's XUL flattening of innerHTML.
   */
  _createHighlightedText(word: string, query: string): (Text | HTMLElement)[] {
    const nodes: (Text | HTMLElement)[] = [];
    if (!query) {
      nodes.push(document.createTextNode(word));
      return nodes;
    }
    const lower = word.toLowerCase();
    const qLower = query.toLowerCase();
    let idx = lower.indexOf(qLower);
    if (idx === -1) {
      nodes.push(document.createTextNode(word));
      return nodes;
    }
    if (idx > 0) {
      nodes.push(document.createTextNode(word.slice(0, idx)));
    }
    const mark = document.createElement("mark");
    mark.className = "dict-highlight";
    mark.textContent = word.slice(idx, idx + query.length);
    nodes.push(mark);
    if (idx + query.length < word.length) {
      nodes.push(document.createTextNode(word.slice(idx + query.length)));
    }
    return nodes;
  }

  async _doLookup() {
    const input = this.querySelector("#dict-word-input") as HTMLInputElement;
    const resultArea = this.querySelector("#dict-result-area") as HTMLElement;

    if (!input || !resultArea) return;

    const rawWord = input.value.trim();
    if (!rawWord) {
      resultArea.textContent = "";
      return;
    }

    const word = normalizeText(rawWord.toLowerCase().trim());

    // Show loading
    resultArea.textContent = "";
    const loadingDiv = document.createElement("div");
    loadingDiv.className = "dict-loading";
    loadingDiv.textContent = "...";
    resultArea.appendChild(loadingDiv);

    if (!this._dictionary) {
      await this._loadDictionary();
    }

    if (!this._dictionary) {
      resultArea.textContent = "";
      const errorDiv = document.createElement("div");
      errorDiv.className = "dict-error";
      errorDiv.textContent = "词典加载失败";
      resultArea.appendChild(errorDiv);
      return;
    }

    // Step 1: Exact match
    const exactEntry = this._dictionary[word];
    if (exactEntry) {
      resultArea.textContent = "";
      resultArea.appendChild(this._buildEntryElement(word, exactEntry));
      return;
    }

    // Step 2: Fuzzy match
    const allKeys = Object.keys(this._dictionary);
    const results: { key: string; score: number }[] = [];

    for (const key of allKeys) {
      let score = 0;
      const keyLower = key.toLowerCase();

      if (keyLower === word) {
        score = 100;
      } else if (keyLower.startsWith(word)) {
        score = 80 - Math.abs(keyLower.length - word.length);
      } else if (word.startsWith(keyLower)) {
        score = 70 - Math.abs(keyLower.length - word.length);
      } else if (keyLower.includes(word)) {
        score = 50;
      } else if (word.includes(keyLower)) {
        score = 40;
      } else {
        const dist = this._levenshtein(keyLower, word);
        if (dist <= 2) {
          score = 30 - dist * 5;
        }
      }

      if (score > 0) {
        results.push({ key, score });
      }
    }

    results.sort((a, b) => b.score - a.score);

    if (results.length > 0) {
      resultArea.textContent = "";
      const topResults = results.slice(0, 20);
      for (const { key, score } of topResults) {
        const e = this._dictionary[key];
        const matchClass =
          score >= 70 ? "match-high" : score >= 40 ? "match-mid" : "match-low";
        const item = document.createElement("div");
        item.className = `dict-result-item ${matchClass}`;

        // Word with highlight
        const wordSpan = document.createElement("span");
        wordSpan.className = "dict-word";
        const highlightedNodes = this._createHighlightedText(key, rawWord);
        for (const n of highlightedNodes) {
          wordSpan.appendChild(n);
        }
        item.appendChild(wordSpan);

        // POS
        if (e.pos) {
          const posSpan = document.createElement("span");
          posSpan.className = "dict-pos";
          posSpan.textContent = ` ${e.pos}`;
          item.appendChild(posSpan);
        }

        // Gloss - each on its own line, strip brackets
        if (e.glosses?.length) {
          const glossesDiv = document.createElement("div");
          glossesDiv.className = "dict-glosses";
          const glosses = e.glosses.filter((g: string) => g && !g.match(/^\[Category:.*\]\]$/)).slice(0, 3);
          for (const g of glosses) {
            const glossDiv = document.createElement("div");
            glossDiv.className = "dict-gloss";
            glossDiv.textContent = g.replace(/[\[\]]/g, "");
            glossesDiv.appendChild(glossDiv);
          }
          item.appendChild(glossesDiv);
        }

        resultArea.appendChild(item);
      }
      return;
    }

    // Step 3: Reverse lookup
    if (this._reverseIndex) {
      const reverseResults = this._reverseLookup(word);
      if (reverseResults.length > 0) {
        resultArea.textContent = "";
        const titleDiv = document.createElement("div");
        titleDiv.className = "dict-section-title";
        titleDiv.textContent = "反查结果：";
        resultArea.appendChild(titleDiv);

        const topResults = reverseResults.slice(0, 15);
        for (const { vietWord } of topResults) {
          const e = this._dictionary[vietWord];
          const item = document.createElement("div");
          item.className = "dict-result-item match-low";

          const wordSpan = document.createElement("span");
          wordSpan.className = "dict-word";
          wordSpan.textContent = vietWord;
          item.appendChild(wordSpan);

          if (e.pos) {
            const posSpan = document.createElement("span");
            posSpan.className = "dict-pos";
            posSpan.textContent = ` ${e.pos}`;
            item.appendChild(posSpan);
          }

          // Gloss - each on its own line, strip brackets
          if (e.glosses?.length) {
            const glossesDiv = document.createElement("div");
            glossesDiv.className = "dict-glosses";
            const glosses = e.glosses.filter((g: string) => g && !g.match(/^\[Category:.*\]\]$/)).slice(0, 3);
            for (const g of glosses) {
              const glossDiv = document.createElement("div");
              glossDiv.className = "dict-gloss";
              glossDiv.textContent = g.replace(/[\[\]]/g, "");
              glossesDiv.appendChild(glossDiv);
            }
            item.appendChild(glossesDiv);
          }

          resultArea.appendChild(item);
        }
        return;
      }
    }

    // No results
    resultArea.textContent = "";
    const noResultDiv = document.createElement("div");
    noResultDiv.className = "dict-no-result";
    noResultDiv.textContent = `未找到 "${rawWord}"`;
    resultArea.appendChild(noResultDiv);
  }

  _levenshtein(a: string, b: string): number {
    const m = a.length, n = b.length;
    const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        dp[i][j] = a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
    return dp[m][n];
  }

  _reverseLookup(query: string): { vietWord: string; score: number }[] {
    if (!this._reverseIndex || !this._dictionary) return [];

    const results = new Map<string, number>();

    if (this._reverseIndex.has(query)) {
      for (const vietWord of this._reverseIndex.get(query)!) {
        results.set(vietWord, (results.get(vietWord) || 0) + 10);
      }
    }

    for (const [glossWord, vietWords] of this._reverseIndex.entries()) {
      if (glossWord.includes(query) || query.includes(glossWord)) {
        for (const vietWord of vietWords) {
          results.set(vietWord, (results.get(vietWord) || 0) + 5);
        }
      }
    }

    return Array.from(results.entries())
      .map(([vietWord, score]) => ({ vietWord, score }))
      .sort((a, b) => b.score - a.score);
  }

  /**
   * Build a full entry display element using DOM API (no innerHTML).
   */
  _buildEntryElement(word: string, entry: DictEntry): HTMLElement {
    const container = document.createElement("div");
    container.className = "dict-entry";

    // Word header
    const header = document.createElement("div");
    header.className = "dict-entry-header";

    const wordSpan = document.createElement("span");
    wordSpan.className = "dict-entry-word";
    wordSpan.textContent = word;
    header.appendChild(wordSpan);

    if (entry.pos) {
      const posSpan = document.createElement("span");
      posSpan.className = "dict-pos";
      posSpan.textContent = ` ${entry.pos}`;
      header.appendChild(posSpan);
    }
    container.appendChild(header);

    // Pronunciation - deduplicate by IPA string, merge regions for same IPA
    if (entry.pronunciations?.length) {
      const ipaMap = new Map<string, string[]>();
      for (const p of entry.pronunciations) {
        if (p.ipa) {
          if (!ipaMap.has(p.ipa)) {
            ipaMap.set(p.ipa, []);
          }
          if (p.region) {
            ipaMap.get(p.ipa)!.push(p.region);
          }
        }
      }
      for (const [ipa, regions] of ipaMap) {
        const pronDiv = document.createElement("div");
        pronDiv.className = "dict-pronunciation";
        pronDiv.textContent = ipa;
        if (regions.length > 0) {
          const regionSpan = document.createElement("span");
          regionSpan.className = "dict-region";
          regionSpan.textContent = ` (${regions.join(", ")})`;
          pronDiv.appendChild(regionSpan);
        }
        container.appendChild(pronDiv);
      }
    }

    // Helper: check if a string contains CJK (Chinese/Japanese/Korean) characters
    function hasCJK(text: string): boolean {
      return /[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff\u3000-\u303f\uff00-\uffef]/.test(text);
    }

    // Helper: check if a string is a [Category:...] tag (redundant classification info)
    function isCategoryTag(text: string): boolean {
      return /^\[Category:.*\]\]$/.test(text);
    }

    // Helper: strip [[ and ]] brackets from text
    function stripBrackets(text: string): string {
      return text.replace(/[\[\]]/g, "");
    }

    // Helper: remove hy:漢字 / hy:hz annotations (e.g. [hy:漢字], <hy:漢字>, [hy:hz], <hy:hz>)
    function stripHyAnnotations(text: string): string {
      return text.replace(/[\[<]hy:(?:漢字|hz)[\]>]?/g, "").trim();
    }

    // Separate glosses into English and Chinese categories
    const englishGlosses: string[] = [];
    const chineseGlosses: string[] = [];

    // Process glosses (primary field): items with CJK characters are Chinese, others are English
    if (entry.glosses?.length) {
      for (const g of entry.glosses) {
        if (!g || isCategoryTag(g)) continue;
        const clean = stripBrackets(stripHyAnnotations(g));
        if (!clean) continue;
        if (g.includes("[[") || hasCJK(g)) {
          chineseGlosses.push(clean);
        } else {
          englishGlosses.push(clean);
        }
      }
    }

    // Process glosses_zh (Chinese field): add items not already in chineseGlosses
    if (entry.glosses_zh?.length) {
      for (const g of entry.glosses_zh) {
        if (!g || isCategoryTag(g)) continue;
        const clean = stripBrackets(stripHyAnnotations(g));
        if (!clean) continue;
        if (!chineseGlosses.includes(clean)) {
          chineseGlosses.push(clean);
        }
      }
    }

    // English definitions - blue
    if (englishGlosses.length > 0) {
      const defsDiv = document.createElement("div");
      defsDiv.className = "dict-definitions";
      for (const g of englishGlosses) {
        const defDiv = document.createElement("div");
        defDiv.className = "dict-definition";
        defDiv.textContent = g.normalize("NFC");
        defsDiv.appendChild(defDiv);
      }
      container.appendChild(defsDiv);
    }

    // Chinese definitions - green
    if (chineseGlosses.length > 0) {
      const zhSection = document.createElement("div");
      zhSection.className = "dict-definitions dict-zh-section";
      for (const g of chineseGlosses) {
        const defDiv = document.createElement("div");
        defDiv.className = "dict-definition dict-zh";
        defDiv.textContent = g.normalize("NFC");
        zhSection.appendChild(defDiv);
      }
      container.appendChild(zhSection);
    }

    // Han-Nom characters - purple
    if (entry.han_nom?.length) {
      const extraDiv = document.createElement("div");
      extraDiv.className = "dict-extra";
      extraDiv.textContent = entry.han_nom.map((c: string) => c.normalize("NFC")).join(" ");
      container.appendChild(extraDiv);
    }

    // Han-Viet readings - purple
    if (entry.han_viet?.length) {
      const extraDiv = document.createElement("div");
      extraDiv.className = "dict-extra";
      extraDiv.textContent = entry.han_viet.map((r: string) => r.normalize("NFC")).join(" ");
      container.appendChild(extraDiv);
    }

    return container;
  }

  render() {
    // Nothing special to render on each update
  }
}
