import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../lib/firebase";
import { initNav } from "../lib/nav";
import {
  createAssociado,
  createProduto,
  deleteAssociado,
  deleteProduto,
  getAssociadosComId,
  getEventos,
  getProdutos,
  updateAssociado,
  updateEvento,
  updateProduto,
  type AssociadoInput,
  type ProductInput,
} from "../lib/firestore-data";
import {
  tryDeleteStorageUrl,
  uploadEventoImage,
  uploadProdutoImage,
} from "../lib/storage-upload";
import { formatBRL } from "../lib/format";
import type { EventItem, Product, RankEntry } from "../types";

initNav();

const loginView = document.querySelector<HTMLElement>("[data-login-view]");
const panelView = document.querySelector<HTMLElement>("[data-panel-view]");
const loginForm = document.querySelector<HTMLFormElement>("[data-login-form]");
const loginMsg = document.querySelector<HTMLElement>("[data-login-msg]");
const adminEmailEl = document.querySelector("[data-admin-email]");
const logoutBtn = document.querySelector("[data-logout]");

let products: Product[] = [];
let events: EventItem[] = [];
let associados: Array<RankEntry & { id: string }> = [];
let editingProductId: string | null = null;
let editingAssocId: string | null = null;

function showMsg(el: HTMLElement | null, text: string, kind: "ok" | "error" | "" = ""): void {
  if (!el) return;
  el.hidden = !text;
  el.textContent = text;
  el.classList.toggle("is-error", kind === "error");
  el.classList.toggle("is-ok", kind === "ok");
}

function friendlyAuthError(code: string): string {
  switch (code) {
    case "auth/invalid-email":
      return "E-mail inválido.";
    case "auth/user-disabled":
      return "Esta conta foi desativada.";
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "E-mail ou senha incorretos.";
    case "auth/too-many-requests":
      return "Muitas tentativas. Aguarde um momento e tente de novo.";
    default:
      return "Não foi possível entrar. Verifique os dados e tente novamente.";
  }
}

function parseTags(raw: string): string[] {
  return raw
    .split(/[,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function assertAdmin(user: User): Promise<boolean> {
  const snap = await getDoc(doc(db, "admins", user.uid));
  return snap.exists();
}

function setAuthUi(user: User | null, isAdmin: boolean): void {
  if (user && isAdmin) {
    if (loginView) loginView.hidden = true;
    if (panelView) panelView.hidden = false;
    if (adminEmailEl) adminEmailEl.textContent = user.email ?? user.uid;
    void loadAll();
  } else {
    if (loginView) loginView.hidden = false;
    if (panelView) panelView.hidden = true;
  }
}

/* ── Tabs ─────────────────────────────────────────────────────────────── */

function initTabs(): void {
  const tabs = document.querySelectorAll<HTMLButtonElement>("[data-tab]");
  const panels = document.querySelectorAll<HTMLElement>("[data-panel]");
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const name = tab.dataset.tab;
      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle("btn--primary", active);
        t.classList.toggle("btn--ghost", !active);
      });
      panels.forEach((p) => {
        p.hidden = p.dataset.panel !== name;
      });
    });
  });
}

/* ── Produtos ─────────────────────────────────────────────────────────── */

const produtosTbody = document.querySelector("[data-produtos-tbody]");
const produtoForm = document.querySelector<HTMLFormElement>("[data-produto-form]");
const produtoMsg = document.querySelector<HTMLElement>("[data-produto-msg]");
const produtoPreview = document.querySelector<HTMLImageElement>("[data-produto-preview]");
const produtoFormTitle = document.querySelector("[data-produto-form-title]");

function paintProdutos(): void {
  if (!produtosTbody) return;
  if (!products.length) {
    produtosTbody.innerHTML = `<tr><td colspan="6"><p class="muted">Nenhum produto cadastrado.</p></td></tr>`;
    return;
  }
  produtosTbody.innerHTML = products
    .map(
      (p) => `
    <tr>
      <td><img class="thumb" src="${p.imagem}" alt="" /></td>
      <td><strong>${p.nome}</strong><br /><span class="muted">${p.slug}</span></td>
      <td>${p.categoria}</td>
      <td>${formatBRL(p.preco)}</td>
      <td>${p.estoque ? "Sim" : "Não"}${p.destaque ? " · ★" : ""}</td>
      <td class="cluster">
        <button type="button" class="btn btn--sm btn--ghost" data-edit-produto="${p.id}">Editar</button>
        <button type="button" class="btn btn--sm btn--ghost" data-del-produto="${p.id}">Excluir</button>
      </td>
    </tr>`,
    )
    .join("");

  produtosTbody.querySelectorAll<HTMLButtonElement>("[data-edit-produto]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = products.find((x) => x.id === btn.dataset.editProduto);
      if (p) openProdutoForm(p);
    });
  });
  produtosTbody.querySelectorAll<HTMLButtonElement>("[data-del-produto]").forEach((btn) => {
    btn.addEventListener("click", () => {
      void onDeleteProduto(btn.dataset.delProduto ?? "");
    });
  });
}

