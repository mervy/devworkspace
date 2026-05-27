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

// Filtro Devicon: slug de categoria → classe CSS do devicon
const DEVICON_MAP = {
  'php':        'devicon-php-plain',
  'javascript': 'devicon-javascript-plain',
  'python':     'devicon-python-plain',
  'rust':       'devicon-rust-plain',
  'go':         'devicon-go-plain',
  'node':       'devicon-nodejs-plain',
  'react':      'devicon-react-original',
  'static':     null,
  'typescript': 'devicon-typescript-plain',
  'vue':        'devicon-vuejs-original',
  'laravel':    'devicon-laravel-plain',
  'angular':    'devicon-angularjs-plain',
  'css':        'devicon-css3-plain',
  'swift':      'devicon-swift-plain',
  'kotlin':     'devicon-kotlin-plain',
  'java':       'devicon-java-plain',
  'csharp':     'devicon-csharp-plain',
  'games':      null,
  'api':        null,
  'mobile':     null,
};
env.addFilter('deviconClass', (slug) => DEVICON_MAP[slug] || null);

// Filtro tempo relativo
env.addFilter('timeAgo', (value) => {
  if (!value) return '';
  const d = new Date(value);
  if (isNaN(d)) return '';
  const diff = Math.floor((Date.now() - d) / 1000);
  if (diff < 60) return 'agora';
  if (diff < 3600) return `há ${Math.floor(diff / 60)}min`;
  if (diff < 86400) return `há ${Math.floor(diff / 3600)}h`;
  if (diff < 2592000) return `há ${Math.floor(diff / 86400)} dias`;
  if (diff < 31536000) return `há ${Math.floor(diff / 2592000)} meses`;
  return `há ${Math.floor(diff / 31536000)} anos`;
});

// Filtro de data
env.addFilter('date', (value, format = 'dd/MM/yyyy') => {
  if (!value) return '';
  const d = new Date(value);
  if (isNaN(d) || d.getTime() <= 0) return '';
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
