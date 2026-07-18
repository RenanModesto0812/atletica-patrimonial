/**
 * Migração one-shot: lê public/data/*.json e grava no Firestore.
 *
 * Pré-requisitos:
 * 1. .env preenchido com VITE_FIREBASE_* + MIGRATE_ADMIN_EMAIL + MIGRATE_ADMIN_PASSWORD
 * 2. Usuário admin criado no Authentication
 * 3. Documento admins/{uid} criado no Firestore
 * 4. Security Rules publicadas (leitura pública + escrita admin)
 *
 * Uso:
 *   npm run migrate:data
 */
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { config as loadEnv } from "dotenv";
import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import { getFirestore, doc, setDoc, collection, getDocs } from "firebase/firestore";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
loadEnv({ path: resolve(root, ".env") });

function required(name: string): string {
  const v = process.env[name];
  if (!v) {
    throw new Error(`Variável de ambiente ausente: ${name}`);
  }
  return v;
}

function readJson<T>(relativePath: string): T {
  const full = resolve(root, relativePath);
  return JSON.parse(readFileSync(full, "utf8")) as T;
}

async function main(): Promise<void> {
  const firebaseConfig = {
    apiKey: required("VITE_FIREBASE_API_KEY"),
    authDomain: required("VITE_FIREBASE_AUTH_DOMAIN"),
    projectId: required("VITE_FIREBASE_PROJECT_ID"),
    storageBucket: required("VITE_FIREBASE_STORAGE_BUCKET"),
    messagingSenderId: required("VITE_FIREBASE_MESSAGING_SENDER_ID"),
    appId: required("VITE_FIREBASE_APP_ID"),
  };

  const email = required("MIGRATE_ADMIN_EMAIL");
  const password = required("MIGRATE_ADMIN_PASSWORD");

  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);

  console.log("Autenticando como admin…");
  await signInWithEmailAndPassword(auth, email, password);
  console.log("OK:", auth.currentUser?.email);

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
    console.log("  + produto", id);
  }

  console.log(`Eventos: ${eventsData.events.length}`);
  for (const e of eventsData.events) {
    const { id, ...rest } = e;
    await setDoc(doc(db, "eventos", id), rest);
    console.log("  + evento", id);
  }

  // Associados: não usamos posicao fixa no doc; posição é calculada na leitura
  const existentes = await getDocs(collection(db, "associados"));
  if (!existentes.empty) {
    console.log(
      `Associados: coleção já tem ${existentes.size} doc(s). Pulando insert para evitar duplicatas.`,
    );
    console.log("  (Apague a coleção no Console se quiser reimportar do zero.)");
  } else {
    console.log(`Associados: ${rankingData.ranking.length}`);
    for (const r of rankingData.ranking) {
      const id = `assoc-${r.posicao}-${r.nome.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "")}`;
      await setDoc(doc(db, "associados", id), {
        nome: r.nome,
        pontos: r.pontos,
        extrato: r.extrato,
      });
      console.log("  + associado", id);
    }
  }

  console.log("\nMigração concluída.");
  console.log("Imagens locais (/img/...) continuam servidas pelo site estático.");
  console.log("Novos uploads do admin vão para o Firebase Storage.");
  process.exit(0);
}

main().catch((err) => {
  console.error("\nFalha na migração:", err);
  process.exit(1);
});
