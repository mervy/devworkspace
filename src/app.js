import express from 'express';
import nunjucks from 'nunjucks';
import config from './config/index.js';
import indexRouter from './routes/index.js';
import categoriesRouter from './routes/categories.js';
import projectsRouter from './routes/projects.js';
import adminRouter from './routes/admin.js';

const app = express();

const env = nunjucks.configure(config.viewsDir, {
  autoescape: true,
  express: app,
  noCache: config.nodeEnv === 'development',
});

// Filtro de data
env.addFilter('date', (value, format = 'dd/MM/yyyy') => {
  if (!value) return '';
  const d = new Date(value);
  if (isNaN(d)) return '';
  const pad = n => String(n).padStart(2, '0');
  return format
    .replace('yyyy', d.getFullYear())
    .replace('MM', pad(d.getMonth() + 1))
    .replace('dd', pad(d.getDate()))
    .replace('HH', pad(d.getHours()))
    .replace('mm', pad(d.getMinutes()));
});

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Method override via campo _method no body (suporte a PUT/DELETE via forms HTML)
app.use((req, _res, next) => {
  if (req.body?._method) {
    req.method = req.body._method.toUpperCase();
    delete req.body._method;
  }
  next();
});

// Flash via query string → res.locals
const FLASH_MAP = {
  'scan-ok':     { type: 'success', message: 'Varredura concluída com sucesso.' },
  'card-criado': { type: 'success', message: 'Card criado com sucesso.' },
};
app.use((req, res, next) => {
  res.locals.flash = FLASH_MAP[req.query.flash] || null;
  next();
});

app.use(express.static(config.publicDir));

// Rotas — /admin/* antes de /:slug para evitar colisão
app.use(adminRouter);
app.use(projectsRouter);
app.use(categoriesRouter);
app.use(indexRouter);

// 404
app.use((_req, res) => res.status(404).render('pages/404.njk', { title: '404 — Não encontrado' }));

// Error handler
app.use((err, _req, res, _next) => {
  console.error('[app]', err.message);
  res.status(500).render('pages/404.njk', {
    title: 'Erro interno',
    errorMessage: config.nodeEnv === 'development' ? err.message : null,
  });
});

export default app;
