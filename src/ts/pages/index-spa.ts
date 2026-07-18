/**
 * Home single-page (index.html): mesma lógica do antigo public/js/app.js,
 * com produtos, eventos e ranking vindos do Firestore.
 */
import { initNav } from "../lib/nav";
import { initEmbers } from "../lib/embers";
import { fetchJson } from "../lib/fetch-data";
import { loadAssociados, loadEventos, loadProdutos } from "../lib/data-loaders";
import { formatBRL, formatDateBR } from "../lib/format";
import { bindCheckoutGate, refreshCheckoutGate } from "../lib/checkout-gate";
import { getCurrentUser } from "../lib/auth-user";
import {
  addToCart,
  cartCount,
  cartTotal,
  clearCart,
  loadCart,
  saveCart,
  type CartLine,
} from "../lib/cart";
import type {
  EventItem,
  Product,
  RankEntry,
  SiteConfig,
  Testimonial,
} from "../types";

type StaffRow = {
  id: string;
  nome: string;
  cargo?: string;
  gestao?: string;
  bio?: string;
  foto: string;
  instagram: string;
  instagramHandle?: string;
  ordem: number;
};

function refreshCartBadge(): void {
  const el = document.querySelector<HTMLElement>("[data-cart-count]");
  if (!el) return;
  const n = cartCount(loadCart());
  el.hidden = n === 0;
  el.textContent = String(n);
}

let userLoggedIn = false;

function paintCart(): void {
  const root = document.querySelector("[data-cart-lines]");
  const totalEl = document.querySelector("[data-cart-total]");
  const form = document.querySelector<HTMLFormElement>("[data-checkout]");
  const lines = loadCart();
  refreshCartBadge();
  if (totalEl) totalEl.textContent = formatBRL(cartTotal(lines));
  if (form) form.hidden = lines.length === 0 || !userLoggedIn;
  refreshCheckoutGate();
  if (!root) return;
  if (!lines.length) {
    root.innerHTML = `<p class="muted">Carrinho vazio. Escolha um produto acima.</p>`;
    return;
  }
  root.innerHTML = lines
    .map(
      (l, i) => `
    <div class="cart-line">
      <img src="${l.imagem}" alt="" width="64" height="64" />
      <div>
        <strong>${l.nome}</strong>
        <p class="muted">${l.cor} · ${l.tamanho} · ${formatBRL(l.preco)}</p>
        <input type="number" min="0" value="${l.qty}" data-cart-i="${i}" aria-label="Quantidade de ${l.nome}" />
      </div>
      <strong>${formatBRL(l.preco * l.qty)}</strong>
    </div>`,
    )
    .join("");
  root.querySelectorAll<HTMLInputElement>("[data-cart-i]").forEach((input) => {
    input.addEventListener("change", () => {
      const idx = Number(input.getAttribute("data-cart-i"));
      const lines2 = loadCart();
      const qty = Number(input.value);
      if (qty <= 0) lines2.splice(idx, 1);
      else lines2[idx].qty = qty;
      saveCart(lines2);
      paintCart();
    });
  });
}

function renderAbout(config: SiteConfig): void {
  const lead = document.querySelector("[data-about-lead]");
  const hist = document.querySelector("[data-historia]");
  const missao = document.querySelector("[data-missao]");
  const visao = document.querySelector("[data-visao]");
  const values = document.querySelector("[data-about-values]");
  if (lead) lead.textContent = config.sobreResumo;
  if (hist) hist.textContent = config.historia;
  if (missao) missao.textContent = config.missao;
  if (visao) visao.textContent = config.visao;
  if (values) {
    values.innerHTML = config.valores
      .map((v) => `<div class="value"><strong>${v.titulo}</strong><span>${v.texto}</span></div>`)
      .join("");
  }
  const tagline = document.querySelector("[data-tagline]");
  const slogan = document.querySelector("[data-slogan]");
  if (tagline) tagline.textContent = config.tagline;
  if (slogan) slogan.textContent = config.slogan;
}

