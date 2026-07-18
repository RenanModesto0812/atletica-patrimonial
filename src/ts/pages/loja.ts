import QRCode from "qrcode";
import { initNav } from "../lib/nav";
import { fetchJson } from "../lib/fetch-data";
import { loadProdutos } from "../lib/data-loaders";
import { formatBRL } from "../lib/format";
import { bindCheckoutGate, refreshCheckoutGate } from "../lib/checkout-gate";
import { getCurrentUser } from "../lib/auth-user";
import {
  addToCart,
  cartCount,
  cartTotal,
  clearCart,
  loadCart,
  updateQty,
  type CartLine,
} from "../lib/cart";
import type { Product, SiteConfig } from "../types";

initNav();

const storeRoot = document.querySelector("[data-store]");
const cartLinesRoot = document.querySelector("[data-cart-lines]");
const cartTotalEl = document.querySelector("[data-cart-total]");
const cartCountEl = document.querySelector<HTMLElement>("[data-cart-count]");
const checkoutForm = document.querySelector<HTMLFormElement>("[data-checkout]");
const checkoutResult = document.querySelector<HTMLElement>("[data-checkout-result]");
const catFilters = document.querySelector("[data-cat-filters]");

let products: Product[] = [];
let category = "todos";
let config: SiteConfig | null = null;
let userLoggedIn = false;

function refreshCount(): void {
  const n = cartCount(loadCart());
  if (!cartCountEl) return;
  if (n > 0) {
    cartCountEl.hidden = false;
    cartCountEl.textContent = String(n);
  } else {
    cartCountEl.hidden = true;
  }
}

function paintCart(): void {
  const lines = loadCart();
  refreshCount();
  if (cartTotalEl) cartTotalEl.textContent = formatBRL(cartTotal(lines));
  // Checkout só aparece se houver itens E comprador logado
  if (checkoutForm) checkoutForm.hidden = lines.length === 0 || !userLoggedIn;
  refreshCheckoutGate();
  if (!cartLinesRoot) return;

  if (lines.length === 0) {
    cartLinesRoot.innerHTML = `<p class="muted">Carrinho vazio. Escolha um produto acima.</p>`;
    return;
  }

  cartLinesRoot.innerHTML = lines
    .map(
      (l) => `
    <div style="display:grid;grid-template-columns:4rem 1fr auto;gap:.75rem;align-items:center;padding:.75rem 0;border-bottom:1px solid var(--borda)">
      <img src="${l.imagem}" alt="" width="64" height="64" style="width:4rem;height:4rem;object-fit:cover;background:#000" />
      <div>
        <strong style="font-family:var(--fonte-impacto);letter-spacing:.06em;text-transform:uppercase">${l.nome}</strong>
        <p class="muted" style="font-size:.9rem">${l.cor} · ${l.tamanho} · ${formatBRL(l.preco)}</p>
        <label class="sr-only" for="qty-${l.productId}-${l.tamanho}-${l.cor}">Quantidade</label>
        <input id="qty-${l.productId}-${l.tamanho}-${l.cor}" type="number" min="0" value="${l.qty}" data-qty data-id="${l.productId}" data-tam="${l.tamanho}" data-cor="${l.cor}" style="width:4rem;margin-top:.35rem;padding:.25rem;background:var(--preto-abismo);border:1px solid var(--borda);color:var(--branco-osso)" />
      </div>
      <strong style="font-family:var(--fonte-impacto)">${formatBRL(l.preco * l.qty)}</strong>
    </div>`,
    )
    .join("");

  cartLinesRoot.querySelectorAll<HTMLInputElement>("[data-qty]").forEach((input) => {
    input.addEventListener("change", () => {
      updateQty(
        input.dataset.id ?? "",
        input.dataset.tam ?? "",
        input.dataset.cor ?? "",
        Number(input.value),
      );
      paintCart();
    });
  });
}

function paintStore(): void {
  if (!storeRoot) return;
  const list =
    category === "todos" ? products : products.filter((p) => p.categoria === category);

  storeRoot.innerHTML = list
    .map((p) => {
      const sizeOpts = p.tamanhos
        .map((t) => `<option value="${t}">${t}</option>`)
        .join("");
      const colorOpts = p.cores
        .map((c) => `<option value="${c}">${c}</option>`)
        .join("");
      return `
      <article class="card">
        <a class="card__media" href="./produto.html?id=${encodeURIComponent(p.slug)}">
          <img src="${p.imagem}" alt="${p.nome}" loading="lazy" />
          <span class="card__badge">${p.categoria}</span>
        </a>
        <div class="card__body">
          <h3 class="card__title">${p.nome}</h3>
          <p class="card__text">${p.descricao}</p>
          <label class="sr-only" for="cor-${p.id}">Cor</label>
          <select id="cor-${p.id}" data-cor-select style="margin-top:.35rem;width:100%;min-height:2.4rem;padding:.4rem;background:var(--preto-abismo);border:1px solid var(--borda);color:var(--branco-osso)">${colorOpts}</select>
          <label class="sr-only" for="tam-${p.id}">Tamanho</label>
          <select id="tam-${p.id}" data-tam-select style="margin-top:.35rem;width:100%;min-height:2.4rem;padding:.4rem;background:var(--preto-abismo);border:1px solid var(--borda);color:var(--branco-osso)">${sizeOpts}</select>
          <div class="card__foot">
            <span class="card__price">${formatBRL(p.preco)}</span>
            <button type="button" class="btn btn--sm btn--primary" data-add="${p.id}">Adicionar</button>
          </div>
        </div>
      </article>`;
    })
    .join("");

  storeRoot.querySelectorAll<HTMLButtonElement>("[data-add]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.add;
      const product = products.find((p) => p.id === id);
      if (!product) return;
      const card = btn.closest(".card");
      const cor =
        card?.querySelector<HTMLSelectElement>("[data-cor-select]")?.value ??
        product.cores[0] ??
        "";
      const tamanho =
        card?.querySelector<HTMLSelectElement>("[data-tam-select]")?.value ??
        product.tamanhos[0] ??
        "";
      addToCart({
        productId: product.id,
        nome: product.nome,
        preco: product.preco,
        tamanho,
        cor,
        imagem: product.imagem,
      });
      paintCart();
      document.getElementById("carrinho")?.scrollIntoView({ behavior: "smooth" });
    });
  });
}

