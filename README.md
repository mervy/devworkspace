# DevWorkspace // Gerenciador de Projetos
### Projeto iniciado em: **domingo, 24 de maio de 2026, 10:54:18**

Dashboard web para gerenciamento e visualização de todos os projetos do monorepo.

## Stack

| Camada    | Tecnologia                                    |
|---------- |---------------------------------------------- |
| Runtime   | Node.js (LTS) — ESM (`"type": "module"`)      |
| Framework | Express                                       |
| Banco     | MongoDB + Mongoose                            |
| Template  | Nunjucks                                      |
| CSS       | Bootstrap 5.3.8 + Geometric Professional      |

## Instalação

```bash
npm install
```

Crie o arquivo `.env` na raiz do projeto (use `.env-example` como referência):

```env
PORT=3030
NODE_ENV=development

MONGODB_USER=admin
MONGODB_PASS=sua_senha
MONGODB_HOST=localhost
MONGODB_PORT=27017
MONGODB_DATABASE=my_projects
```

## Executar

```bash
npm run dev      # desenvolvimento (node --watch)
npm start        # produção
```

Acesse: `http://localhost:3030`

## Como os dados são gerados

**O banco é populado automaticamente** — nenhuma configuração manual é necessária.

Ao iniciar, o **scanner** varre os diretórios irmãos (`../`) e:

1. Cada diretório raiz (`api`, `go`, `php`, `rust`…) vira uma **Categoria**.
2. Subpastas sem `.git` mas com subdiretórios são tratadas como **grupos** (ex: `games/phaser/`).
3. Cada projeto tem: último commit, branch, data de criação, resumo da `.docs` e status.
4. Pastas removidas ficam com `isActive: false` — dados preservados (soft delete).

Para re-escanear: clique em **Escanear** no menu ou `POST /admin/scan`.

## Ícones

Logos das linguagens ficam em `public/assets/logos/`. O scanner mapeia o slug da categoria ao arquivo automaticamente. Para adicionar um novo ícone:

1. Coloque o arquivo em `public/assets/logos/nome.png`
2. Adicione a entrada no `ICON_MAP` de `src/services/scanner.js`
3. Escaneie — o ícone é gravado na categoria

Ícones disponíveis: `api`, `games`, `golang`, `html`, `javascript`, `mobile`, `node`, `php`, `python`, `react`, `rust`

Fontes de ícones: [Simple Icons](https://cdn.simpleicons.org) · [icon-icons.com](https://icon-icons.com)

## Rotas

| Método | Rota                    | Descrição                        |
|------- |------------------------ |--------------------------------- |
| GET    | `/`                     | Dashboard com grid de categorias |
| GET    | `/c/:slug`              | Projetos de uma categoria        |
| GET    | `/c/:slug/:projectSlug` | Detalhes de um projeto           |
| POST   | `/admin/scan`           | Dispara o scanner do filesystem  |
| GET    | `/admin/cards`          | Gerenciamento de cards manuais   |
| POST   | `/admin/cards`          | Cria card manual                 |
| PUT    | `/admin/cards/:id`      | Edita card manual                |
| DELETE | `/admin/cards/:id`      | Remove card manual               |
| PUT    | `/admin/projects/:id`   | Edita campos do projeto (JSON)   |

## Estrutura

```
_panel/
├── .docs/
│   └── ARCHITECTURE.md         ← arquitetura detalhada
├── public/
│   └── assets/
│       ├── css/style.css       ← Geometric Professional design system
│       ├── js/main.js          ← fetch PUT/DELETE para formulários
│       └── logos/              ← ícones PNG das linguagens
├── src/
│   ├── app.js                  ← Express + middlewares
│   ├── config/
│   │   ├── db.js               ← conexão Mongoose
│   │   └── index.js            ← variáveis de ambiente e paths
│   ├── models/
│   │   ├── Category.js
│   │   ├── Project.js
│   │   └── Card.js
│   ├── services/
│   │   ├── scanner.js          ← varredura do filesystem
│   │   ├── git.js              ← leitura de .git
│   │   └── docs.js             ← leitura de .docs
│   ├── routes/
│   │   ├── index.js            ← GET /
│   │   ├── categories.js       ← GET /c/:slug e /c/:slug/:project
│   │   ├── projects.js         ← PUT /admin/projects/:id
│   │   └── admin.js            ← scan + CRUD de cards
│   └── views/
│       ├── layouts/base.njk    ← layout base
│       ├── pages/              ← dashboard, category, project, 404
│       └── partials/           ← header, footer, card
├── .env-example
├── .gitignore
├── package.json
└── server.js                   ← boot: DB + scan + listen
```
