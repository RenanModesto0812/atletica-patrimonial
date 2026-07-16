export type SiteConfig = {
  nome: string;
  curso: string;
  universidade: string;
  cidade: string;
  estado: string;
  slogan: string;
  tagline: string;
  whatsapp: string;
  whatsappDisplay: string;
  pixKey: string;
  pixTipo: string;
  email: string;
  instagram: string;
  instagramHandle: string;
  formEndpoint: string;
  sobreResumo: string;
  missao: string;
  visao: string;
  valores: Array<{ titulo: string; texto: string }>;
  historia: string;
};

export type Product = {
  id: string;
  nome: string;
  slug: string;
  categoria: string;
  preco: number;
  descricao: string;
  cores: string[];
  tamanhos: string[];
  imagem: string;
  destaque: boolean;
  estoque: boolean;
};

export type EventItem = {
  id: string;
  slug: string;
  titulo: string;
  tipo: string;
  status: "proximo" | "realizado";
  data: string;
  hora: string;
  local: string;
  descricao: string;
  imagem: string;
  galeria: string[];
  destaque: boolean;
};

export type StaffMember = {
  id: string;
  nome: string;
  cargo: string;
  bio: string;
  foto: string;
  instagram: string;
  ordem: number;
};

export type Testimonial = {
  id: string;
  nome: string;
  curso: string;
  texto: string;
  destaque: boolean;
  foto: string;
};

export type RankEntry = {
  posicao: number;
  nome: string;
  pontos: number;
  extrato: Array<{ motivo: string; pontos: number }>;
};