function openProdutoForm(p?: Product): void {
  if (!produtoForm) return;
  produtoForm.hidden = false;
  editingProductId = p?.id ?? null;
  if (produtoFormTitle) {
    produtoFormTitle.textContent = p ? "Editar produto" : "Novo produto";
  }
  const set = (name: string, value: string | boolean): void => {
    const el = produtoForm.elements.namedItem(name);
    if (!el) return;
    if (el instanceof HTMLInputElement && el.type === "checkbox") {
      el.checked = Boolean(value);
    } else if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
      el.value = String(value);
    }
  };
  set("id", p?.id ?? "");
  set("nome", p?.nome ?? "");
  set("slug", p?.slug ?? "");
  set("categoria", p?.categoria ?? "");
  set("preco", p ? String(p.preco) : "");
  set("descricao", p?.descricao ?? "");
  set("cores", p?.cores.join(", ") ?? "");
  set("tamanhos", p?.tamanhos.join(", ") ?? "");
  set("estoque", p?.estoque ?? true);
  set("destaque", p?.destaque ?? false);
  const fileInput = produtoForm.elements.namedItem("imagemFile");
  if (fileInput instanceof HTMLInputElement) fileInput.value = "";
  if (produtoPreview) {
    if (p?.imagem) {
      produtoPreview.hidden = false;
      produtoPreview.src = p.imagem;
    } else {
      produtoPreview.hidden = true;
      produtoPreview.removeAttribute("src");
    }
  }
  showMsg(produtoMsg, "");
  produtoForm.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function closeProdutoForm(): void {
  if (!produtoForm) return;
  produtoForm.hidden = true;
  editingProductId = null;
  produtoForm.reset();
  showMsg(produtoMsg, "");
}

async function onDeleteProduto(id: string): Promise<void> {
  const p = products.find((x) => x.id === id);
  if (!p) return;
  if (!confirm(`Excluir o produto “${p.nome}”?`)) return;
  try {
    await deleteProduto(id);
    await tryDeleteStorageUrl(p.imagem);
    products = await getProdutos();
    paintProdutos();
  } catch (err) {
    console.error(err);
    alert("Não foi possível excluir o produto.");
  }
}

async function onSaveProduto(e: Event): Promise<void> {
  e.preventDefault();
  if (!produtoForm) return;
  const fd = new FormData(produtoForm);
  const nome = String(fd.get("nome") ?? "").trim();
  let slug = String(fd.get("slug") ?? "").trim() || slugify(nome);
  const categoria = String(fd.get("categoria") ?? "").trim();
  const preco = Number(fd.get("preco"));
  const descricao = String(fd.get("descricao") ?? "").trim();
  const cores = parseTags(String(fd.get("cores") ?? ""));
  const tamanhos = parseTags(String(fd.get("tamanhos") ?? ""));
  const estoque = (produtoForm.elements.namedItem("estoque") as HTMLInputElement).checked;
  const destaque = (produtoForm.elements.namedItem("destaque") as HTMLInputElement).checked;
  const fileInput = produtoForm.elements.namedItem("imagemFile") as HTMLInputElement;
  const file = fileInput.files?.[0];

  if (!nome || !categoria || !Number.isFinite(preco) || cores.length === 0 || tamanhos.length === 0) {
    showMsg(produtoMsg, "Preencha todos os campos obrigatórios.", "error");
    return;
  }

  showMsg(produtoMsg, "Salvando…");
  try {
    let imagem = products.find((p) => p.id === editingProductId)?.imagem ?? "";
    if (file) {
      imagem = await uploadProdutoImage(file);
    }
    if (!imagem) {
      showMsg(produtoMsg, "Envie uma imagem do produto.", "error");
      return;
    }

    const payload: ProductInput = {
      nome,
      slug,
      categoria,
      preco,
      descricao,
      cores,
      tamanhos,
      imagem,
      destaque,
      estoque,
    };

    if (editingProductId) {
      await updateProduto(editingProductId, payload);
    } else {
      await createProduto(payload, slug);
    }

    products = await getProdutos();
    paintProdutos();
    closeProdutoForm();
    showMsg(produtoMsg, "Produto salvo.", "ok");
  } catch (err) {
    console.error(err);
    showMsg(produtoMsg, "Falha ao salvar o produto. Tente de novo.", "error");
  }
}

