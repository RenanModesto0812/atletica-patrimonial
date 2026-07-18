/**
 * Carrega produtos/eventos/associados do Firestore com fallback para JSON estático.
 * Assim a home nunca fica “vazia” se o Firebase falhar ou estiver offline.
 */
import { fetchJson } from "./fetch-data";
import { getAssociados, getEventos, getProdutos } from "./firestore-data";
import type { EventItem, Product, RankEntry } from "../types";

export async function loadProdutos(): Promise<Product[]> {
  try {
    const list = await getProdutos();
    if (list.length > 0) return list;
  } catch (err) {
    console.warn("[data] Firestore produtos indisponível, usando JSON.", err);
  }
  try {
    const data = await fetchJson<{ products: Product[] }>("/data/products.json");
    return data.products ?? [];
  } catch {
    return [];
  }
}

export async function loadEventos(): Promise<EventItem[]> {
  try {
    const list = await getEventos();
    if (list.length > 0) return list;
  } catch (err) {
    console.warn("[data] Firestore eventos indisponível, usando JSON.", err);
  }
  try {
    const data = await fetchJson<{ events: EventItem[] }>("/data/events.json");
    return data.events ?? [];
  } catch {
    return [];
  }
}

export async function loadAssociados(): Promise<RankEntry[]> {
  try {
    const list = await getAssociados();
    if (list.length > 0) return list;
  } catch (err) {
    console.warn("[data] Firestore associados indisponível, usando JSON.", err);
  }
  try {
    const data = await fetchJson<{ ranking: RankEntry[] }>("/data/ranking.json");
    return data.ranking ?? [];
  } catch {
    return [];
  }
}
