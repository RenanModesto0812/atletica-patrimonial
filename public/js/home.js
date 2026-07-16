import { formatBRL, formatDateBR } from "./format.js";
import { initEmbers } from "./embers.js";

async function fetchJson(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(path);
  return res.json();
}

export async function initHome() {
  const logo = document.querySelector("[data-dragon-awake]");
  if (logo) requestAnimationFrame(() => logo.classList.add("is-awake"));

  const canvas = document.querySelector("[data-embers]");
  if (canvas) initEmbers(canvas);

  try {
    const config = await fetchJson("/data/site-config.json");
    const tagline = document.querySelector("[data-tagline]");
    const slogan = document.querySelector("[data-slogan]");
    const lead = document.querySelector("[data-about-lead]");
    const values = document.querySelector("[data-about-values]");
    if (tagline) tagline.textContent = config.tagline;
    if (slogan) slogan.textContent = config.slogan;
    if (lead) lead.textContent = config.sobreResumo;
    if (values) {
      values.innerHTML = config.valores
        .slice(0, 4)
        .map((v) => `<div class="value"><strong>${v.titulo}</strong><span>${v.texto}</span></div>`)
        .join("");
    }
  } catch {
    /* fallback HTML */
  }

  const eventsRoot = document.querySelector("[data-events]");
  if (eventsRoot) {
    try {
      const { events } = await fetchJson("/data/events.json");
      const list = events
        .filter((e) => e.status === "proximo")
        .sort((a, b) => a.data.localeCompare(b.data))
        .slice(0, 3);
      eventsRoot.innerHTML = list
        .map(
          (e) => `
        <article class="card">
          <a class="card__media" href="./evento.html?id=${encodeURIComponent(e.slug)}">
            <img src="${e.imagem}" alt="" loading="lazy" />
            <span class="card__badge">${e.tipo}</span>
          </a>
          <div class="card__body">
            <span class="card__meta">${formatDateBR(e.data)} · ${e.hora}</span>
            <h3 class="card__title">${e.titulo}</h3>
            <p class="card__text">${e.local}</p>
            <div class="card__foot">
              <span class="muted">Em breve</span>
              <a class="btn btn--sm btn--primary" href="./evento.html?id=${encodeURIComponent(e.slug)}">Detalhes</a>
            </div>
          </div>
        </article>`,
        )
        .join("");
    } catch {
      eventsRoot.innerHTML = `<p class="state-msg">Não foi possível carregar os eventos.</p>`;
    }
  }

  const productsRoot = document.querySelector("[data-products]");
  if (productsRoot) {
    try {
      const { products } = await fetchJson("/data/products.json");
      productsRoot.innerHTML = products
        .filter((p) => p.destaque)
        .slice(0, 3)
        .map(
          (p) => `
        <article class="card">
          <a class="card__media" href="./produto.html?id=${encodeURIComponent(p.slug)}">
            <img src="${p.imagem}" alt="" loading="lazy" />
            <span class="card__badge">${p.categoria}</span>
          </a>
          <div class="card__body">
            <span class="card__meta">${p.cores.join(" · ")}</span>
            <h3 class="card__title">${p.nome}</h3>
            <p class="card__text">${p.descricao}</p>
            <div class="card__foot">
              <span class="card__price">${formatBRL(p.preco)}</span>
              <a class="btn btn--sm btn--primary" href="./produto.html?id=${encodeURIComponent(p.slug)}">Ver</a>
            </div>
          </div>
        </article>`,
        )
        .join("");
    } catch {
      productsRoot.innerHTML = `<p class="state-msg">Não foi possível carregar a loja.</p>`;
    }
  }

  const quoteRoot = document.querySelector("[data-testimonial]");
  const rankRoot = document.querySelector("[data-ranking]");
  const staffRoot = document.querySelector("[data-staff-mini]");
  try {
    const [testimonials, ranking, staff] = await Promise.all([
      fetchJson("/data/testimonials.json"),
      fetchJson("/data/ranking.json"),
      fetchJson("/data/staff.json"),
    ]);
    const t = testimonials.testimonials.find((x) => x.destaque) || testimonials.testimonials[0];
    if (quoteRoot && t) {
      quoteRoot.innerHTML = `
        <span class="quote-card__mark" aria-hidden="true">“</span>
        <p class="quote-card__text">${t.texto}</p>
        <div>
          <p class="quote-card__who">${t.nome}</p>
          <p class="quote-card__role">${t.curso}</p>
        </div>`;
    }
    if (rankRoot) {
      rankRoot.innerHTML = ranking.ranking
        .slice(0, 5)
        .map(
          (row) => `
        <div class="rank-row">
          <span class="rank-row__pos">${String(row.posicao).padStart(2, "0")}</span>
          <span class="rank-row__name">${row.nome}</span>
          <span class="rank-row__pts">${row.pontos} pts</span>
        </div>`,
        )
        .join("");
    }
    if (staffRoot) {
      staffRoot.innerHTML = staff.staff
        .slice()
        .sort((a, b) => a.ordem - b.ordem)
        .slice(0, 3)
        .map(
          (m) => `
        <article class="staff-mini__item">
          <img src="${m.foto}" alt="" width="56" height="56" loading="lazy" />
          <div>
            <p class="staff-mini__cargo">${m.cargo}</p>
            <p class="staff-mini__nome">${m.nome}</p>
          </div>
        </article>`,
        )
        .join("");
    }
  } catch {
    if (quoteRoot) quoteRoot.innerHTML = `<p class="muted">Indisponível.</p>`;
  }
}
