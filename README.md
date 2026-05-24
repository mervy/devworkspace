# _panel

Dashboard web para gerenciamento e visualização de todos os projetos do monorepo.

## Stack

- **Runtime:** Node.js (ESM)
- **Framework:** Express
- **Banco:** MongoDB + Mongoose
- **Template:** Nunjucks
- **CSS:** Bootstrap 5.3.8

## Instalação

```bash
npm install
```

Configure o arquivo `.env` com sua URI do MongoDB:

```
PORT=3030
MONGO_URI=mongodb://localhost:27017/panel
```

## Executar

```bash
npm start        # produção
npm run dev      # desenvolvimento (com --watch)
```

Acesse: `http://localhost:3030`

## Estrutura

```
_panel/
  .docs/          ← documentação e arquitetura
  src/
    app.js        ← entrypoint Express
    config/       ← conexão DB e configs
    models/       ← schemas Mongoose
    services/     ← scanner do filesystem
    routes/       ← rotas Express
    views/        ← templates Nunjucks
    public/       ← assets estáticos
```

## Funcionalidades

- Cards das categorias de projetos (api, games, go, php, rust...)
- Detalhes de cada projeto: último commit, resumo da `.docs`, status
- Scanner automático do filesystem
- CRUD de cards e comentários
