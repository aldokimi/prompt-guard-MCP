import type { SiteAdapter } from "./adapter.js";

export class GeminiAdapter implements SiteAdapter {
  readonly name = "gemini";

  private getInput(): HTMLElement | null {
    // Gemini uses a rich-textarea web component with a contenteditable div inside
    return document.querySelector("rich-textarea .ql-editor[contenteditable='true']")
      ?? document.querySelector("rich-textarea div[contenteditable='true']")
      ?? document.querySelector(".input-area div[contenteditable='true']")
      ?? document.querySelector("div[contenteditable='true'][aria-label]");
  }

  findInputContainer(): HTMLElement | null {
    const input = this.getInput();
    return input?.closest(".input-area-container")
      ?? input?.closest("form")
      ?? input?.parentElement
      ?? null;
  }

  getText(): string {
    return this.getInput()?.innerText ?? "";
  }

  setText(text: string): void {
    const el = this.getInput();
    if (!el) return;

    el.focus();
    el.textContent = text;
    el.dispatchEvent(new InputEvent("input", {
      bubbles: true,
      inputType: "insertText",
    }));
  }

  getButtonAnchor(): HTMLElement | null {
    const container = this.findInputContainer();
    if (!container) return null;
    return container.querySelector("button[aria-label*='Send']")?.parentElement
      ?? container.querySelector(".send-button-container")
      ?? container;
  }
}
