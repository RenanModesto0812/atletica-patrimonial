import { initNav } from "../lib/nav";
import { loadProdutos } from "../lib/data-loaders";
import { formatBRL } from "../lib/format";
import { addToCart } from "../lib/cart";

initNav();

const root = document.querySelector<HTMLElement>("[data-produto]");

async function boot(): Promise<void> {
  if (!root) return;
  const id = new URLSearchParams(location.search).get("id");
  if (!id) {
    root.innerHTML = `<p class="state-msg">Produto não informado. <a href="./loja.html">Voltar à loja</a></p>`;
    return;
  }

  try {
    const products = await loadProdutos();
    const p = products.find((x) => x.slug === id || x.id === id) ?? null;
    if (!p) {
      root.innerHTML = `<p class="state-msg">Produto não encontrado. <a href="./loja.html">Voltar à loja</a></p>`;
      return;
    }

    document.title = `${p.nome} · Loja Patrimonial`;
    root.style.gridTemplateColumns = "minmax(0,1fr)";
    if (matchMedia("(min-width:800px)").matches) {
      root.style.gridTemplateColumns = "1fr 1fr";
    }

    root.innerHTML = `
      <div style="border:1px solid var(--borda);background:var(--chumbo)">
        <img src="${p.imagem}" alt="${p.nome}" style="width:100%;aspect-ratio:1;object-fit:cover" />
      </div>
      <div>
        <p class="section__eyebrow">${p.categoria}</p>
        <h1 class="section__title">${p.nome}</h1>
        <p style="font-family:var(--fonte-impacto);font-size:2rem;margin:1rem 0">${formatBRL(p.preco)}</p>
        <p style="color:var(--texto-suave);margin-bottom:1.25rem">${p.descricao}</p>
        <label style="font-family:var(--fonte-impacto);letter-spacing:.1em;text-transform:uppercase;font-size:.85rem">Cor</label>
        <select id="cor" style="display:block;width:100%;max-width:16rem;margin:.35rem 0 1rem;min-height:2.6rem;padding:.5rem;background:var(--chumbo);border:1px solid var(--borda);color:var(--branco-osso)">
          ${p.cores.map((c) => `<option>${c}</option>`).join("")}
        </select>
        <label style="font-family:var(--fonte-impacto);letter-spacing:.1em;text-transform:uppercase;font-size:.85rem">Tamanho</label>
        <select id="tam" style="display:block;width:100%;max-width:16rem;margin:.35rem 0 1.25rem;min-height:2.6rem;padding:.5rem;background:var(--chumbo);border:1px solid var(--borda);color:var(--branco-osso)">
          ${p.tamanhos.map((t) => `<option>${t}</option>`).join("")}
        </select>
        <button type="button" class="btn btn--primary" id="add"${p.estoque ? "" : " disabled"}>
          ${p.estoque ? "Adicionar ao carrinho" : "Sem estoque"}
        </button>
        <a class="btn btn--ghost" style="margin-left:.5rem" href="./loja.html">Ver loja</a>
      </div>`;

    document.getElementById("add")?.addEventListener("click", () => {
      const cor = (document.getElementById("cor") as HTMLSelectElement).value;
      const tamanho = (document.getElementById("tam") as HTMLSelectElement).value;
      addToCart({
        productId: p.id,
        nome: p.nome,
        preco: p.preco,
        tamanho,
        cor,
        imagem: p.imagem,
      });
      location.href = "./loja.html#carrinho";
    });
  } catch (err) {
    console.error(err);
    root.innerHTML = `<p class="state-msg">Não foi possível carregar o produto.</p>`;
  }
}

void boot();
