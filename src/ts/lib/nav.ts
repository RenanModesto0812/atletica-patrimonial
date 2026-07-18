import { initAuthChrome } from "./auth-chrome";

export function initNav(): void {
  // Login visível — nunca derruba o restante do site se o Auth falhar
  try {
    initAuthChrome();
  } catch (err) {
    console.error("[nav] auth chrome", err);
  }

  const toggle = document.querySelector<HTMLButtonElement>("[data-nav-toggle]");
  const nav = document.querySelector<HTMLElement>("[data-nav]");
  if (!toggle || !nav) return;

  const setOpen = (open: boolean): void => {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("nav-open", open);
  };

  toggle.addEventListener("click", () => {
    const open = !nav.classList.contains("is-open");
    setOpen(open);
  });

  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setOpen(false));
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setOpen(false);
  });

  const path = window.location.pathname.replace(/\/$/, "") || "/";
  nav.querySelectorAll<HTMLAnchorElement>("a[href]").forEach((link) => {
    const href = link.getAttribute("href") ?? "";
    const normalized = href.replace(/^\.\//, "/").replace(/\/$/, "") || "/";
    const current =
      path.endsWith(normalized.replace(/^\//, "")) ||
      (normalized === "/index.html" && (path === "" || path === "/" || path.endsWith("index.html"))) ||
      (normalized === "/" && (path === "" || path.endsWith("index.html")));
    if (current || path.endsWith(href.replace("./", ""))) {
      link.setAttribute("aria-current", "page");
    }
  });
}
