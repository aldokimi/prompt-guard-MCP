const BUTTON_ID = "pg-sanitize-btn";

const BUTTON_STYLES = `
  #${BUTTON_ID} {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border: none;
    border-radius: 6px;
    background: #238636;
    color: #fff;
    cursor: pointer;
    padding: 0;
    margin: 0 4px;
    transition: background 0.15s, transform 0.1s;
    position: relative;
    z-index: 10000;
    flex-shrink: 0;
  }
  #${BUTTON_ID}:hover { background: #2ea043; transform: scale(1.05); }
  #${BUTTON_ID}:active { transform: scale(0.95); }
  #${BUTTON_ID}.pg-loading { opacity: 0.6; pointer-events: none; }
  #${BUTTON_ID} svg { width: 18px; height: 18px; fill: currentColor; }
  #${BUTTON_ID} .pg-badge {
    position: absolute;
    top: -4px;
    right: -4px;
    background: #f85149;
    color: #fff;
    font-size: 10px;
    font-weight: 700;
    min-width: 16px;
    height: 16px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0 3px;
    line-height: 1;
    font-family: -apple-system, sans-serif;
  }
  #pg-toast {
    position: fixed;
    bottom: 24px;
    right: 24px;
    background: #238636;
    color: #fff;
    padding: 10px 18px;
    border-radius: 8px;
    font-size: 13px;
    font-family: -apple-system, sans-serif;
    z-index: 100000;
    opacity: 0;
    transform: translateY(8px);
    transition: all 0.2s;
    pointer-events: none;
    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
  }
  #pg-toast.pg-show { opacity: 1; transform: translateY(0); }
  #pg-toast.pg-error { background: #da3633; }
`;

const SHIELD_SVG = `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
  <path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3zm-1.06 13.54L7.4 12l1.41-1.41 2.12 2.12 4.24-4.24 1.41 1.41-5.64 5.66z"/>
</svg>`;

function injectStyles() {
  if (document.getElementById("pg-styles")) return;
  const style = document.createElement("style");
  style.id = "pg-styles";
  style.textContent = BUTTON_STYLES;
  document.head.appendChild(style);
}

export function createSanitizeButton(onClick: () => void): HTMLButtonElement {
  injectStyles();

  const existing = document.getElementById(BUTTON_ID) as HTMLButtonElement | null;
  if (existing) return existing;

  const btn = document.createElement("button");
  btn.id = BUTTON_ID;
  btn.type = "button";
  btn.title = "Sanitize with PromptGuard";
  btn.innerHTML = SHIELD_SVG;
  btn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    onClick();
  });

  return btn;
}

export function setButtonLoading(loading: boolean) {
  const btn = document.getElementById(BUTTON_ID);
  if (!btn) return;
  btn.classList.toggle("pg-loading", loading);
}

export function showBadge(count: number) {
  const btn = document.getElementById(BUTTON_ID);
  if (!btn) return;

  let badge = btn.querySelector(".pg-badge");
  if (count <= 0) {
    badge?.remove();
    return;
  }

  if (!badge) {
    badge = document.createElement("span");
    badge.className = "pg-badge";
    btn.appendChild(badge);
  }
  badge.textContent = String(count);
}

export function showToast(message: string, isError = false) {
  let toast = document.getElementById("pg-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "pg-toast";
    document.body.appendChild(toast);
  }

  toast.textContent = message;
  toast.classList.toggle("pg-error", isError);
  toast.classList.add("pg-show");

  setTimeout(() => toast!.classList.remove("pg-show"), 3000);
}
