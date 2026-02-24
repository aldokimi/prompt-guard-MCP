import type { SiteAdapter } from "./adapter.js";

/**
 * Fallback adapter for any site with a standard textarea.
 * Works on lesser-known AI tools and custom chat interfaces.
 */
export class GenericAdapter implements SiteAdapter {
  readonly name = "generic";

  private getTextarea(): HTMLTextAreaElement | null {
    // Find the largest visible textarea on the page (likely the main input)
    const textareas = Array.from(document.querySelectorAll("textarea"));
    const visible = textareas.filter((t) => {
      const rect = t.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    });

    if (visible.length === 0) return null;

    visible.sort((a, b) => {
      const aRect = a.getBoundingClientRect();
      const bRect = b.getBoundingClientRect();
      return (bRect.width * bRect.height) - (aRect.width * aRect.height);
    });

    return visible[0];
  }

  findInputContainer(): HTMLElement | null {
    return this.getTextarea()?.parentElement ?? null;
  }

  getText(): string {
    return this.getTextarea()?.value ?? "";
  }

  setText(text: string): void {
    const el = this.getTextarea();
    if (!el) return;

    const nativeSetter = Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype, "value"
    )?.set;
    nativeSetter?.call(el, text);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }

  getButtonAnchor(): HTMLElement | null {
    const textarea = this.getTextarea();
    if (!textarea) return null;
    return textarea.parentElement;
  }
}
