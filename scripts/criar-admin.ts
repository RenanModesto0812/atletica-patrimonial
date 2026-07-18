/**
 * Após ativar Authentication no console (Get started + Email/senha),
 * rode: npx tsx scripts/criar-admin.ts
 *
 * Cria o usuário admin e o documento admins/{uid}.
 */
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { config as loadEnv } from "dotenv";
import { initializeApp } from "firebase/app";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from "firebase/auth";
import { getFirestore, doc, setDoc } from "firebase/firestore";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
loadEnv({ path: resolve(root, ".env") });

const email = process.env.MIGRATE_ADMIN_EMAIL ?? "admin@patrimoniaufmt.com.br";
const password = process.env.MIGRATE_ADMIN_PASSWORD ?? "PatrimonialAdmin2026!";

async function main(): Promise<void> {
  const app = initializeApp({
    apiKey: process.env.VITE_FIREBASE_API_KEY!,
    authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN!,
    projectId: process.env.VITE_FIREBASE_PROJECT_ID!,
    storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET!,
    messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID!,
    appId: process.env.VITE_FIREBASE_APP_ID!,
  });
  const auth = getAuth(app);
  const db = getFirestore(app);

  let user;
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    user = cred.user;
    console.log("Usuário criado:", user.uid);
  } catch (err: unknown) {
    const code = (err as { code?: string }).code;
    if (code === "auth/email-already-in-use") {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      user = cred.user;
      console.log("Usuário já existia, logado:", user.uid);
    } else {
      throw err;
    }
  }

  // Rules bloqueiam escrita em admins pelo client — abrimos via API REST com token do user?
  // Na prática o doc admins precisa ser criado no Console OU com rules abertas temporariamente.
  // Tentamos; se falhar, instruímos.
  try {
    await setDoc(doc(db, "admins", user.uid), {
      email,
      nome: "Diretoria",
      criadoEm: new Date().toISOString().slice(0, 10),
    });
    console.log("Documento admins/" + user.uid + " criado.");
  } catch (e) {
    console.error("Não foi possível criar admins/{uid} pelas rules (esperado).");
    console.error("Crie manualmente no Firestore Console:");
    console.error(`  Coleção: admins`);
    console.error(`  Doc ID:  ${user.uid}`);
    console.error(`  Campos:  email="${email}", nome="Diretoria", criadoEm="2026-07-18"`);
  }

  console.log("\nLogin admin:");
  console.log("  URL:   /admin.html");
  console.log("  Email:", email);
  console.log("  Senha:", password);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  console.error(
    "\nSe der CONFIGURATION_NOT_FOUND: abra o Firebase Console → Authentication → Get started → ative Email/senha.",
  );
  process.exit(1);
});