/* ── Galeria ──────────────────────────────────────────────────────────── */

const galeriaSelect = document.querySelector<HTMLSelectElement>("[data-galeria-evento]");
const galeriaGrid = document.querySelector("[data-galeria-grid]");
const galeriaFiles = document.querySelector<HTMLInputElement>("[data-galeria-files]");
const galeriaMsg = document.querySelector<HTMLElement>("[data-galeria-msg]");

function paintGaleriaSelect(): void {
  if (!galeriaSelect) return;
  const current = galeriaSelect.value;
  galeriaSelect.innerHTML = events
    .map((e) => `<option value="${e.id}">${e.titulo} (${e.data})</option>`)
    .join("");
  if (current && events.some((e) => e.id === current)) {
    galeriaSelect.value = current;
  }
  paintGaleriaGrid();
}

function paintGaleriaGrid(): void {
  if (!galeriaGrid || !galeriaSelect) return;
  const ev = events.find((e) => e.id === galeriaSelect.value);
  if (!ev) {
    galeriaGrid.innerHTML = `<p class="muted">Selecione um evento.</p>`;
    return;
  }
  if (!ev.galeria.length) {
    galeriaGrid.innerHTML = `<p class="muted">Nenhuma foto neste evento.</p>`;
    return;
  }
  galeriaGrid.innerHTML = ev.galeria
    .map(
      (src, i) => `
    <div class="gal-admin-item">
      <img src="${src}" alt="Foto ${i + 1}" />
      <button type="button" class="btn btn--sm btn--ghost" data-rm-gal="${i}">Remover</button>
    </div>`,
    )
    .join("");

  galeriaGrid.querySelectorAll<HTMLButtonElement>("[data-rm-gal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      void onRemoveGaleriaFoto(ev.id, Number(btn.dataset.rmGal));
    });
  });
}

async function onRemoveGaleriaFoto(eventoId: string, index: number): Promise<void> {
  const ev = events.find((e) => e.id === eventoId);
  if (!ev) return;
  if (!confirm("Remover esta foto da galeria?")) return;
  const url = ev.galeria[index];
  const next = ev.galeria.filter((_, i) => i !== index);
  try {
    await updateEvento(eventoId, { galeria: next });
    await tryDeleteStorageUrl(url);
    events = await getEventos();
    paintGaleriaSelect();
    showMsg(galeriaMsg, "Foto removida.", "ok");
  } catch (err) {
    console.error(err);
    showMsg(galeriaMsg, "Não foi possível remover a foto.", "error");
  }
}

async function onUploadGaleria(): Promise<void> {
  if (!galeriaSelect || !galeriaFiles) return;
  const eventoId = galeriaSelect.value;
  const files = galeriaFiles.files;
  if (!eventoId || !files?.length) {
    showMsg(galeriaMsg, "Escolha o evento e ao menos uma imagem.", "error");
    return;
  }
  const ev = events.find((e) => e.id === eventoId);
  if (!ev) return;

  showMsg(galeriaMsg, "Enviando…");
  try {
    const urls: string[] = [];
    for (const file of Array.from(files)) {
      urls.push(await uploadEventoImage(eventoId, file));
    }
    await updateEvento(eventoId, { galeria: [...ev.galeria, ...urls] });
    galeriaFiles.value = "";
    events = await getEventos();
    paintGaleriaSelect();
    showMsg(galeriaMsg, `${urls.length} foto(s) adicionada(s).`, "ok");
  } catch (err) {
    console.error(err);
    showMsg(galeriaMsg, "Falha no upload. Verifique permissões e tente de novo.", "error");
  }
}

/* ── Associados ───────────────────────────────────────────────────────── */

const assocTbody = document.querySelector("[data-assoc-tbody]");
const assocForm = document.querySelector<HTMLFormElement>("[data-assoc-form]");
const assocMsg = document.querySelector<HTMLElement>("[data-assoc-msg]");
const assocFormTitle = document.querySelector("[data-assoc-form-title]");
const extratoList = document.querySelector("[data-extrato-list]");