function renderEvents(events: EventItem[]): void {
  const root = document.querySelector("[data-events]");
  if (!root) return;
  if (!events.length) {
    root.innerHTML = `<p class="state-msg">Nenhum evento no momento. Volte em breve.</p>`;
    return;
  }
  let filter = "todos";

  const paint = (): void => {
    const list = events.filter((e) => filter === "todos" || e.status === filter);
    if (!list.length) {
      root.innerHTML = `<p class="state-msg">Nenhum evento neste filtro.</p>`;
      return;
    }
    root.innerHTML = list
      .map(
        (e) => `
      <article class="card">
        <div class="card__media">
          <img src="${e.imagem}" alt="" loading="lazy" />
          <span class="card__badge">${e.tipo}</span>
        </div>
        <div class="card__body">
          <span class="card__meta">${formatDateBR(e.data)} · ${e.hora}</span>
          <h3 class="card__title">${e.titulo}</h3>
          <p class="card__text">${e.local}</p>
          <p class="card__text">${e.descricao}</p>
          <div class="card__foot">
            <span class="muted">${e.status === "proximo" ? "Próximo" : "Realizado"}</span>
            <a class="btn btn--sm btn--primary" href="./evento.html?id=${encodeURIComponent(e.slug)}">Detalhes</a>
          </div>
        </div>
      </article>`,
      )
      .join("");
  };

  document.querySelectorAll<HTMLButtonElement>("[data-event-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      filter = btn.getAttribute("data-event-filter") || "todos";
      document.querySelectorAll<HTMLButtonElement>("[data-event-filter]").forEach((b) => {
        b.classList.toggle("btn--primary", b === btn);
        b.classList.toggle("btn--ghost", b !== btn);
      });
      paint();
    });
  });
  paint();
}

function renderStore(products: Product[]): void {
  const root = document.querySelector("[data-store]");
  if (!root) return;
  if (!products.length) {
    root.innerHTML = `<p class="state-msg">Catálogo temporariamente indisponível. Tente de novo em instantes.</p>`;
    return;
  }
  let category = "todos";
  const filters = document.querySelector("[data-cat-filters]");
  const cats = ["todos", ...new Set(products.map((p) => p.categoria))];

  const paintFilters = (): void => {
    if (!filters) return;
    filters.innerHTML = cats
      .map(
        (c) =>
          `<button type="button" class="btn btn--sm ${c === category ? "btn--primary" : "btn--ghost"}" data-cat="${c}">${c === "todos" ? "Todos" : c}</button>`,
      )
      .join("");
    filters.querySelectorAll<HTMLButtonElement>("[data-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        category = btn.getAttribute("data-cat") || "todos";
        paintFilters();
        paint();
      });
    });
  };

  const paint = (): void => {
    const list =
      category === "todos" ? products : products.filter((p) => p.categoria === category);
    root.innerHTML = list
      .map(
        (p) => `
      <article class="card" data-product-id="${p.id}">
        <div class="card__media">
          <img src="${p.imagem}" alt="${p.nome}" loading="lazy" />
          <span class="card__badge">${p.categoria}</span>
        </div>
        <div class="card__body">
          <h3 class="card__title">${p.nome}</h3>
          <p class="card__text">${p.descricao}</p>
          <label class="field-label" for="cor-${p.id}">Cor</label>
          <select id="cor-${p.id}" class="field-control" data-cor>
            ${p.cores.map((c) => `<option value="${c}">${c}</option>`).join("")}
          </select>
          <label class="field-label" for="tam-${p.id}">Tamanho</label>
          <select id="tam-${p.id}" class="field-control" data-tam>
            ${p.tamanhos.map((t) => `<option value="${t}">${t}</option>`).join("")}
          </select>
          <div class="card__foot">
            <span class="card__price">${formatBRL(p.preco)}</span>
            <button type="button" class="btn btn--sm btn--primary" data-add="${p.id}"${p.estoque ? "" : " disabled"}>
              ${p.estoque ? "Adicionar" : "Sem estoque"}
            </button>
          </div>
        </div>
      </article>`,
      )
      .join("");

    root.querySelectorAll<HTMLButtonElement>("[data-add]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-add");
        const product = products.find((x) => x.id === id);
        if (!product) return;
        const card = btn.closest(".card");
        const cor =
          card?.querySelector<HTMLSelectElement>("[data-cor]")?.value || product.cores[0] || "";
        const tam =
          card?.querySelector<HTMLSelectElement>("[data-tam]")?.value ||
          product.tamanhos[0] ||
          "";
        addToCart({
          productId: product.id,
          nome: product.nome,
          preco: product.preco,
          cor,
          tamanho: tam,
          imagem: product.imagem,
        });
        paintCart();
        document.querySelector("#carrinho")?.scrollIntoView({ behavior: "smooth" });
      });
    });
  };

  paintFilters();
  paint();
}

