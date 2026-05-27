# ARCHITECTURE.md — DevWorkspace // Gerenciador de Projetos

## Visão geral

Dashboard web que escaneia os diretórios irmãos (`../`) e persiste tudo no MongoDB. Cada diretório raiz (`api`, `games`, `go`, `php`…) vira uma **Category**. Subpastas sem `.git` mas com subdiretórios são tratadas como **grupos** (ex: `games/phaser/`), e os filhos dessas subpastas viram **Projects**. Projetos diretos (com `.git` ou sem subpastas) são detectados automaticamente.

**Cards** são entradas manuais vinculadas a uma categoria — para links externos ou anotações sem pasta no filesystem.

---

## Stack

| Camada    | Tecnologia                               |
|---------- |----------------------------------------- |
| Runtime   | Node.js (LTS) — ESM (`type: module`)     |
| Framework | Express                                  |
| Banco     | MongoDB + Mongoose                       |
| Template  | Nunjucks                                 |
| CSS       | Bootstrap 5.3.8 + Geometric Professional |
| Ícones    | PNG locais em `public/assets/logos/`     |

---

## Variáveis de ambiente (`.env`)

| Variável           | Exemplo       | Descrição       |
|------------------- |-------------- |---------------- |
| `PORT`             | `3030`        | Porta           |
| `NODE_ENV`         | `development` | Ambiente        |
| `MONGODB_USER`     | `admin`       | Usuário MongoDB |
| `MONGODB_PASS`     | `senha`       | Senha MongoDB   |
| `MONGODB_HOST`     | `localhost`   | Host MongoDB    |
| `MONGODB_PORT`     | `27017`       | Porta MongoDB   |
| `MONGODB_DATABASE` | `my_projects` | Nome do banco   |

---

## Estrutura de diretórios

```
_panel/
├── .docs/
│   └── ARCHITECTURE.md
├── public/
│   └── assets/
│       ├── css/
│       │   └── style.css       ← Geometric Professional (tokens, cards, layout)
│       ├── js/
│       │   └── main.js         ← fetch PUT (projeto) e DELETE (card)
│       └── logos/              ← ícones PNG (php.png, golang.png…)
├── src/
│   ├── app.js                  ← Express: middlewares, rotas, filtros Nunjucks
│   ├── config/
│   │   ├── db.js               ← conexão Mongoose
│   │   └── index.js            ← env vars + paths (rootDir, siblingsDir…)
│   ├── models/
│   │   ├── Category.js
│   │   ├── Project.js
│   │   └── Card.js
│   ├── services/
│   │   ├── scanner.js          ← varredura do filesystem (detecção de grupos)
│   │   ├── git.js              ← git log -1 (branch, commit, autor, data)
│   │   └── docs.js             ← extrai resumo de .docs/README.md
│   ├── routes/
│   │   ├── index.js            ← GET /
│   │   ├── categories.js       ← GET /c/:slug, GET /c/:slug/:projectSlug
│   │   ├── projects.js         ← PUT /admin/projects/:id
│   │   └── admin.js            ← POST /admin/scan, CRUD /admin/cards
│   └── views/
│       ├── layouts/
│       │   └── base.njk
│       ├── pages/
│       │   ├── dashboard.njk
│       │   ├── category.njk
│       │   ├── project.njk
│       │   ├── 404.njk
│       │   └── admin/
│       │       └── cards.njk
│       └── partials/
│           ├── header.njk
│           ├── footer.njk
│           └── card.njk
├── .env-example
├── .gitignore
├── package.json                ← "type": "module"
└── server.js                   ← boot: conecta DB → scan → listen
```

---

## Schemas — MongoDB (Mongoose)

> Todos os schemas usam `{ timestamps: true }`.

### Category

```js
{
  name:        String (required, unique),
  slug:        String (required, unique),   // slug do nome da pasta
  icon:        String,                      // path local: /assets/logos/php.png
  description: String,
  order:       Number,
  isActive:    Boolean,
}
```

### Project

```js
{
  name:              String (required),
  slug:              String (unique),       // "<categorySlug>-<folderName>"
  category:          ObjectId → Category,
  fullPath:          String,                // caminho absoluto no filesystem
  group:             String,               // pasta intermediária (ex: "phaser")

  // Filesystem — atualizados a cada scan
  hasGit:            Boolean,
  hasDocs:           Boolean,
  folderCreatedAt:   Date,                 // stat.birthtime da pasta
  lastCommitDate:    Date,
  lastCommitMessage: String,
  lastCommitAuthor:  String,
  branch:            String,
  summary:           String,               // extraído de .docs/README.md
  docsStatus:        enum['ativo'…],

  // Editáveis pelo usuário — nunca sobrescritos pelo scanner
  userComment:       String,
  userStatus:        enum['ativo', 'pausado', 'concluído', 'arquivado'],
  tags:              [String],

  lastScannedAt:     Date,
  isActive:          Boolean,
  order:             Number,
}
```

### Card

```js
{
  title:       String (required),
  description: String,
  url:         String,
  icon:        String,
  color:       String,
  category:    ObjectId → Category,
  tags:        [String],
  order:       Number,
  isActive:    Boolean,
}
```

