/* Atlética Patrimonial — site em página única */

const KEY = "patrimonial-cart-v1";

function formatBRL(v) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function formatDateBR(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

async function fetchJson(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(path);
  return res.json();
}

function loadCart() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const p = JSON.parse(raw);
    return Array.isArray(p) ? p : [];
  } catch {
    return [];
  }
}

function saveCart(lines) {
  localStorage.setItem(KEY, JSON.stringify(lines));
}

function cartCount(lines) {
  return lines.reduce((s, l) => s + l.qty, 0);
}

function cartTotal(lines) {
  return lines.reduce((s, l) => s + l.preco * l.qty, 0);
}

/* ── Menu mobile + âncoras ─────────────────────────────────────────────── */
function initNav() {
  const toggle = document.querySelector("[data-nav-toggle]");
  const nav = document.querySelector("[data-nav]");
  if (!toggle || !nav) return;

  const setOpen = (open) => {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("nav-open", open);
  };

  toggle.addEventListener("click", () => setOpen(!nav.classList.contains("is-open")));

  nav.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (e) => {
      const id = link.getAttribute("href");
      const target = id && document.querySelector(id);
      if (target) {
        e.preventDefault();
        setOpen(false);
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        history.replaceState(null, "", id);
      }
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setOpen(false);
  });

  // se abriu com hash (#loja etc.)
  if (location.hash) {
    const t = document.querySelector(location.hash);
    if (t) setTimeout(() => t.scrollIntoView({ behavior: "smooth" }), 80);
  }
}

/* ── Brasas no hero ────────────────────────────────────────────────────── */
function initEmbers(canvas) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    canvas.style.display = "none";
    return;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  let w = 0;
  let h = 0;
  const particles = [];
  const mouse = { x: 0.65, active: false };
  let scrollBoost = 0;

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    w = r.width;
    h = r.height;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const spawn = (n) => {
    for (let i = 0; i < n; i++) {
      particles.push({
        x: w * (0.55 + Math.random() * 0.42),
        y: h * (0.55 + Math.random() * 0.4),
        vx: (Math.random() - 0.5) * 0.45,
        vy: -0.4 - Math.random() * 1.1 - scrollBoost * 0.4,
        size: 1 + Math.random() * 2.4,
        life: 0,
        max: 70 + Math.random() * 90,
        heat: 0.5 + Math.random() * 0.5,
      });
    }
  };

  const frame = () => {
    ctx.clearRect(0, 0, w, h);
    if (particles.length < 70) spawn(2);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life++;
      p.x += p.vx + (mouse.active ? (mouse.x * w - p.x) * 0.0008 : 0);
      p.y += p.vy;
      p.vy *= 0.995;
      p.vx += (Math.random() - 0.5) * 0.03;
      const t = p.life / p.max;
      if (t >= 1 || p.y < -10) {
        particles.splice(i, 1);
        continue;
      }
      const a = (1 - t) * p.heat * 0.9;
      ctx.beginPath();
      ctx.fillStyle = `rgba(225,29,46,${a})`;
      ctx.shadowColor = `rgba(180,19,31,${a})`;
      ctx.shadowBlur = 8;
      ctx.arc(p.x, p.y, p.size * (1 - t * 0.4), 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    scrollBoost *= 0.9;
    requestAnimationFrame(frame);
  };

  resize();
  spawn(40);
  requestAnimationFrame(frame);
  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) / r.width;
    mouse.active = true;
  });
  window.addEventListener(
    "scroll",
    () => {
      scrollBoost = Math.min(scrollBoost + 0.35, 2);
    },
    { passive: true },
  );
}

/* ── Carrinho ──────────────────────────────────────────────────────────── */
function refreshCartBadge() {
  const el = document.querySelector("[data-cart-count]");
  if (!el) return;
  const n = cartCount(loadCart());
  el.hidden = n === 0;
  el.textContent = String(n);
}

function paintCart() {
  const root = document.querySelector("[data-cart-lines]");
  const totalEl = document.querySelector("[data-cart-total]");
  const form = document.querySelector("[data-checkout]");
  const lines = loadCart();
  refreshCartBadge();
  if (totalEl) totalEl.textContent = formatBRL(cartTotal(lines));
  if (form) form.hidden = lines.length === 0;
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
  root.querySelectorAll("[data-cart-i]").forEach((input) => {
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

function addProduct(product, cor, tamanho) {
  const lines = loadCart();
  const idx = lines.findIndex(
    (l) => l.productId === product.id && l.cor === cor && l.tamanho === tamanho,
  );
  if (idx >= 0) lines[idx].qty += 1;
  else
    lines.push({
      productId: product.id,
      nome: product.nome,
      preco: product.preco,
      cor,
      tamanho,
      qty: 1,
      imagem: product.imagem,
    });
  saveCart(lines);
  paintCart();
}

/* ── Render seções ─────────────────────────────────────────────────────── */
function renderAbout(config) {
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

function renderEvents(events) {
  const root = document.querySelector("[data-events]");
  if (!root) return;
  let filter = "todos";

  const paint = () => {
    const list = events.filter((e) => filter === "todos" || e.status === filter);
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
          </div>
        </div>
      </article>`,
      )
      .join("");
  };

  document.querySelectorAll("[data-event-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      filter = btn.getAttribute("data-event-filter") || "todos";
      document.querySelectorAll("[data-event-filter]").forEach((b) => {
        b.classList.toggle("btn--primary", b === btn);
        b.classList.toggle("btn--ghost", b !== btn);
      });
      paint();
    });
  });
  paint();
}

function renderStore(products) {
  const root = document.querySelector("[data-store]");
  if (!root) return;
  let category = "todos";
  const filters = document.querySelector("[data-cat-filters]");
  const cats = ["todos", ...new Set(products.map((p) => p.categoria))];

  const paintFilters = () => {
    if (!filters) return;
    filters.innerHTML = cats
      .map(
        (c) =>
          `<button type="button" class="btn btn--sm ${c === category ? "btn--primary" : "btn--ghost"}" data-cat="${c}">${c === "todos" ? "Todos" : c}</button>`,
      )
      .join("");
    filters.querySelectorAll("[data-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        category = btn.getAttribute("data-cat") || "todos";
        paintFilters();
        paint();
      });
    });
  };

  const paint = () => {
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
            <button type="button" class="btn btn--sm btn--primary" data-add="${p.id}">Adicionar</button>
          </div>
        </div>
      </article>`,
      )
      .join("");

    root.querySelectorAll("[data-add]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-add");
        const product = products.find((x) => x.id === id);
        if (!product) return;
        const card = btn.closest(".card");
        const cor = card?.querySelector("[data-cor]")?.value || product.cores[0];
        const tam = card?.querySelector("[data-tam]")?.value || product.tamanhos[0];
        addProduct(product, cor, tam);
        document.querySelector("#carrinho")?.scrollIntoView({ behavior: "smooth" });
      });
    });
  };

  paintFilters();
  paint();
}

