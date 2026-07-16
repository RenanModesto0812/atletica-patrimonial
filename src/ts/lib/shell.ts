/** HTML parcial reutilizável — injetado só se necessário; páginas já embutem header. */

export const NAV_LINKS = [
  { href: "./index.html", label: "Home" },
  { href: "./sobre.html", label: "Sobre" },
  { href: "./eventos.html", label: "Eventos" },
  { href: "./loja.html", label: "Loja" },
  { href: "./associados.html", label: "Associados" },
  { href: "./diretoria.html", label: "Diretoria" },
  { href: "./galeria.html", label: "Galeria" },
  { href: "./contato.html", label: "Contato" },
] as const;
