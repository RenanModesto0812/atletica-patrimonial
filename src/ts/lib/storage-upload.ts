import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytes,
} from "firebase/storage";
import { storage } from "./firebase";

function sanitizeName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .toLowerCase();
}

function uniqueName(file: File): string {
  const base = sanitizeName(file.name || "arquivo");
  const stamp = Date.now().toString(36);
  return `${stamp}-${base}`;
}

/** Upload de imagem de produto → `produtos/{arquivo}` */
export async function uploadProdutoImage(file: File): Promise<string> {
  const path = `produtos/${uniqueName(file)}`;
  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, file, { contentType: file.type || "image/jpeg" });
  return getDownloadURL(storageRef);
}

/** Upload de foto de galeria → `eventos/{eventoId}/{arquivo}` */
export async function uploadEventoImage(eventoId: string, file: File): Promise<string> {
  const path = `eventos/${eventoId}/${uniqueName(file)}`;
  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, file, { contentType: file.type || "image/jpeg" });
  return getDownloadURL(storageRef);
}

/**
 * Tenta remover um arquivo do Storage a partir da URL pública.
 * Falhas são ignoradas (URL antiga, imagem local `/img/...`, etc.).
 */
export async function tryDeleteStorageUrl(url: string): Promise<void> {
  if (!url || url.startsWith("/") || !url.includes("firebasestorage")) return;
  try {
    // modular SDK: ref(storage, httpsUrl) resolve a referência
    const storageRef = ref(storage, url);
    await deleteObject(storageRef);
  } catch {
    /* ignore */
  }
}
