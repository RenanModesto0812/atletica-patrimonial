import { initNav } from "../lib/nav";
import { loadEventos } from "../lib/data-loaders";
import { formatDateBR } from "../lib/format";

initNav();

const hero = document.querySelector("[data-evento-hero]");
const body = document.querySelector("[data-evento-body]");

async function boot(): Promise<void> {
  if (!hero || !body) return;
  const id = new URLSearchParams(location.search).get("id");
  if (!id) {
    hero.innerHTML = `<p class="state-msg">Evento não informado.</p>`;
    return;
  }

  try {
    const events = await loadEventos();
    const e = events.find((x) => x.slug === id || x.id === id) ?? null;
    if (!e) {
      hero.innerHTML = `<p class="state-msg">Evento não encontrado. <a href="./eventos.html">Voltar</a></p>`;
      return;
    }

    document.title = `${e.titulo} · Atlética Patrimonial`;
    hero.innerHTML = `
      <p class="section__eyebrow">${e.tipo} · ${e.status === "proximo" ? "Próximo" : "Realizado"}</p>
      <h1>${e.titulo}</h1>
      <p>${formatDateBR(e.data)} às ${e.hora} · ${e.local}</p>`;
    body.innerHTML = `
      <img src="${e.imagem}" alt="" style="width:100%;max-height:22rem;object-fit:cover;margin-bottom:1.5rem;border:1px solid var(--borda)" />
      <p style="color:var(--texto-suave);font-size:1.1rem;margin-bottom:1.5rem">${e.descricao}</p>
      <h2 class="section__title" style="font-size:1.25rem;margin-bottom:1rem">Galeria do evento</h2>
      <div class="grid-cards">
        ${
          e.galeria.length
            ? e.galeria
                .map(
                  (src) =>
                    `<div class="card"><div class="card__media"><img src="${src}" alt="Foto do evento ${e.titulo}" loading="lazy" /></div></div>`,
                )
                .join("")
            : `<p class="muted">Ainda sem fotos neste evento.</p>`
        }
      </div>
      <p style="margin-top:2rem"><a class="btn btn--ghost" href="./eventos.html">Voltar aos eventos</a></p>`;
  } catch (err) {
    console.error(err);
    hero.innerHTML = `<p class="state-msg">Não foi possível carregar o evento.</p>`;
  }
}

void boot();
