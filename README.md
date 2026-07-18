# Atlética Patrimonial — Site oficial

Site estático da Atlética de Ciências Contábeis da UFMT (Cuiabá-MT).

## Stack

HTML5 multi-página · CSS (tokens) · TypeScript + Vite · **Firebase** (Auth + Firestore + Storage) · deploy estático na Vercel.

Dados dinâmicos (produtos, eventos/galeria, associados) vêm do **Cloud Firestore**.  
`site-config.json`, `staff.json` e `testimonials.json` continuam estáticos em `/public/data`.

## Desenvolvimento local

```bash
npm install
cp .env.example .env   # preencha as chaves do Firebase
npm run dev
```

Abra: [http://localhost:5173](http://localhost:5173)

| Script | Descrição |
|--------|-----------|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção → pasta `dist/` |
| `npm run preview` | Preview do build local |
| `npm run typecheck` | Checagem TypeScript |
| `npm run migrate:data` | Sobe JSONs de `public/data` para o Firestore (uma vez) |

---

## Painel administrativo

URL: **`/admin.html`** (não indexado por buscadores).

### O que o painel faz

- Login / logout com e-mail e senha (Firebase Authentication)
- **Produtos** — CRUD da loja (nome, categoria, preço, cores, tamanhos, estoque, destaque, foto no Storage)
- **Galeria** — escolhe um evento e adiciona/remove fotos do array `galeria`
- **Associados** — ranking com nome, pontos e extrato; posição recalculada no client por pontos (desc)

Não há cadastro público de admins na interface.

### Configurar o Firebase (console)

1. Acesse [Firebase Console](https://console.firebase.google.com/) e crie um projeto (ou use um existente).
2. **Authentication** → *Sign-in method* → ative **E-mail/senha**.
3. **Firestore Database** → crie o banco (modo produção). Publique as regras de `firestore.rules`.
4. **Storage** → ative. Publique as regras de `storage.rules`.
5. **Project settings** → *Your apps* → adicione um app **Web** e copie o objeto de config.

### Variáveis de ambiente (local)

Crie `.env` na raiz (não vai para o Git — já está no `.gitignore`):

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...

# só para npm run migrate:data
MIGRATE_ADMIN_EMAIL=seu-admin@email.com
MIGRATE_ADMIN_PASSWORD=sua-senha
```

Referência sem valores: `.env.example`.

### Variáveis na Vercel

No projeto da Vercel → **Settings → Environment Variables**, cadastre as mesmas chaves `VITE_FIREBASE_*` para **Production** e **Preview**.  
Faça um **redeploy** depois de salvar (as variáveis entram no build do Vite).

Não coloque `MIGRATE_ADMIN_*` na Vercel — só no `.env` local.

### Criar o primeiro administrador

1. **Authentication → Users → Add user** — defina e-mail e senha.
2. Copie o **UID** do usuário.
3. No **Firestore**, crie a coleção `admins` e o documento com ID = **UID**, campos por exemplo:

```json
{
  "email": "diretor@exemplo.com",
  "nome": "Diretoria",
  "criadoEm": "2026-07-17"
}
```

4. Acesse `/admin.html` e entre com esse e-mail/senha.

Sem o documento em `admins/{uid}`, o login é rejeitado no client e as **Security Rules** bloqueiam escrita.

### Publicar Security Rules

Com a CLI do Firebase (`firebase login` + `firebase use <projectId>`):

```bash
firebase deploy --only firestore:rules,storage
```

Ou cole manualmente o conteúdo de `firestore.rules` e `storage.rules` no console.

### Resumo das regras

| Recurso | Leitura | Escrita |
|---------|---------|---------|
| `produtos`, `eventos`, `associados` | Pública | Só se autenticado **e** existir `admins/{uid}` |
| `admins` | Próprio admin | Bloqueada no client (só Console) |
| Storage `produtos/*`, `eventos/{id}/*` | Pública | Só admin (+ imagem &lt; 8 MB) |

### Migrar os JSONs atuais para o Firestore

Com o admin já criado e as regras publicadas:

```bash
npm run migrate:data
```

Isso grava:

- `public/data/products.json` → coleção **`produtos`**
- `public/data/events.json` → coleção **`eventos`** (inclui `galeria`)
- `public/data/ranking.json` → coleção **`associados`** (sem campo `posicao` fixo)

Imagens que já estão em `/img/...` continuam no site estático. Novos uploads do admin vão para o **Storage** (`produtos/` e `eventos/{eventoId}/`).

### Posição no ranking

A posição **não** fica travada no documento. Em `getAssociados()` os docs são ordenados por `pontos` desc e `posicao = índice + 1`. Assim, ao editar pontos, o ranking reordena sozinho.

---

## Deploy na Vercel

O projeto inclui `vercel.json` com:

- **Framework:** Vite  
- **Build:** `npm run build`  
- **Output:** `dist`  
- **Node:** ≥ 20  

### Opção A — Importar repositório GitHub

1. Envie o código (sem `node_modules` / `dist` / `.env`).
2. Em [vercel.com/new](https://vercel.com/new), importe o repositório.
3. Configure as env vars `VITE_FIREBASE_*`.
4. Deploy.

### Opção B — CLI

```bash
npm i -g vercel
cd atletica-patrimonial
vercel
vercel --prod
```

### Validar antes de publicar

```bash
npm run build
npm run preview
```

Confirme que `dist/admin.html` foi gerado junto com as demais páginas.

---

## Estrutura

```
├── index.html, loja.html, admin.html, …   # páginas
├── public/
│   ├── data/          # JSON estáticos (config, staff, testimonials + seed)
│   ├── img/
│   └── js/            # legado (home SPA migrou para src/ts)
├── src/
│   ├── css/
│   └── ts/
│       ├── lib/
│       │   ├── firebase.ts         # init Auth / Firestore / Storage
│       │   ├── firestore-data.ts   # leitura/escrita tipada
│       │   └── storage-upload.ts
│       └── pages/
│           ├── admin.ts
│           ├── loja.ts
│           ├── index-spa.ts
│           └── …
├── scripts/migrar-dados.ts
├── firestore.rules
├── storage.rules
├── firebase.json
├── .env.example
├── vite.config.ts
└── package.json
```

## Notas

- Pedidos da loja saem por **WhatsApp + Pix** (sem backend de pagamento).
- O visitante comum só **lê** dados; escrita exige admin autenticado (regras no servidor).
- `staff.json`, `testimonials.json` e `site-config.json` **não** migraram nesta fase.
