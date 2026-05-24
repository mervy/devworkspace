import { Router } from 'express';
import Category from '../models/Category.js';
import Project from '../models/Project.js';

const router = Router();

router.get('/c/:slug', async (req, res, next) => {
  try {
    const category = await Category.findOne({ slug: req.params.slug, isActive: true });
    if (!category) return res.status(404).render('pages/404.njk', { title: '404 — Não encontrado' });

    const projects = await Project.find({ category: category._id, isActive: true })
      .sort({ group: 1, order: 1, name: 1 });

    // Agrupa projetos por group (ex: games → phaser, unity, ...)
    const groupMap = new Map();
    for (const p of projects) {
      const key = p.group || '';
      if (!groupMap.has(key)) groupMap.set(key, []);
      groupMap.get(key).push(p);
    }

    // Sem grupo primeiro, depois grupos nomeados em ordem alfabética
    const groups = [];
    if (groupMap.has('')) groups.push({ group: null, projects: groupMap.get('') });
    for (const [g, items] of [...groupMap.entries()].filter(([g]) => g !== '').sort()) {
      groups.push({ group: g, projects: items });
    }

    res.render('pages/category.njk', {
      title: `${category.name} — My Projects`,
      category,
      totalProjects: projects.length,
      groups,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/c/:slug/:projectSlug', async (req, res, next) => {
  try {
    const category = await Category.findOne({ slug: req.params.slug });
    if (!category) return res.status(404).render('pages/404.njk', { title: '404 — Não encontrado' });

    const project = await Project.findOne({
      slug: req.params.projectSlug,
      category: category._id,
    });
    if (!project) return res.status(404).render('pages/404.njk', { title: '404 — Não encontrado' });

    res.render('pages/project.njk', {
      title: `${project.name} — ${category.name}`,
      project,
      category,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
