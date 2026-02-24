import type { SiteAdapter } from "./adapter.js";

export class ClaudeAdapter implements SiteAdapter {
  readonly name = "claude";

  private getInput(): HTMLElement | null {
    // Claude uses a contenteditable div inside the composer
    return document.querySelector("div[contenteditable='true'].ProseMirror")
      ?? document.querySelector("fieldset div[contenteditable='true']")
      ?? document.querySelector("div[contenteditable='true'][aria-label]");
  }

  findInputContainer(): HTMLElement | null {
    const input = this.getInput();
    return input?.closest("fieldset")
      ?? input?.closest("form")
      ?? input?.parentElement
      ?? null;
  }

  getText(): string {
    const el = this.getInput();
    if (!el) return "";
    return el.innerText ?? "";
  }

  setText(text: string): void {
    const el = this.getInput();
    if (!el) return;

    el.focus();

    // ProseMirror-based editors: clear and insert via execCommand for proper state sync
    const sel = window.getSelection();
    if (sel) {
      sel.selectAllChildren(el);
      sel.deleteFromDocument();
    }

    document.execCommand("insertText", false, text);

    el.dispatchEvent(new InputEvent("input", {
      bubbles: true,
      inputType: "insertText",
    }));
  }

  getButtonAnchor(): HTMLElement | null {
    const container = this.findInputContainer();
    if (!container) return null;
    return container.querySelector("button[aria-label*='Send']")?.parentElement
      ?? container.querySelector("button:last-of-type")?.parentElement
      ?? container;
  }
}
