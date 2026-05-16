import { DictPanel } from "../elements/dictPanel";

const elements = {
  "dict-plugin-panel": DictPanel,
} as unknown as Record<string, CustomElementConstructor>;

for (const [key, constructor] of Object.entries(elements)) {
  if (!customElements.get(key)) {
    customElements.define(key, constructor);
  }
}