function paintAssociados(): void {
  if (!assocTbody) return;
  if (!associados.length) {
    assocTbody.innerHTML = `<tr><td colspan="4"><p class="muted">Nenhum associado no ranking.</p></td></tr>`;
    return;
  }
  assocTbody.innerHTML = associados
    .map(
      (a) => `
    <tr>
      <td>${String(a.posicao).padStart(2, "0")}</td>
      <td>${a.nome}</td>
      <td>${a.pontos}</td>
      <td class="cluster">
        <button type="button" class="btn btn--sm btn--ghost" data-edit-assoc="${a.id}">Editar</button>
        <button type="button" class="btn btn--sm btn--ghost" data-del-assoc="${a.id}">Excluir</button>
      </td>
    </tr>`,
    )
    .join("");

  assocTbody.querySelectorAll<HTMLButtonElement>("[data-edit-assoc]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const a = associados.find((x) => x.id === btn.dataset.editAssoc);
      if (a) openAssocForm(a);
    });
  });
  assocTbody.querySelectorAll<HTMLButtonElement>("[data-del-assoc]").forEach((btn) => {
    btn.addEventListener("click", () => {
      void onDeleteAssoc(btn.dataset.delAssoc ?? "");
    });
  });
}

function renderExtratoRows(rows: RankEntry["extrato"]): void {
  if (!extratoList) return;
  if (!rows.length) rows = [{ motivo: "", pontos: 0 }];
  extratoList.innerHTML = rows
    .map(
      (r, i) => `
    <div class="extrato-row">
      <input class="campo__controle" data-ex-motivo name="ex-motivo-${i}" placeholder="Motivo" value="${r.motivo.replace(/"/g, "&quot;")}" />
      <input class="campo__controle" data-ex-pontos name="ex-pontos-${i}" type="number" step="1" value="${r.pontos}" />
      <button type="button" class="btn btn--sm btn--ghost" data-ex-rm="${i}" aria-label="Remover linha">✕</button>
    </div>`,
    )
    .join("");

  extratoList.querySelectorAll<HTMLButtonElement>("[data-ex-rm]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const current = readExtratoFromDom();
      const idx = Number(btn.dataset.exRm);
      current.splice(idx, 1);
      renderExtratoRows(current.length ? current : [{ motivo: "", pontos: 0 }]);
    });
  });
}

function readExtratoFromDom(): RankEntry["extrato"] {
  if (!extratoList) return [];
  const rows = extratoList.querySelectorAll(".extrato-row");
  const out: RankEntry["extrato"] = [];
  rows.forEach((row) => {
    const motivo = row.querySelector<HTMLInputElement>("[data-ex-motivo]")?.value.trim() ?? "";
    const pontos = Number(row.querySelector<HTMLInputElement>("[data-ex-pontos]")?.value ?? 0);
    if (motivo || pontos) out.push({ motivo, pontos });
  });
  return out;
}