function renderRanking(ranking: RankEntry[], meta: { temporada: string; atualizadoEm: string; regrasResumo: string }): void {
  const root = document.querySelector("[data-rank-full]");
  const temp = document.querySelector("[data-temp]");
  const regras = document.querySelector("[data-regras]");
  if (temp) temp.textContent = `Temporada ${meta.temporada} · atualizado ${meta.atualizadoEm}`;
  if (regras) regras.textContent = meta.regrasResumo;
  if (!root) return;
  if (!ranking.length) {
    root.innerHTML = `<p class="muted">Ranking ainda sem associados cadastrados.</p>`;
    return;
  }
  root.innerHTML = ranking
    .map(
      (r) => `
    <details class="rank-details">
      <summary>
        <span class="rank-row__pos">${String(r.posicao).padStart(2, "0")}</span>
        <span class="rank-row__name">${r.nome}</span>
        <span class="rank-row__pts">${r.pontos} pts</span>
      </summary>
      <ul class="extrato">
        ${r.extrato.map((x) => `<li><span>${x.motivo}</span><strong>${x.pontos}</strong></li>`).join("")}
      </ul>
    </details>`,
    )
    .join("");
}

function renderTestimonials(list: Testimonial[]): void {
  const root = document.querySelector("[data-deps]");
  if (!root) return;
  root.innerHTML = list
    .map(
      (t) => `
    <article class="quote-card">
      <span class="quote-card__mark" aria-hidden="true">“</span>
      <p class="quote-card__text">${t.texto}</p>
      <div>
        <p class="quote-card__who">${t.nome}</p>
        <p class="quote-card__role">${t.curso}</p>
      </div>
    </article>`,
    )
    .join("");
}

function renderStaff(staff: StaffRow[]): void {
  const root = document.querySelector("[data-staff]");
  if (!root) return;
  if (!staff.length) {
    root.innerHTML = `<p class="state-msg">Gestão em atualização.</p>`;
    return;
  }

  const order = [
    "Presidência",
    "Secretaria",
    "Tesouraria",
    "Esportes",
    "Marketing",
    "Produtos",
    "Eventos",
    "Parcerias",
  ];
  const sorted = staff.slice().sort((a, b) => a.ordem - b.ordem);
  const groups = new Map<string, StaffRow[]>();
  sorted.forEach((m) => {
    const g = m.gestao || m.cargo || "Gestão";
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g)!.push(m);
  });

  const keys = [
    ...order.filter((k) => groups.has(k)),
    ...[...groups.keys()].filter((k) => !order.includes(k)),
  ];

  root.innerHTML = keys
    .map((gestao) => {
      const members = groups.get(gestao) || [];
      return `
      <div class="gestao-bloco">
        <h3 class="gestao-bloco__titulo">${gestao}</h3>
        <div class="gestao-grid">
          ${members
            .map(
              (m) => `
            <article class="member">
              <div class="member__photo">
                <img src="${m.foto}?v=8" alt="Foto de ${m.nome}" width="160" height="160" loading="lazy" />
              </div>
              <p class="member__gestao">${m.gestao || gestao}</p>
              <h3 class="member__nome">${m.nome}</h3>
              <a class="member__ig" href="${m.instagram}" target="_blank" rel="noopener noreferrer">${m.instagramHandle || "Instagram"}</a>
            </article>`,
            )
            .join("")}
        </div>
      </div>`;
    })
    .join("");
}

