import { initNav } from "../lib/nav";
import {
  friendlyAuthError,
  getUserProfile,
  loginEmail,
  logoutUser,
  onUserChanged,
  registerCustomer,
} from "../lib/auth-user";

initNav();

const loggedView = document.querySelector<HTMLElement>("[data-conta-logged]");
const formsView = document.querySelector<HTMLElement>("[data-conta-forms]");
const profileEl = document.querySelector("[data-conta-profile]");
const loginForm = document.querySelector<HTMLFormElement>("[data-login-form]");
const registerForm = document.querySelector<HTMLFormElement>("[data-register-form]");
const loginMsg = document.querySelector<HTMLElement>("[data-login-msg]");
const registerMsg = document.querySelector<HTMLElement>("[data-register-msg]");

function showMsg(el: HTMLElement | null, text: string, kind: "ok" | "error" | "" = ""): void {
  if (!el) return;
  el.hidden = !text;
  el.textContent = text;
  el.classList.toggle("is-error", kind === "error");
  el.classList.toggle("is-ok", kind === "ok");
}

function nextUrl(): string {
  const raw = new URLSearchParams(location.search).get("next");
  if (!raw) return "./loja.html#carrinho";
  // só caminhos relativos do site
  if (raw.startsWith("http://") || raw.startsWith("https://") || raw.startsWith("//")) {
    return "./loja.html#carrinho";
  }
  return raw;
}

function goAfterAuth(): void {
  location.href = nextUrl();
}

function setTab(name: "login" | "cadastro"): void {
  document.querySelectorAll<HTMLButtonElement>("[data-tab]").forEach((btn) => {
    const active = btn.dataset.tab === name;
    btn.classList.toggle("btn--primary", active);
    btn.classList.toggle("btn--ghost", !active);
  });
  document.querySelectorAll<HTMLElement>("[data-panel]").forEach((panel) => {
    panel.hidden = panel.dataset.panel !== name;
  });
}

const initialTab = new URLSearchParams(location.search).get("tab");
if (initialTab === "cadastro") setTab("cadastro");
else setTab("login");

document.querySelectorAll<HTMLButtonElement>("[data-tab]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const name = btn.dataset.tab === "cadastro" ? "cadastro" : "login";
    setTab(name);
  });
});

loginForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  const fd = new FormData(loginForm);
  const email = String(fd.get("email") ?? "").trim();
  const password = String(fd.get("password") ?? "");
  showMsg(loginMsg, "Entrando…");
  void loginEmail(email, password)
    .then(() => {
      showMsg(loginMsg, "Login ok! Redirecionando…", "ok");
      goAfterAuth();
    })
    .catch((err: { code?: string }) => {
      showMsg(loginMsg, friendlyAuthError(err.code ?? ""), "error");
    });
});

registerForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  const fd = new FormData(registerForm);
  const nome = String(fd.get("nome") ?? "").trim();
  const email = String(fd.get("email") ?? "").trim();
  const telefone = String(fd.get("telefone") ?? "").trim();
  const password = String(fd.get("password") ?? "");
  if (!nome || !email || !telefone || password.length < 6) {
    showMsg(registerMsg, "Preencha todos os campos (senha com 6+ caracteres).", "error");
    return;
  }
  showMsg(registerMsg, "Criando conta…");
  void registerCustomer({ nome, email, telefone, password })
    .then(() => {
      showMsg(registerMsg, "Conta criada! Redirecionando…", "ok");
      goAfterAuth();
    })
    .catch((err: { code?: string }) => {
      showMsg(registerMsg, friendlyAuthError(err.code ?? ""), "error");
    });
});

document.querySelector("[data-conta-logout]")?.addEventListener("click", () => {
  void logoutUser();
});

onUserChanged((user) => {
  if (user) {
    if (loggedView) loggedView.hidden = false;
    if (formsView) formsView.hidden = true;
    void getUserProfile(user.uid).then((p) => {
      if (!profileEl) return;
      profileEl.innerHTML = `
        <p><strong style="color:var(--branco-osso)">Nome:</strong> ${p?.nome || user.displayName || "—"}</p>
        <p><strong style="color:var(--branco-osso)">E-mail:</strong> ${p?.email || user.email || "—"}</p>
        <p><strong style="color:var(--branco-osso)">WhatsApp:</strong> ${p?.telefone || "—"}</p>
      `;
    });
  } else {
    if (loggedView) loggedView.hidden = true;
    if (formsView) formsView.hidden = false;
  }
});