function openAssocForm(a?: RankEntry & { id: string }): void {
  if (!assocForm) return;
  assocForm.hidden = false;
  editingAssocId = a?.id ?? null;
  if (assocFormTitle) {
    assocFormTitle.textContent = a ? "Editar associado" : "Novo associado";
  }
  const nome = assocForm.elements.namedItem("nome");
  const pontos = assocForm.elements.namedItem("pontos");
  const id = assocForm.elements.namedItem("id");
  if (id instanceof HTMLInputElement) id.value = a?.id ?? "";
  if (nome instanceof HTMLInputElement) nome.value = a?.nome ?? "";
  if (pontos instanceof HTMLInputElement) pontos.value = a ? String(a.pontos) : "0";
  renderExtratoRows(a?.extrato ?? []);
  showMsg(assocMsg, "");
  assocForm.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function closeAssocForm(): void {
  if (!assocForm) return;
  assocForm.hidden = true;
  editingAssocId = null;
  assocForm.reset();
  renderExtratoRows([]);
  showMsg(assocMsg, "");
}

async function onDeleteAssoc(id: string): Promise<void> {
  const a = associados.find((x) => x.id === id);
  if (!a) return;
  if (!confirm(`Excluir “${a.nome}” do ranking?`)) return;
  try {
    await deleteAssociado(id);
    associados = await getAssociadosComId();
    paintAssociados();
  } catch (err) {
    console.error(err);
    alert("Não foi possível excluir o associado.");
  }
}

async function onSaveAssoc(e: Event): Promise<void> {
  e.preventDefault();
  if (!assocForm) return;
  const fd = new FormData(assocForm);
  const nome = String(fd.get("nome") ?? "").trim();
  const pontos = Number(fd.get("pontos"));
  const extrato = readExtratoFromDom();

  if (!nome || !Number.isFinite(pontos)) {
    showMsg(assocMsg, "Informe nome e pontos.", "error");
    return;
  }

  const payload: AssociadoInput = { nome, pontos, extrato };
  showMsg(assocMsg, "Salvando…");
  try {
    if (editingAssocId) {
      await updateAssociado(editingAssocId, payload);
    } else {
      await createAssociado(payload);
    }
    associados = await getAssociadosComId();
    paintAssociados();
    closeAssocForm();
    showMsg(assocMsg, "Associado salvo.", "ok");
  } catch (err) {
    console.error(err);
    showMsg(assocMsg, "Falha ao salvar o associado.", "error");
  }
}

/* ── Load & wire ──────────────────────────────────────────────────────── */

async function loadAll(): Promise<void> {
  try {
    [products, events, associados] = await Promise.all([
      getProdutos(),
      getEventos(),
      getAssociadosComId(),
    ]);
    paintProdutos();
    paintGaleriaSelect();
    paintAssociados();
  } catch (err) {
    console.error(err);
    if (produtosTbody) {
      produtosTbody.innerHTML = `<tr><td colspan="6"><p class="state-msg">Erro ao carregar dados do Firebase.</p></td></tr>`;
    }
  }
}

function wireUi(): void {
  initTabs();

  loginForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(loginForm);
    const email = String(fd.get("email") ?? "").trim();
    const password = String(fd.get("password") ?? "");
    showMsg(loginMsg, "Entrando…");
    void signInWithEmailAndPassword(auth, email, password)
      .then(async (cred) => {
        const ok = await assertAdmin(cred.user);
        if (!ok) {
          await signOut(auth);
          showMsg(
            loginMsg,
            "Esta conta não tem permissão de administrador. Peça à diretoria para cadastrar seu UID em admins.",
            "error",
          );
          return;
        }
        showMsg(loginMsg, "");
      })
      .catch((err: { code?: string }) => {
        showMsg(loginMsg, friendlyAuthError(err.code ?? ""), "error");
      });
  });

  logoutBtn?.addEventListener("click", () => {
    void signOut(auth);
  });

  document.querySelector("[data-produto-novo]")?.addEventListener("click", () => openProdutoForm());
  document.querySelector("[data-produto-cancel]")?.addEventListener("click", () => closeProdutoForm());
  produtoForm?.addEventListener("submit", (e) => {
    void onSaveProduto(e);
  });

  // auto-slug ao digitar nome (só se slug vazio ou novo)
  const nomeInput = produtoForm?.elements.namedItem("nome");
  const slugInput = produtoForm?.elements.namedItem("slug");
  if (nomeInput instanceof HTMLInputElement && slugInput instanceof HTMLInputElement) {
    nomeInput.addEventListener("input", () => {
      if (!editingProductId || !slugInput.value) {
        slugInput.value = slugify(nomeInput.value);
      }
    });
  }

  galeriaSelect?.addEventListener("change", () => paintGaleriaGrid());
  document.querySelector("[data-galeria-upload]")?.addEventListener("click", () => {
    void onUploadGaleria();
  });

  document.querySelector("[data-assoc-novo]")?.addEventListener("click", () => openAssocForm());
  document.querySelector("[data-assoc-cancel]")?.addEventListener("click", () => closeAssocForm());
  document.querySelector("[data-extrato-add]")?.addEventListener("click", () => {
    const rows = readExtratoFromDom();
    rows.push({ motivo: "", pontos: 0 });
    renderExtratoRows(rows);
  });
  assocForm?.addEventListener("submit", (e) => {
    void onSaveAssoc(e);
  });
}

wireUi();

onAuthStateChanged(auth, (user) => {
  if (!user) {
    setAuthUi(null, false);
    return;
  }
  void assertAdmin(user)
    .then((ok) => {
      if (!ok) {
        void signOut(auth);
        showMsg(
          loginMsg,
          "Conta sem perfil de administrador (coleção admins).",
          "error",
        );
        setAuthUi(null, false);
        return;
      }
      setAuthUi(user, true);
    })
    .catch((err) => {
      console.error(err);
      setAuthUi(null, false);
    });
});