function renderGallery(events: EventItem[]): void {
  const root = document.querySelector("[data-gal]");
  if (!root) return;
  const imgs = [
    { src: "/img/logo.jpeg", alt: "Brasão da Atlética Patrimonial" },
    { src: "/img/banner.png", alt: "Banner oficial PATRIMONIAL UFMT" },
    { src: "/img/products/camiseta.jpg", alt: "Camiseta oficial Dragão" },
    { src: "/img/products/camisa.jpg", alt: "Camisa de jogo Patrimonial" },
    { src: "/img/products/moletom.jpg", alt: "Moletom Dragão" },
    { src: "/img/products/bone.jpg", alt: "Boné Patrimonial" },
    ...events.flatMap((e) =>
      e.galeria.map((src, i) => ({ src, alt: `${e.titulo} — ${i + 1}` })),
    ),
  ];
  const unique = [...new Map(imgs.map((i) => [i.src, i])).values()];

  const lb = document.querySelector<HTMLElement>("[data-lightbox]");
  const lbImg = document.querySelector<HTMLImageElement>("[data-lb-img]");
  const closeBtn = document.querySelector<HTMLElement>("[data-lb-close]");

  const open = (src: string, alt: string): void => {
    if (!lb || !lbImg) return;
    lbImg.src = src;
    lbImg.alt = alt;
    lb.hidden = false;
    document.body.style.overflow = "hidden";
    closeBtn?.focus();
  };
  const close = (): void => {
    if (!lb) return;
    lb.hidden = true;
    document.body.style.overflow = "";
  };

  root.innerHTML = unique
    .map(
      (i, idx) => `
    <button type="button" class="gal-item" data-i="${idx}" aria-label="Ampliar: ${i.alt}">
      <img src="${i.src}" alt="${i.alt}" loading="lazy" />
    </button>`,
    )
    .join("");

  root.querySelectorAll<HTMLButtonElement>(".gal-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      const i = unique[Number(btn.getAttribute("data-i"))];
      if (i) open(i.src, i.alt);
    });
  });
  closeBtn?.addEventListener("click", close);
  lb?.addEventListener("click", (e) => {
    if (e.target === lb) close();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") close();
  });
}

function initContact(config: SiteConfig): void {
  const wa = document.querySelector<HTMLAnchorElement>("[data-wa]");
  const ig = document.querySelector<HTMLAnchorElement>("[data-ig]");
  if (wa) {
    wa.href = `https://wa.me/${config.whatsapp}?text=${encodeURIComponent("Olá! Vim pelo site da Atlética Patrimonial.")}`;
  }
  if (ig) ig.href = config.instagram;

  const form = document.querySelector<HTMLFormElement>("[data-contact]");
  const status = document.querySelector("[data-form-status]");
  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const subject = encodeURIComponent(`Contato site — ${fd.get("nome")}`);
    const body = encodeURIComponent(
      `Nome: ${fd.get("nome")}\nE-mail: ${fd.get("email")}\n\n${fd.get("mensagem")}`,
    );
    window.location.href = `mailto:${config.email}?subject=${subject}&body=${body}`;
    if (status) {
      status.textContent =
        "Abrindo seu app de e-mail… Se nada abrir, use o WhatsApp ou Instagram.";
    }
  });
}

