/**
 * Migração sem Auth (rules temporariamente abertas).
 * Uso único: npm run migrate:data:open
 */
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { config as loadEnv } from "dotenv";
import { initializeApp } from "firebase/app";
import { getFirestore, doc, setDoc, collection, getDocs } from "firebase/firestore";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
loadEnv({ path: resolve(root, ".env") });

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Ausente: ${name}`);
  return v;
}

function readJson<T>(relativePath: string): T {
  return JSON.parse(readFileSync(resolve(root, relativePath), "utf8")) as T;
}

async function main(): Promise<void> {
  const app = initializeApp({
    apiKey: required("VITE_FIREBASE_API_KEY"),
    authDomain: required("VITE_FIREBASE_AUTH_DOMAIN"),
    projectId: required("VITE_FIREBASE_PROJECT_ID"),
    storageBucket: required("VITE_FIREBASE_STORAGE_BUCKET"),
    messagingSenderId: required("VITE_FIREBASE_MESSAGING_SENDER_ID"),
    appId: required("VITE_FIREBASE_APP_ID"),
  });
  const db = getFirestore(app);

  const productsData = readJson<{
    products: Array<Record<string, unknown> & { id: string }>;
  }>("public/data/products.json");
  const eventsData = readJson<{
    events: Array<Record<string, unknown> & { id: string }>;
  }>("public/data/events.json");
  const rankingData = readJson<{
    ranking: Array<{
      posicao: number;
      nome: string;
      pontos: number;
      extrato: Array<{ motivo: string; pontos: number }>;
    }>;
  }>("public/data/ranking.json");

  console.log(`Produtos: ${productsData.products.length}`);
  for (const p of productsData.products) {
    const { id, ...rest } = p;
    await setDoc(doc(db, "produtos", id), rest);
    console.log("  +", id);
  }

  console.log(`Eventos: ${eventsData.events.length}`);
  for (const e of eventsData.events) {
    const { id, ...rest } = e;
    await setDoc(doc(db, "eventos", id), rest);
    console.log("  +", id);
  }

  const existentes = await getDocs(collection(db, "associados"));
  if (!existentes.empty) {
    console.log(`Associados já existem (${existentes.size}). Pulando.`);
  } else {
    console.log(`Associados: ${rankingData.ranking.length}`);
    for (const r of rankingData.ranking) {
      const id = `assoc-${r.posicao}-${r.nome
        .toLowerCase()
        .replace(/\s+/g, "-")
        .replace(/[^a-z0-9-]/g, "")}`;
      await setDoc(doc(db, "associados", id), {
        nome: r.nome,
        pontos: r.pontos,
        extrato: r.extrato,
      });
      console.log("  +", id);
    }
  }

  console.log("\nMigração OK.");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
