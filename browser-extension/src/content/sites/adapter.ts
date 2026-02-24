export interface SiteAdapter {
  readonly name: string;
  findInputContainer(): HTMLElement | null;
  getText(): string;
  setText(text: string): void;
  getButtonAnchor(): HTMLElement | null;
}