function initCheckout(config: SiteConfig): void {
  const form = document.querySelector<HTMLFormElement>("[data-checkout]");
  const result = document.querySelector<HTMLElement>("[data-checkout-result]");
  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!getCurrentUser()) {
      alert("Faça login ou cadastre-se para finalizar a compra.");
      location.href = "./conta.html?next=" + encodeURIComponent("./index.html#carrinho");
      return;
    }
    const fd = new FormData(form);
    const nome = String(fd.get("nome") || "").trim();
    const tel = String(fd.get("tel") || "").trim();
    const lines = loadCart();
    if (!nome || !tel || !lines.length || !result) return;

    const items = lines
      .map(
        (l: CartLine) =>
          `• ${l.nome} (${l.cor}, ${l.tamanho}) x${l.qty} — ${formatBRL(l.preco * l.qty)}`,
      )
      .join("\n");
    const msg =
      `Olá! Pedido Atlética Patrimonial\n` +
      `Nome: ${nome}\nWhatsApp: ${tel}\n\nItens:\n${items}\n\n` +
      `Total: ${formatBRL(cartTotal(lines))}\n` +
      `Pagamento: Pix — aguardo confirmação da diretoria.`;
    const wa = `https://wa.me/${config.whatsapp}?text=${encodeURIComponent(msg)}`;
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(config.pixKey)}`;

    result.hidden = false;
    result.innerHTML = `
      <p class="section__eyebrow">Pedido montado</p>
      <h3 class="section__title section__title--sm">Finalize fora do site</h3>
      <p class="muted" style="margin:0.75rem 0 1rem">Sem confirmação automática. Envie no WhatsApp e pague no Pix — a diretoria confere.</p>
      <p><strong>Chave Pix (${config.pixTipo}):</strong></p>
      <div class="pix-row">
        <code id="pix-key">${config.pixKey}</code>
        <button type="button" class="btn btn--sm btn--ghost" data-copy-pix>Copiar</button>
      </div>
      <img src="${qrUrl}" alt="QR Code da chave Pix" width="220" height="220" class="pix-qr" />
      <p><a class="btn btn--primary" href="${wa}" target="_blank" rel="noopener noreferrer">Abrir WhatsApp com o pedido</a></p>
      <button type="button" class="btn btn--sm btn--ghost" data-clear-cart style="margin-top:0.75rem">Esvaziar carrinho</button>
    `;
    result.querySelector("[data-copy-pix]")?.addEventListener("click", () => {
      void navigator.clipboard.writeText(config.pixKey).then(() => {
        const b = result.querySelector("[data-copy-pix]");
        if (b) b.textContent = "Copiado!";
      }).catch(() => {
        /* ignore */
      });
    });
    result.querySelector("[data-clear-cart]")?.addEventListener("click", () => {
      clearCart();
      paintCart();
      result.hidden = true;
    });
  });
}

async function boot(): Promise<void> {
  try {
    initNav();
  } catch (err) {
    console.error("[boot] nav/auth chrome", err);
  }

  const logo = document.querySelector("[data-dragon-awake]");
  if (logo) requestAnimationFrame(() => logo.classList.add("is-awake"));

  const canvas = document.querySelector<HTMLCanvasElement>("[data-embers]");
  if (canvas) {
    try {
      initEmbers(canvas);
    } catch {
      /* ignore */
    }
  }

  paintCart();

  // Cada fonte de dados é independente — falha de uma não zera o site inteiro
  const configP = fetchJson<SiteConfig>("/data/site-config.json").catch(() => null);
  const productsP = loadProdutos();
  const eventsP = loadEventos();
  const rankingP = loadAssociados();
  const testimonialsP = fetchJson<{ testimonials: Testimonial[] }>(
    "/data/testimonials.json",
  ).catch(() => ({ testimonials: [] as Testimonial[] }));
  const staffP = fetchJson<{ staff: StaffRow[] }>("/data/staff.json").catch(() => ({
    staff: [] as StaffRow[],
  }));
  const rankingMetaP = fetchJson<{
    temporada: string;
    atualizadoEm: string;
    regrasResumo: string;
  }>("/data/ranking.json").catch(() => ({
    temporada: "2026.1",
    atualizadoEm: new Date().toISOString().slice(0, 10),
    regrasResumo:
      "Pontos por presença em treino, jogo, evento social e compra na loja oficial.",
  }));

  const [config, products, events, ranking, testimonialsData, staffData, rankingMeta] =
    await Promise.all([
      configP,
      productsP,
      eventsP,
      rankingP,
      testimonialsP,
      staffP,
      rankingMetaP,
    ]);

  if (config) {
    renderAbout(config);
    initContact(config);
    initCheckout(config);
  }

  renderEvents(events);
  renderStore(products);
  renderRanking(ranking, rankingMeta);
  renderTestimonials(testimonialsData.testimonials);
  renderStaff(staffData.staff);
  renderGallery(events);

  try {
    bindCheckoutGate({
      onAuthChange: (user) => {
        userLoggedIn = user != null;
        paintCart();
      },
    });
  } catch (err) {
    console.error("[boot] checkout gate", err);
  }
}

void boot();