function paintFilters(): void {
  if (!catFilters) return;
  const cats = ["todos", ...new Set(products.map((p) => p.categoria))];
  catFilters.innerHTML = cats
    .map(
      (c) =>
        `<button type="button" class="btn btn--sm ${c === category ? "btn--primary" : "btn--ghost"}" data-cat="${c}">${c === "todos" ? "Todos" : c}</button>`,
    )
    .join("");
  catFilters.querySelectorAll<HTMLButtonElement>("[data-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      category = btn.dataset.cat ?? "todos";
      paintFilters();
      paintStore();
    });
  });
}

function buildWhatsAppMessage(nome: string, tel: string, lines: CartLine[]): string {
  const items = lines
    .map(
      (l) =>
        `• ${l.nome} (${l.cor}, ${l.tamanho}) x${l.qty} — ${formatBRL(l.preco * l.qty)}`,
    )
    .join("\n");
  return (
    `Olá! Pedido Atlética Patrimonial\n` +
    `Nome: ${nome}\n` +
    `WhatsApp: ${tel}\n\n` +
    `Itens:\n${items}\n\n` +
    `Total: ${formatBRL(cartTotal(lines))}\n` +
    `Pagamento: Pix (chave no site) — aguardo confirmação da diretoria.`
  );
}

async function onCheckout(e: Event): Promise<void> {
  e.preventDefault();
  if (!checkoutForm || !checkoutResult || !config) return;
  if (!getCurrentUser()) {
    alert("Faça login ou cadastre-se para finalizar a compra.");
    location.href = "./conta.html?next=" + encodeURIComponent("./loja.html#carrinho");
    return;
  }
  const fd = new FormData(checkoutForm);
  const nome = String(fd.get("nome") ?? "").trim();
  const tel = String(fd.get("tel") ?? "").trim();
  const lines = loadCart();
  if (!nome || !tel || lines.length === 0) return;

  const msg = buildWhatsAppMessage(nome, tel, lines);
  const wa = `https://wa.me/${config.whatsapp}?text=${encodeURIComponent(msg)}`;

  let qrDataUrl = "";
  try {
    qrDataUrl = await QRCode.toDataURL(config.pixKey, {
      width: 220,
      margin: 2,
      color: { dark: "#0a0a0a", light: "#f2efe9" },
    });
  } catch {
    qrDataUrl = "";
  }

  checkoutResult.hidden = false;
  checkoutResult.innerHTML = `
    <p class="section__eyebrow">Pedido montado</p>
    <h3 class="section__title" style="font-size:1.35rem;margin:.5rem 0 1rem">Finalize fora do site</h3>
    <p style="color:var(--texto-suave);margin-bottom:1rem">Nenhuma confirmação automática. Envie no WhatsApp e pague no Pix — a diretoria confere manualmente.</p>
    <p style="margin-bottom:.75rem"><strong>Chave Pix (${config.pixTipo}):</strong></p>
    <div style="display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;margin-bottom:1rem">
      <code id="pix-key" style="padding:.6rem .8rem;background:var(--chumbo);border:1px solid var(--borda);word-break:break-all">${config.pixKey}</code>
      <button type="button" class="btn btn--sm btn--ghost" data-copy-pix>Copiar chave</button>
    </div>
    ${qrDataUrl ? `<img src="${qrDataUrl}" alt="QR Code da chave Pix" width="220" height="220" style="margin-bottom:1rem;border:1px solid var(--borda)" />` : ""}
    <p><a class="btn btn--primary" href="${wa}" target="_blank" rel="noopener noreferrer">Abrir WhatsApp com o pedido</a></p>
    <p class="muted" style="margin-top:1rem;font-size:.9rem">Carrinho mantido neste aparelho até você limpar.</p>
    <button type="button" class="btn btn--sm btn--ghost" data-clear-cart style="margin-top:.75rem">Esvaziar carrinho</button>
  `;

  const pixKey = config.pixKey;
  checkoutResult.querySelector("[data-copy-pix]")?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(pixKey);
      const b = checkoutResult.querySelector("[data-copy-pix]");
      if (b) b.textContent = "Copiado!";
    } catch {
      /* ignore */
    }
  });

  checkoutResult.querySelector("[data-clear-cart]")?.addEventListener("click", () => {
    clearCart();
    paintCart();
    checkoutResult.hidden = true;
  });
}

async function boot(): Promise<void> {
  try {
    config = await fetchJson<SiteConfig>("/data/site-config.json");
  } catch (err) {
    console.error(err);
  }

  try {
    products = await loadProdutos();
    paintFilters();
    paintStore();
  } catch (err) {
    console.error(err);
    if (storeRoot) {
      storeRoot.innerHTML = `<p class="state-msg">Não foi possível carregar o catálogo.</p>`;
    }
  }

  paintCart();
  checkoutForm?.addEventListener("submit", (ev) => {
    void onCheckout(ev);
  });

  try {
    bindCheckoutGate({
      onAuthChange: (user) => {
        userLoggedIn = user != null;
        paintCart();
      },
    });
  } catch (err) {
    console.error(err);
  }
}

void boot();
