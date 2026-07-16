# Atlética Patrimonial — Site oficial

Site estático da Atlética de Ciências Contábeis da UFMT (Cuiabá-MT).

## Stack

HTML5 multi-página · CSS (tokens) · TypeScript + Vite · JSON em `/public/data` · deploy estático na Vercel.

## Desenvolvimento local

```bash
npm install
npm run dev
```

Abra: [http://localhost:5173](http://localhost:5173)

| Script | Descrição |
|--------|-----------|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção → pasta `dist/` |
| `npm run preview` | Preview do build local |
| `npm run typecheck` | Checagem TypeScript |

## Deploy na Vercel

O projeto já inclui `vercel.json` com:

- **Framework:** Vite  
- **Build:** `npm run build`  
- **Output:** `dist`  
- **Node:** ≥ 20 (campo `engines` no `package.json`)

### Opção A — Importar repositório GitHub

1. Crie um repositório e envie esta pasta (sem `node_modules` / `dist`).
2. Em [vercel.com/new](https://vercel.com/new), importe o repositório.
3. A Vercel detecta Vite automaticamente; confirme:
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. Deploy.

### Opção B — CLI

```bash
npm i -g vercel
cd atletica-patrimonial   # ou o caminho desta pasta
vercel
```

Produção:

```bash
vercel --prod
```

### Validar antes de publicar

```bash
npm run build
npm run preview
```

Se o build passar, o deploy na Vercel deve passar também.

## Estrutura

```
├── index.html, loja.html, eventos.html, …   # páginas
├── public/
│   ├── data/          # JSON servido em /data/*
│   ├── img/           # logos, produtos, gestão
│   └── js/            # app da home (página única)
├── src/
│   ├── css/           # design system
│   └── ts/            # TypeScript (loja, nav, etc.)
├── vite.config.ts
├── vercel.json
└── package.json
```

## Notas

- Dados editáveis: `public/data/*.json` (e espelho em `data/` para referência).
- A home (`index.html`) é single-page com âncoras; as demais páginas usam o bundle TypeScript.
- Pedidos da loja saem por WhatsApp + Pix (sem backend).
