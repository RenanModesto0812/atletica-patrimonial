/**
 * Botão de login/conta visível no header de qualquer página.
 * Injetado em `.header-actions` (antes do menu mobile).
 */
import { onUserChanged, logoutUser, contaUrl } from "./auth-user";

function ensureStyles(): void {
  if (document.getElementById("auth-chrome-styles")) return;
  const style = document.createElement("style");
  style.id = "auth-chrome-styles";
  style.textContent = `
    .auth-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.35rem;
      min-height: 2.55rem;
      padding: 0.45rem 0.9rem;
      font-family: var(--fonte-impacto, "Bebas Neue", sans-serif);
      font-size: 0.95rem;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      text-decoration: none;
      color: var(--branco-osso, #f2efe9);
      background: var(--vermelho-dragao, #b4131f);
      border: 2px solid var(--vermelho-brasa, #e11d2e);
      clip-path: polygon(0 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%);
      box-shadow: 0 0 18px color-mix(in srgb, var(--vermelho-brasa, #e11d2e) 45%, transparent);
      white-space: nowrap;
      cursor: pointer;
      transition: background 0.2s ease, box-shadow 0.2s ease, transform 0.15s ease;
    }
    .auth-btn:hover {
      background: var(--vermelho-brasa, #e11d2e);
      box-shadow: 0 0 24px color-mix(in srgb, var(--vermelho-brasa, #e11d2e) 60%, transparent);
    }
    .auth-btn--user {
      background: transparent;
      border-color: color-mix(in srgb, var(--branco-osso, #f2efe9) 40%, transparent);
      box-shadow: none;
      max-width: 11rem;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .auth-btn--user:hover {
      border-color: var(--vermelho-brasa, #e11d2e);
      color: var(--vermelho-brasa, #e11d2e);
      background: transparent;
      box-shadow: none;
    }
    .auth-menu {
      display: none;
      position: absolute;
      top: calc(100% + 0.4rem);
      right: 0;
      min-width: 11rem;
      padding: 0.4rem;
      background: var(--chumbo, #121212);
      border: 1px solid var(--borda, rgba(242,239,233,0.12));
      z-index: 120;
    }
    .auth-menu.is-open { display: grid; gap: 0.25rem; }
    .auth-menu a, .auth-menu button {
      display: block;
      width: 100%;
      text-align: left;
      padding: 0.55rem 0.7rem;
      font-family: var(--fonte-impacto, "Bebas Neue", sans-serif);
      letter-spacing: 0.08em;
      text-transform: uppercase;
      font-size: 0.9rem;
      color: var(--branco-osso, #f2efe9);
      background: transparent;
      border: 0;
      cursor: pointer;
      text-decoration: none;
    }
    .auth-menu a:hover, .auth-menu button:hover {
      background: color-mix(in srgb, var(--vermelho-dragao, #b4131f) 25%, transparent);
    }
    .auth-wrap { position: relative; }
    @media (max-width: 480px) {
      .auth-btn span.auth-btn__label-full { display: none; }
      .auth-btn span.auth-btn__label-short { display: inline; }
    }
    @media (min-width: 481px) {
      .auth-btn span.auth-btn__label-short { display: none; }
    }
  `;
  document.head.appendChild(style);
}

function nextForLogin(): string {
  const path = location.pathname.split("/").pop() || "index.html";
  const hash = location.hash || "";
  const search = location.search || "";
  return `./${path}${search}${hash}`;
}

function paintLoggedOut(host: HTMLElement): void {
  host.innerHTML = `
    <a class="auth-btn" href="${contaUrl(nextForLogin())}" data-auth-login>
      <span class="auth-btn__label-full">Entrar / Cadastrar</span>
      <span class="auth-btn__label-short">Entrar</span>
    </a>
  `;
}

function paintLoggedIn(host: HTMLElement, label: string): void {
  const short = label.split("@")[0] || label;
  host.innerHTML = `
    <div class="auth-wrap">
      <button type="button" class="auth-btn auth-btn--user" data-auth-menu-toggle aria-expanded="false" aria-haspopup="true">
        <span class="auth-btn__label-full">${short}</span>
        <span class="auth-btn__label-short">Conta</span>
      </button>
      <div class="auth-menu" data-auth-menu hidden>
        <a href="./conta.html">Minha conta</a>
        <a href="./loja.html#carrinho">Meus pedidos / carrinho</a>
        <button type="button" data-auth-logout>Sair</button>
      </div>
    </div>
  `;

  const toggle = host.querySelector<HTMLButtonElement>("[data-auth-menu-toggle]");
  const menu = host.querySelector<HTMLElement>("[data-auth-menu]");
  toggle?.addEventListener("click", () => {
    const open = menu?.classList.toggle("is-open");
    if (menu) menu.hidden = !open;
    toggle.setAttribute("aria-expanded", String(Boolean(open)));
  });
  host.querySelector("[data-auth-logout]")?.addEventListener("click", () => {
    void logoutUser();
  });
  document.addEventListener(
    "click",
    (e) => {
      if (!host.contains(e.target as Node)) {
        menu?.classList.remove("is-open");
        if (menu) menu.hidden = true;
        toggle?.setAttribute("aria-expanded", "false");
      }
    },
    { capture: true },
  );
}

/**
 * Injeta botão de login bem visível no header.
 * Chamar uma vez por página (via initNav).
 */
export function initAuthChrome(): void {
  ensureStyles();

  const actions = document.querySelector(".header-actions");
  if (!actions) return;

  // Prefere o botão estático do HTML; senão cria slot dinâmico
  let slot = actions.querySelector<HTMLElement>("[data-auth-slot]");
  const staticBtn = actions.querySelector<HTMLElement>("[data-auth-static]");
  if (!slot) {
    slot = document.createElement("div");
    slot.setAttribute("data-auth-slot", "");
    if (staticBtn) {
      staticBtn.replaceWith(slot);
    } else {
      const toggle = actions.querySelector(".nav-toggle");
      if (toggle) actions.insertBefore(slot, toggle);
      else actions.appendChild(slot);
    }
  }

  // Link no menu se ainda não existir
  const navList = document.querySelector(".nav__list");
  if (navList && !navList.querySelector("[data-auth-nav-link]")) {
    const li = document.createElement("li");
    li.innerHTML = `<a class="nav__link" href="./conta.html" data-auth-nav-link>Entrar / Cadastrar</a>`;
    const cta = navList.querySelector(".nav__cta")?.closest("li");
    if (cta) navList.insertBefore(li, cta);
    else navList.appendChild(li);
  }

  // Estado inicial: login (mesmo sem Firebase)
  paintLoggedOut(slot);

  try {
    onUserChanged((user) => {
      if (!slot) return;
      if (user) {
        const label = user.displayName || user.email || "Conta";
        paintLoggedIn(slot, label);
        const navLink = document.querySelector<HTMLAnchorElement>("[data-auth-nav-link]");
        if (navLink) {
          navLink.textContent = "Minha conta";
          navLink.href = "./conta.html";
        }
      } else {
        paintLoggedOut(slot);
        const navLink = document.querySelector<HTMLAnchorElement>("[data-auth-nav-link]");
        if (navLink) {
          navLink.textContent = "Entrar / Cadastrar";
          navLink.href = contaUrl(nextForLogin());
        }
      }
    });
  } catch (err) {
    console.error("[auth-chrome] onAuthStateChanged", err);
    paintLoggedOut(slot);
  }
}
