import { config } from "../../package.json";

/**
 * Base class for custom HTML elements used in the plugin.
 * Extends XULElementBase which is available in the window context
 * when loaded via Services.scriptloader.loadSubScript().
 */
// @ts-ignore - XULElementBase is available in window context when loaded via loadSubScript
export class PluginCEBase extends XULElementBase {
  _addon!: typeof addon;
  useShadowRoot = false;

  connectedCallback(): void {
    // @ts-ignore - Plugin instance is not typed
    this._addon = Zotero[config.addonInstance];
    if (!this.useShadowRoot) {
      this._renderContent();
      this.initialized = true;
      this.init();
      return;
    }
    this.attachShadow({ mode: "open" });
    const content = this.content;
    if (content) {
      const node = document.importNode(content, true);
      this.shadowRoot?.append(node);
    }
    window.addEventListener("unload", this._handleWindowUnload);
    this.initialized = true;
    this.init();
  }

  _renderContent() {
    const content = this.content;
    if (content) {
      this.append(content);
    }
  }

  // These methods should be overridden by subclasses
  get content(): DocumentFragment {
    return document.createDocumentFragment();
  }

  init(): void {
    // Override in subclass
  }

  destroy(): void {
    // Override in subclass
  }

  render(): void {
    // Override in subclass
  }

  _handleWindowUnload(): void {
    this.destroy();
  }

  // Properties expected by Zotero's custom element system
  initialized = false;
}
