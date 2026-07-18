import { initNav } from "../lib/nav";
import { loadAssociados } from "../lib/data-loaders";
import { fetchJson } from "../lib/fetch-data";
import type { Testimonial } from "../types";

initNav();

async function boot(): Promise<void> {
  const rankRoot = document.querySelector("[data-rank-full]");
  const depsRoot = document.querySelector("[data-deps]");
  const tempEl = document.querySelector("[data-temp]");
  const regrasEl = document.querySelector("[data-regras]");

  try {
    // Meta estática ainda no JSON; ranking dinâmico no Firestore
    const meta = await fetchJson<{
      temporada: string;
      atualizadoEm: string;
      regrasResumo: string;
    }>("/data/ranking.json").catch(() => ({
      temporada: "2026.1",
      atualizadoEm: new Date().toISOString().slice(0, 10),
      regrasResumo:
        "Pontos por presença em treino, jogo, evento social e compra na loja oficial. A diretoria valida o extrato a cada mês.",
    }));

    if (tempEl) {
      tempEl.textContent = `Temporada ${meta.temporada} · atualizado ${meta.atualizadoEm}`;
    }
    if (regrasEl) regrasEl.textContent = meta.regrasResumo;

    const ranking = await loadAssociados();
    if (rankRoot) {
      if (ranking.length === 0) {
        rankRoot.innerHTML = `<p class="muted">Ranking ainda sem associados cadastrados.</p>`;
      } else {
        rankRoot.innerHTML = ranking
          .map(
            (r) => `
          <details style="background:var(--preto-abismo);border:1px solid var(--borda);padding:.85rem 1rem;margin-bottom:.5rem">
            <summary style="cursor:pointer;display:grid;grid-template-columns:2.5rem 1fr auto;gap:.75rem;align-items:center;list-style:none">
              <span class="rank-row__pos">${String(r.posicao).padStart(2, "0")}</span>
              <span class="rank-row__name">${r.nome}</span>
              <span class="rank-row__pts">${r.pontos} pts</span>
            </summary>
            <ul style="margin-top:.75rem;padding-left:0;color:var(--texto-suave)">
              ${r.extrato
                .map(
                  (x) =>
                    `<li style="display:flex;justify-content:space-between;padding:.25rem 0;border-bottom:1px solid var(--borda)"><span>${x.motivo}</span><strong>${x.pontos}</strong></li>`,
                )
                .join("")}
            </ul>
          </details>`,
          )
          .join("");
      }
    }
  } catch (err) {
    console.error(err);
    if (rankRoot) {
      rankRoot.innerHTML = `<p class="state-msg">Não foi possível carregar o ranking.</p>`;
    }
  }

  try {
    const { testimonials } = await fetchJson<{ testimonials: Testimonial[] }>(
      "/data/testimonials.json",
    );
    if (depsRoot) {
      depsRoot.innerHTML = testimonials
        .map(
          (t) => `
        <article class="quote-card">
          <span class="quote-card__mark">“</span>
          <p class="quote-card__text">${t.texto}</p>
          <div><p class="quote-card__who">${t.nome}</p><p class="quote-card__role">${t.curso}</p></div>
        </article>`,
        )
        .join("");
    }
  } catch {
    if (depsRoot) {
      depsRoot.innerHTML = `<p class="muted">Depoimentos indisponíveis no momento.</p>`;
    }
  }
}

void boot();
