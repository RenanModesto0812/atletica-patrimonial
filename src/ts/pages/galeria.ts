import { initNav } from "../lib/nav";
import { getEventos } from "../lib/firestore-data";

initNav();

type GalItem = { src: string; alt: string };

const gal = document.querySelector("[data-gal]");
const lb = document.querySelector<HTMLElement>("[data-lightbox]");
const lbImg = document.querySelector<HTMLImageElement>("[data-lb-img]");

function open(src: string, alt: string): void {
  if (!lb || !lbImg) return;
  lbImg.src = src;
  lbImg.alt = alt;
  lb.hidden = false;
  document.body.style.overflow = "hidden";
  document.querySelector<HTMLElement>("[data-lb-close]")?.focus();
}

function close(): void {
  if (!lb) return;
  lb.hidden = true;
  document.body.style.overflow = "";
}

async function boot(): Promise<void> {
  if (!gal) return;
  try {
    const events = await getEventos();
    const imgs: GalItem[] = [
      { src: "/img/logo.jpeg", alt: "Brasão circular da Atlética Patrimonial" },
      { src: "/img/banner.png", alt: "Banner oficial PATRIMONIAL UFMT com dragão" },
      ...events.flatMap((e) =>
        e.galeria.map((src, i) => ({
          src,
          alt: `${e.titulo} — foto ${i + 1}`,
        })),
      ),
    ];
    const unique = [...new Map(imgs.map((i) => [i.src + i.alt, i])).values()];

    gal.innerHTML = unique
      .map(
        (i, idx) => `
      <button type="button" data-i="${idx}" aria-label="Ampliar: ${i.alt}">
        <img src="${i.src}" alt="${i.alt}" loading="lazy" />
      </button>`,
      )
      .join("");

    gal.querySelectorAll<HTMLButtonElement>("button").forEach((b) => {
      b.addEventListener("click", () => {
        const i = unique[Number(b.dataset.i)];
        if (i) open(i.src, i.alt);
      });
    });

    document.querySelector("[data-lb-close]")?.addEventListener("click", close);
    lb?.addEventListener("click", (e) => {
      if (e.target === lb) close();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") close();
    });
  } catch (err) {
    console.error(err);
    gal.innerHTML = `<p class="state-msg">Não foi possível carregar a galeria.</p>`;
  }
}

void boot();