function renderRanking(data) {
  const root = document.querySelector("[data-rank-full]");
  const temp = document.querySelector("[data-temp]");
  const regras = document.querySelector("[data-regras]");
  if (temp) temp.textContent = `Temporada ${data.temporada} · atualizado ${data.atualizadoEm}`;
  if (regras) regras.textContent = data.regrasResumo;
  if (!root) return;
  root.innerHTML = data.ranking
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

function renderTestimonials(list) {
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

function renderStaff(staff) {
  const root = document.querySelector("[data-staff]");
  if (!root) return;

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
  const groups = new Map();
  sorted.forEach((m) => {
    const g = m.gestao || m.cargo || "Gestão";
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(m);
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

function renderGallery(events) {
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

  const lb = document.querySelector("[data-lightbox]");
  const lbImg = document.querySelector("[data-lb-img]");
  const closeBtn = document.querySelector("[data-lb-close]");

  const open = (src, alt) => {
    if (!lb || !lbImg) return;
    lbImg.src = src;
    lbImg.alt = alt;
    lb.hidden = false;
    document.body.style.overflow = "hidden";
    closeBtn?.focus();
  };
  const close = () => {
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

  root.querySelectorAll(".gal-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      const i = unique[Number(btn.getAttribute("data-i"))];
      open(i.src, i.alt);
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

function initContact(config) {
  const wa = document.querySelector("[data-wa]");
  const ig = document.querySelector("[data-ig]");
  if (wa) {
    wa.href = `https://wa.me/${config.whatsapp}?text=${encodeURIComponent("Olá! Vim pelo site da Atlética Patrimonial.")}`;
  }
  if (ig) ig.href = config.instagram;

  const form = document.querySelector("[data-contact]");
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

function initCheckout(config) {
  const form = document.querySelector("[data-checkout]");
  const result = document.querySelector("[data-checkout-result]");
  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const nome = String(fd.get("nome") || "").trim();
    const tel = String(fd.get("tel") || "").trim();
    const lines = loadCart();
    if (!nome || !tel || !lines.length || !result) return;

    const items = lines
      .map(
        (l) =>
          `• ${l.nome} (${l.cor}, ${l.tamanho}) x${l.qty} — ${formatBRL(l.preco * l.qty)}`,
      )
      .join("\n");
    const msg =
      `Olá! Pedido Atlética Patrimonial\n` +
      `Nome: ${nome}\nWhatsApp: ${tel}\n\nItens:\n${items}\n\n` +
      `Total: ${formatBRL(cartTotal(lines))}\n` +
      `Pagamento: Pix — aguardo confirmação da diretoria.`;
    const wa = `https://wa.me/${config.whatsapp}?text=${encodeURIComponent(msg)}`;

    // QR via API pública de imagem (sem npm)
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
    result.querySelector("[data-copy-pix]")?.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(config.pixKey);
        const b = result.querySelector("[data-copy-pix]");
        if (b) b.textContent = "Copiado!";
      } catch {
        /* ignore */
      }
    });
    result.querySelector("[data-clear-cart]")?.addEventListener("click", () => {
      saveCart([]);
      paintCart();
      result.hidden = true;
    });
  });
}

/* ── Boot ──────────────────────────────────────────────────────────────── */
async function boot() {
  initNav();

  const logo = document.querySelector("[data-dragon-awake]");
  if (logo) requestAnimationFrame(() => logo.classList.add("is-awake"));

  const canvas = document.querySelector("[data-embers]");
  if (canvas) initEmbers(canvas);

  paintCart();

  try {
    const [config, productsData, eventsData, ranking, testimonials, staff] =
      await Promise.all([
        fetchJson("/data/site-config.json"),
        fetchJson("/data/products.json"),
        fetchJson("/data/events.json"),
        fetchJson("/data/ranking.json"),
        fetchJson("/data/testimonials.json"),
        fetchJson("/data/staff.json"),
      ]);

    renderAbout(config);
    renderEvents(eventsData.events);
    renderStore(productsData.products);
    renderRanking(ranking);
    renderTestimonials(testimonials.testimonials);
    renderStaff(staff.staff);
    renderGallery(eventsData.events);
    initContact(config);
    initCheckout(config);
  } catch (err) {
    console.error(err);
  }
}

boot();
