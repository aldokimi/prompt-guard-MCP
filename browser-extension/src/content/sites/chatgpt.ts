import type { SiteAdapter } from "./adapter.js";

export class ChatGPTAdapter implements SiteAdapter {
  readonly name = "chatgpt";

  findInputContainer(): HTMLElement | null {
    return document.querySelector("#prompt-textarea")?.closest("form") as HTMLElement | null;
  }

  getText(): string {
    const el = document.querySelector("#prompt-textarea") as HTMLElement | null;
    if (!el) return "";

    if (el instanceof HTMLTextAreaElement) {
      return el.value;
    }

    return el.innerText ?? "";
  }

  setText(text: string): void {
    const el = document.querySelector("#prompt-textarea") as HTMLElement | null;
    if (!el) return;

    if (el instanceof HTMLTextAreaElement) {
      const nativeSetter = Object.getOwnPropertyDescriptor(
        HTMLTextAreaElement.prototype, "value"
      )?.set;
      nativeSetter?.call(el, text);
      el.dispatchEvent(new Event("input", { bubbles: true }));
    } else {
      el.focus();
      el.textContent = text;
      el.dispatchEvent(new InputEvent("input", {
        bubbles: true,
        inputType: "insertText",
      }));
    }
  }

  getButtonAnchor(): HTMLElement | null {
    const form = this.findInputContainer();
    if (!form) return null;
    // Anchor near the send button area, or fall back to the form itself
    return (form.querySelector("[data-testid='send-button']")?.parentElement
      ?? form.querySelector("button[aria-label]")?.parentElement
      ?? form) as HTMLElement;
  }
}
