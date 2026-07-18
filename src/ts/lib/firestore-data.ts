import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  type DocumentData,
} from "firebase/firestore";
import { db } from "./firebase";
import type { EventItem, Product, RankEntry } from "../types";

const COL_PRODUTOS = "produtos";
const COL_EVENTOS = "eventos";
const COL_ASSOCIADOS = "associados";

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map(String);
}

function asExtrato(value: unknown): RankEntry["extrato"] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => {
    const row = item as { motivo?: unknown; pontos?: unknown };
    return {
      motivo: String(row.motivo ?? ""),
      pontos: Number(row.pontos ?? 0),
    };
  });
}

function mapProduct(id: string, data: DocumentData): Product {
  return {
    id,
    nome: String(data.nome ?? ""),
    slug: String(data.slug ?? id),
    categoria: String(data.categoria ?? ""),
    preco: Number(data.preco ?? 0),
    descricao: String(data.descricao ?? ""),
    cores: asStringArray(data.cores),
    tamanhos: asStringArray(data.tamanhos),
    imagem: String(data.imagem ?? ""),
    destaque: Boolean(data.destaque),
    estoque: data.estoque !== false,
  };
}

function mapEvent(id: string, data: DocumentData): EventItem {
  const statusRaw = String(data.status ?? "proximo");
  const status: EventItem["status"] =
    statusRaw === "realizado" ? "realizado" : "proximo";
  return {
    id,
    slug: String(data.slug ?? id),
    titulo: String(data.titulo ?? ""),
    tipo: String(data.tipo ?? ""),
    status,
    data: String(data.data ?? ""),
    hora: String(data.hora ?? ""),
    local: String(data.local ?? ""),
    descricao: String(data.descricao ?? ""),
    imagem: String(data.imagem ?? ""),
    galeria: asStringArray(data.galeria),
    destaque: Boolean(data.destaque),
  };
}

function mapAssociado(data: DocumentData, posicao: number): RankEntry {
  return {
    posicao,
    nome: String(data.nome ?? ""),
    pontos: Number(data.pontos ?? 0),
    extrato: asExtrato(data.extrato),
  };
}

/** Produtos da loja (coleção `produtos`). */
export async function getProdutos(): Promise<Product[]> {
  const snap = await getDocs(collection(db, COL_PRODUTOS));
  return snap.docs.map((d) => mapProduct(d.id, d.data()));
}

export async function getProdutoBySlug(slugOrId: string): Promise<Product | null> {
  const all = await getProdutos();
  return all.find((p) => p.slug === slugOrId || p.id === slugOrId) ?? null;
}

export async function getProdutoById(id: string): Promise<Product | null> {
  const snap = await getDoc(doc(db, COL_PRODUTOS, id));
  if (!snap.exists()) return null;
  return mapProduct(snap.id, snap.data());
}

/** Eventos + galeria embutida (coleção `eventos`). */
export async function getEventos(): Promise<EventItem[]> {
  const snap = await getDocs(collection(db, COL_EVENTOS));
  const list = snap.docs.map((d) => mapEvent(d.id, d.data()));
  return list.sort((a, b) => b.data.localeCompare(a.data));
}

export async function getEventoBySlug(slugOrId: string): Promise<EventItem | null> {
  const all = await getEventos();
  return all.find((e) => e.slug === slugOrId || e.id === slugOrId) ?? null;
}

export async function getEventoById(id: string): Promise<EventItem | null> {
  const snap = await getDoc(doc(db, COL_EVENTOS, id));
  if (!snap.exists()) return null;
  return mapEvent(snap.id, snap.data());
}

/**
 * Associados/ranking (coleção `associados`).
 * A posição NÃO é persistida fixa: ordenamos por pontos desc no client
 * e atribuímos posicao = índice + 1. Assim, ao editar pontos, o ranking
 * se reordena sozinho sem atualizar N documentos.
 */
export async function getAssociados(): Promise<RankEntry[]> {
  // Preferir orderBy; se o índice/campo falhar, ordena no client
  try {
    const snap = await getDocs(query(collection(db, COL_ASSOCIADOS), orderBy("pontos", "desc")));
    return snap.docs.map((d, i) => mapAssociado(d.data(), i + 1));
  } catch {
    const snap = await getDocs(collection(db, COL_ASSOCIADOS));
    return snap.docs
      .map((d) => mapAssociado(d.data(), 0))
      .sort((a, b) => b.pontos - a.pontos)
      .map((row, i) => ({ ...row, posicao: i + 1 }));
  }
}

/** Lista bruta com id do documento (uso no admin). */
export async function getAssociadosComId(): Promise<
  Array<RankEntry & { id: string }>
> {
  try {
    const snap = await getDocs(query(collection(db, COL_ASSOCIADOS), orderBy("pontos", "desc")));
    return snap.docs.map((d, i) => ({
      id: d.id,
      ...mapAssociado(d.data(), i + 1),
    }));
  } catch {
    const snap = await getDocs(collection(db, COL_ASSOCIADOS));
    return snap.docs
      .map((d) => ({ id: d.id, ...mapAssociado(d.data(), 0) }))
      .sort((a, b) => b.pontos - a.pontos)
      .map((row, i) => ({ ...row, posicao: i + 1 }));
  }
}

/* ── Escritas (admin autenticado; Security Rules reforçam) ─────────────── */

export type ProductInput = Omit<Product, "id">;

export async function createProduto(data: ProductInput, id?: string): Promise<string> {
  if (id) {
    await setDoc(doc(db, COL_PRODUTOS, id), data);
    return id;
  }
  const ref = await addDoc(collection(db, COL_PRODUTOS), data);
  return ref.id;
}

export async function updateProduto(id: string, data: Partial<ProductInput>): Promise<void> {
  await updateDoc(doc(db, COL_PRODUTOS, id), data);
}

export async function deleteProduto(id: string): Promise<void> {
  await deleteDoc(doc(db, COL_PRODUTOS, id));
}

export type EventInput = Omit<EventItem, "id">;

export async function createEvento(data: EventInput, id?: string): Promise<string> {
  if (id) {
    await setDoc(doc(db, COL_EVENTOS, id), data);
    return id;
  }
  const ref = await addDoc(collection(db, COL_EVENTOS), data);
  return ref.id;
}

export async function updateEvento(id: string, data: Partial<EventInput>): Promise<void> {
  await updateDoc(doc(db, COL_EVENTOS, id), data);
}

export async function deleteEvento(id: string): Promise<void> {
  await deleteDoc(doc(db, COL_EVENTOS, id));
}

export type AssociadoInput = {
  nome: string;
  pontos: number;
  extrato: RankEntry["extrato"];
};

export async function createAssociado(data: AssociadoInput): Promise<string> {
  const ref = await addDoc(collection(db, COL_ASSOCIADOS), data);
  return ref.id;
}

export async function updateAssociado(
  id: string,
  data: Partial<AssociadoInput>,
): Promise<void> {
  await updateDoc(doc(db, COL_ASSOCIADOS, id), data);
}

export async function deleteAssociado(id: string): Promise<void> {
  await deleteDoc(doc(db, COL_ASSOCIADOS, id));
}
