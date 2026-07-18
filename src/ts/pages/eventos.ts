import { initNav } from "../lib/nav";
import { getEventos } from "../lib/firestore-data";
import { formatDateBR } from "../lib/format";
import type { EventItem } from "../types";

initNav();

const root = document.querySelector("[data-events-all]");
let events: EventItem[] = [];
let filter = "todos";

function paint(): void {
  if (!root) return;
  const list = events.filter((e) => filter === "todos" || e.status === filter);
  if (list.length === 0) {
    root.innerHTML = `<p class="state-msg">Nenhum evento neste filtro.</p>`;
    return;
  }
  root.innerHTML = list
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
          <span class="muted">${e.status === "proximo" ? "Próximo" : "Realizado"}</span>
          <a class="btn btn--sm btn--primary" href="./evento.html?id=${encodeURIComponent(e.slug)}">Abrir</a>
        </div>
      </div>
    </article>`,
    )
    .join("");
}

async function boot(): Promise<void> {
  if (!root) return;
  try {
    events = await getEventos();
    paint();
    document.querySelectorAll<HTMLButtonElement>("[data-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        filter = btn.getAttribute("data-filter") ?? "todos";
        document.querySelectorAll<HTMLButtonElement>("[data-filter]").forEach((b) => {
          b.classList.toggle("btn--primary", b === btn);
          b.classList.toggle("btn--ghost", b !== btn);
        });
        paint();
      });
    });
  } catch (err) {
    console.error(err);
    root.innerHTML = `<p class="state-msg">Não foi possível carregar os eventos.</p>`;
  }
}

void boot();
