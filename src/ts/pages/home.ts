import { fetchJson } from "../lib/fetch-data";
import { getAssociados, getEventos, getProdutos } from "../lib/firestore-data";
import { formatBRL, formatDateBR } from "../lib/format";
import { initEmbers } from "../lib/embers";
import type {
  EventItem,
  Product,
  RankEntry,
  SiteConfig,
  StaffMember,
  Testimonial,
} from "../types";

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
}

async function renderAbout(config: SiteConfig): Promise<void> {
  const root = document.querySelector("[data-about]");
  if (!root) return;

  const lead = root.querySelector("[data-about-lead]");
  if (lead) lead.textContent = config.sobreResumo;

  const values = root.querySelector("[data-about-values]");
  if (!values) return;
  values.replaceChildren();
  config.valores.slice(0, 4).forEach((v) => {
    const item = el("div", "value");
    const title = el("strong");
    title.textContent = v.titulo;
    const text = el("span");
    text.textContent = v.texto;
    item.append(title, text);
    values.append(item);
  });
}

async function renderEvents(events: EventItem[]): Promise<void> {
  const root = document.querySelector("[data-events]");
  if (!root) return;

  try {
    const próximos = events
      .filter((e) => e.status === "proximo")
      .sort((a, b) => a.data.localeCompare(b.data))
      .slice(0, 3);

    if (próximos.length === 0) {
      root.innerHTML = `<p class="state-msg">Nenhum evento próximo no calendário.</p>`;
      return;
    }

    root.replaceChildren();
    próximos.forEach((event) => {
      const card = el("article", "card");
      card.innerHTML = `
        <a class="card__media" href="./evento.html?id=${encodeURIComponent(event.slug)}" aria-label="${event.titulo}">
          <img src="${event.imagem}" alt="" width="640" height="400" loading="lazy" />
          <span class="card__badge">${event.tipo}</span>
        </a>
        <div class="card__body">
          <span class="card__meta">${formatDateBR(event.data)} · ${event.hora}</span>
          <h3 class="card__title">${event.titulo}</h3>
          <p class="card__text">${event.local}</p>
          <div class="card__foot">
            <span class="muted">${event.status === "proximo" ? "Em breve" : "Realizado"}</span>
            <a class="btn btn--sm btn--primary" href="./evento.html?id=${encodeURIComponent(event.slug)}">Detalhes</a>
          </div>
        </div>
      `;
      root.append(card);
    });
  } catch {
    root.innerHTML = `<p class="state-msg">Não foi possível carregar os eventos.</p>`;
  }
}

async function renderProducts(products: Product[]): Promise<void> {
  const root = document.querySelector("[data-products]");
  if (!root) return;

  try {
    const featured = products.filter((p) => p.destaque).slice(0, 3);
    root.replaceChildren();
    featured.forEach((product) => {
      const card = el("article", "card");
      card.innerHTML = `
        <a class="card__media" href="./produto.html?id=${encodeURIComponent(product.slug)}" aria-label="${product.nome}">
          <img src="${product.imagem}" alt="" width="640" height="400" loading="lazy" />
          <span class="card__badge">${product.categoria}</span>
        </a>
        <div class="card__body">
          <span class="card__meta">${product.cores.join(" · ")}</span>
          <h3 class="card__title">${product.nome}</h3>
          <p class="card__text">${product.descricao}</p>
          <div class="card__foot">
            <span class="card__price">${formatBRL(product.preco)}</span>
            <a class="btn btn--sm btn--primary" href="./produto.html?id=${encodeURIComponent(product.slug)}">Ver</a>
          </div>
        </div>
      `;
      root.append(card);
    });
  } catch {
    root.innerHTML = `<p class="state-msg">Não foi possível carregar a loja.</p>`;
  }
}

async function renderAssociados(ranking: RankEntry[]): Promise<void> {
  const quoteRoot = document.querySelector("[data-testimonial]");
  const rankRoot = document.querySelector("[data-ranking]");
  const staffRoot = document.querySelector("[data-staff-mini]");

  try {
    const [testimonials, staff] = await Promise.all([
      fetchJson<{ testimonials: Testimonial[] }>("/data/testimonials.json"),
      fetchJson<{ staff: StaffMember[] }>("/data/staff.json"),
    ]);

    if (quoteRoot) {
      const t = testimonials.testimonials.find((x) => x.destaque) ?? testimonials.testimonials[0];
      if (t) {
        quoteRoot.innerHTML = `
          <span class="quote-card__mark" aria-hidden="true">“</span>
          <p class="quote-card__text">${t.texto}</p>
          <div>
            <p class="quote-card__who">${t.nome}</p>
            <p class="quote-card__role">${t.curso}</p>
          </div>
        `;
      }
    }

    if (rankRoot) {
      rankRoot.replaceChildren();
      ranking.slice(0, 5).forEach((row) => {
        const item = el("div", "rank-row");
        item.innerHTML = `
          <span class="rank-row__pos">${String(row.posicao).padStart(2, "0")}</span>
          <span class="rank-row__name">${row.nome}</span>
          <span class="rank-row__pts">${row.pontos} pts</span>
        `;
        rankRoot.append(item);
      });
    }

    if (staffRoot) {
      staffRoot.replaceChildren();
      staff.staff
        .slice()
        .sort((a, b) => a.ordem - b.ordem)
        .slice(0, 3)
        .forEach((member) => {
          const item = el("article", "staff-mini__item");
          item.innerHTML = `
            <img src="${member.foto}" alt="" width="56" height="56" loading="lazy" />
            <div>
              <p class="staff-mini__cargo">${member.cargo}</p>
              <p class="staff-mini__nome">${member.nome}</p>
            </div>
          `;
          staffRoot.append(item);
        });
    }
  } catch {
    if (quoteRoot) quoteRoot.innerHTML = `<p class="muted">Depoimentos indisponíveis no momento.</p>`;
    if (rankRoot) rankRoot.innerHTML = `<p class="muted">Ranking indisponível.</p>`;
    if (staffRoot) staffRoot.innerHTML = `<p class="muted">Diretoria indisponível.</p>`;
  }
}

function initHeroAwake(): void {
  const logo = document.querySelector<HTMLImageElement>("[data-dragon-awake]");
  if (!logo) return;
  requestAnimationFrame(() => logo.classList.add("is-awake"));
}

export async function initHome(): Promise<void> {
  initHeroAwake();

  const canvas = document.querySelector<HTMLCanvasElement>("[data-embers]");
  if (canvas) initEmbers(canvas);

  try {
    const config = await fetchJson<SiteConfig>("/data/site-config.json");
    const tagline = document.querySelector("[data-tagline]");
    if (tagline) tagline.textContent = config.tagline;
    const slogan = document.querySelector("[data-slogan]");
    if (slogan) slogan.textContent = config.slogan;
    await renderAbout(config);
  } catch {
    // keep static HTML fallbacks
  }

  const [events, products, ranking] = await Promise.all([
    getEventos().catch(() => [] as EventItem[]),
    getProdutos().catch(() => [] as Product[]),
    getAssociados().catch(() => [] as RankEntry[]),
  ]);

  await Promise.all([
    renderEvents(events),
    renderProducts(products),
    renderAssociados(ranking),
  ]);
}
