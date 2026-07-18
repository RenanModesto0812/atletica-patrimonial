import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { auth, db } from "./firebase";

export type UserProfile = {
  uid: string;
  nome: string;
  email: string;
  telefone: string;
  criadoEm: string;
};

const COL = "usuarios";

export function waitForUser(): Promise<User | null> {
  return new Promise((resolve) => {
    const unsub = onAuthStateChanged(auth, (user) => {
      unsub();
      resolve(user);
    });
  });
}

export function getCurrentUser(): User | null {
  return auth.currentUser;
}

export function onUserChanged(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

export async function loginEmail(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

export async function registerCustomer(input: {
  nome: string;
  email: string;
  telefone: string;
  password: string;
}): Promise<User> {
  const cred = await createUserWithEmailAndPassword(auth, input.email, input.password);
  await updateProfile(cred.user, { displayName: input.nome });
  const profile: UserProfile = {
    uid: cred.user.uid,
    nome: input.nome.trim(),
    email: input.email.trim().toLowerCase(),
    telefone: input.telefone.trim(),
    criadoEm: new Date().toISOString(),
  };
  await setDoc(doc(db, COL, cred.user.uid), profile);
  return cred.user;
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(doc(db, COL, uid));
  if (!snap.exists()) return null;
  const data = snap.data();
  return {
    uid,
    nome: String(data.nome ?? ""),
    email: String(data.email ?? ""),
    telefone: String(data.telefone ?? ""),
    criadoEm: String(data.criadoEm ?? ""),
  };
}

export async function updateUserProfile(
  uid: string,
  data: Partial<Pick<UserProfile, "nome" | "telefone">>,
): Promise<void> {
  await updateDoc(doc(db, COL, uid), data);
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}

export function friendlyAuthError(code: string): string {
  switch (code) {
    case "auth/email-already-in-use":
      return "Este e-mail já está cadastrado. Tente entrar.";
    case "auth/invalid-email":
      return "E-mail inválido.";
    case "auth/weak-password":
      return "A senha precisa ter pelo menos 6 caracteres.";
    case "auth/user-disabled":
      return "Esta conta foi desativada.";
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "E-mail ou senha incorretos.";
    case "auth/too-many-requests":
      return "Muitas tentativas. Aguarde um momento.";
    case "auth/network-request-failed":
      return "Sem conexão. Verifique a internet.";
    case "auth/configuration-not-found":
      return "Login ainda não está ativo no Firebase. Ative Authentication (e-mail/senha) no console.";
    default:
      return "Não foi possível concluir. Tente de novo.";
  }
}

/** URL da página de conta, com retorno opcional após login. */
export function contaUrl(next?: string, tab?: "login" | "cadastro"): string {
  const params = new URLSearchParams();
  if (next) params.set("next", next);
  if (tab) params.set("tab", tab);
  const q = params.toString();
  return q ? `./conta.html?${q}` : "./conta.html";
}

export function redirectToLogin(nextPath?: string): void {
  const next = nextPath ?? `${location.pathname}${location.search}${location.hash}`;
  const normalized = next.startsWith("/") || next.startsWith("./") ? next : `./${next}`;
  location.href = contaUrl(normalized);
}
