/**
 * Garante que só comprador logado finalize o pedido.
 * Mostra CTA de login/cadastro no carrinho quando anônimo e há itens.
 */
import type { User } from "firebase/auth";
import {
  contaUrl,
  getUserProfile,
  onUserChanged,
  type UserProfile,
} from "./auth-user";
import { loadCart } from "./cart";

export type CheckoutGateOptions = {
  formSelector?: string;
  nomeField?: string;
  telField?: string;
  onAuthChange?: (user: User | null, profile: UserProfile | null) => void;
};

let lastUser: User | null = null;
let applyGate: (() => void) | null = null;

function ensureGateEl(form: HTMLElement): HTMLElement {
  let gate = document.querySelector<HTMLElement>("[data-checkout-gate]");
  if (gate) return gate;
  gate = document.createElement("div");
  gate.setAttribute("data-checkout-gate", "");
  gate.hidden = true;
  form.parentElement?.insertBefore(gate, form);
  return gate;
}

function paintGate(gate: HTMLElement, next: string): void {
  gate.hidden = false;
  gate.innerHTML = `
    <div style="margin-top:1.25rem;padding:1.25rem;border:2px solid var(--vermelho-brasa, #e11d2e);background:var(--preto-abismo, #0a0a0a)">
      <p class="section__eyebrow" style="color:var(--vermelho-brasa)">Cadastro obrigatório</p>
      <h3 style="font-family:var(--fonte-impacto);letter-spacing:.06em;text-transform:uppercase;font-size:1.35rem;margin:.35rem 0 .75rem">
        Entre ou cadastre-se para comprar
      </h3>
      <p style="color:var(--texto-suave);margin-bottom:1rem">
        Para finalizar o pedido (WhatsApp + Pix) você precisa de uma conta simples com nome, e-mail e WhatsApp.
      </p>
      <div style="display:flex;flex-wrap:wrap;gap:.6rem">
        <a class="btn btn--primary" href="${contaUrl(next, "login")}">Entrar / Cadastrar</a>
        <a class="btn btn--ghost" href="${contaUrl(next, "cadastro")}">Criar conta grátis</a>
      </div>
    </div>
  `;
}

function resolveNext(): string {
  const path = location.pathname.split("/").pop() || "index.html";
  if (path === "index.html" || path === "") return "./index.html#carrinho";
  return "./loja.html#carrinho";
}

/** Chame após alterar o carrinho para atualizar o aviso de cadastro. */
export function refreshCheckoutGate(): void {
  applyGate?.();
}

/**
 * Liga o gate de compra: esconde o form se não logado; preenche nome/tel se logado.
 */
export function bindCheckoutGate(opts: CheckoutGateOptions = {}): () => void {
  const form = document.querySelector<HTMLFormElement>(
    opts.formSelector ?? "[data-checkout]",
  );
  if (!form) return () => undefined;

  const gate = ensureGateEl(form);
  const nomeName = opts.nomeField ?? "nome";
  const telName = opts.telField ?? "tel";
  const next = resolveNext();

  const apply = async (user: User | null): Promise<void> => {
    lastUser = user;
    const hasItems = loadCart().length > 0;

    if (!user) {
      form.hidden = true;
      if (hasItems) paintGate(gate, next);
      else {
        gate.hidden = true;
        gate.innerHTML = "";
      }
      opts.onAuthChange?.(null, null);
      return;
    }

    gate.hidden = true;
    gate.innerHTML = "";

    const profile = await getUserProfile(user.uid).catch(() => null);
    const nomeInput = form.elements.namedItem(nomeName);
    const telInput = form.elements.namedItem(telName);
    if (nomeInput instanceof HTMLInputElement && !nomeInput.value) {
      nomeInput.value = profile?.nome || user.displayName || "";
    }
    if (telInput instanceof HTMLInputElement && !telInput.value) {
      telInput.value = profile?.telefone || "";
    }
    opts.onAuthChange?.(user, profile);
  };

  applyGate = () => {
    void apply(lastUser);
  };

  return onUserChanged((user) => {
    void apply(user);
  });
}