---

## Fluxo de dados

```
[Filesystem ../]
       │
       ▼
  scanner.js
  ├── topDir → upsert Category (com icon do ICON_MAP)
  └── subDir
       ├── tem .git ou sem subpastas → upsert Project (group: null)
       └── sem .git + tem subpastas → loop filhos → upsert Project (group: nomePasta)
       │
       ▼
   MongoDB
       │
       ▼
  routes → Nunjucks (SSR) / JSON (admin API)
```

---

## Rotas (Express)

> `/admin/*` registrado **antes** de `/c/:slug` para evitar colisão.

| Método | Rota                    | Descrição                         |
|------- |------------------------ |---------------------------------- |
| GET    | `/`                     | Dashboard                         |
| GET    | `/c/:slug`              | Projetos da categoria (agrupados) |
| GET    | `/c/:slug/:projectSlug` | Detalhe do projeto                |
| POST   | `/admin/scan`           | Dispara scanner                   |
| GET    | `/admin/cards`          | Lista cards manuais               |
| POST   | `/admin/cards`          | Cria card                         |
| PUT    | `/admin/cards/:id`      | Edita card (JSON)                 |
| DELETE | `/admin/cards/:id`      | Remove card (JSON)                |
| PUT    | `/admin/projects/:id`   | Edita userComment/userStatus/tags |

---

## Scanner — lógica de detecção

```
Para cada topDir em siblingsDir (excluindo _panel):
  → upsert Category

  Para cada subDir em topDir:
    se tem .git         → projeto direto (group: null)
    se tem subpastas    → pasta de grupo
       Para cada filho:
         → upsert Project (group: subDir.name)
    senão               → projeto direto (group: null)

  Projetos não encontrados → isActive: false
```

**Regras:**
- Scanner nunca sobrescreve `userComment`, `userStatus`, `tags`, `order`
- Ícone da categoria: atualizado se o slug consta no `ICON_MAP`; ignorado se não consta
- Projetos removidos do filesystem: soft delete (`isActive: false`)

---

## Ícones

Arquivos PNG em `public/assets/logos/`. Mapeados no `ICON_MAP` de `scanner.js`:

```js
const ICON_MAP = {
  php:        '/assets/logos/php.png',
  javascript: '/assets/logos/javascript.png',
  python:     '/assets/logos/python.png',
  rust:       '/assets/logos/rust.png',
  go:         '/assets/logos/golang.png',
  node:       '/assets/logos/node.png',
  react:      '/assets/logos/react.png',
  static:     '/assets/logos/html.png',
  api:        '/assets/logos/api.png',
  games:      '/assets/logos/games.png',
  mobile:     '/assets/logos/mobile.png',
};
```

Para adicionar: coloque o PNG em `public/assets/logos/`, adicione a entrada no mapa, escaneie.

Fontes de ícones: [Simple Icons](https://cdn.simpleicons.org) · [icon-icons.com](https://icon-icons.com)

---

## Convenções

- **ESM**: `import`/`export` em todo o projeto. Nunca `require()`.
- **Commits**: conventional commits (`feat:`, `fix:`, `docs:`, `chore:`).
- **CSS**: classes utilitárias do Bootstrap + design tokens em `style.css`.
- **Campos do usuário**: `userComment`, `userStatus`, `tags` nunca são sobrescritos pelo scanner.

---

## Fases de implementação

### Fase 1 — Fundação ✅
- [x] npm init, dependências, estrutura de pastas
- [x] Express + Nunjucks + Bootstrap
- [x] Conexão MongoDB + Mongoose
- [x] Models: Category, Project, Card
- [x] Layout base Nunjucks

### Fase 2 — Scanner ✅
- [x] `scanner.js` com detecção de grupos (2 níveis)
- [x] `git.js` — último commit, branch, autor
- [x] `docs.js` — resumo de `.docs/README.md`
- [x] `POST /admin/scan`
- [x] Scan automático no startup

### Fase 3 — Dashboard e visualização ✅
- [x] `GET /` — grid de categorias com ícone + contagem
- [x] `GET /c/:slug` — projetos agrupados por grupo
- [x] `GET /c/:slug/:projectSlug` — detalhe do projeto
- [x] Design system Geometric Professional
- [x] Ícones PNG por categoria

### Fase 4 — Admin e edição ✅
- [x] CRUD de cards manuais (`/admin/cards`)
- [x] Edição de `userComment`, `userStatus` via fetch PUT
- [x] Edição de `tags` via API (`PUT /admin/projects/:id`)
- [x] Ícone atualizado a cada scan via `ICON_MAP`

### Fase 5 — Polimento
- [ ] Edição de tags na página do projeto (UI)
- [ ] Edição de descrição e ordem das categorias
- [ ] Projetos inativos: página para ver e restaurar
- [ ] Paginação para categorias grandes
- [ ] Scan periódico automático (setInterval ou cron)
- [ ] Tratamento de erros (pastas sem permissão, `.git` corrompido)
