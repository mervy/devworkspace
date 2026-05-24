import { Router } from 'express';
import { scan } from '../services/scanner.js';
import Card from '../models/Card.js';
import Category from '../models/Category.js';

const router = Router();

router.post('/admin/scan', async (req, res, next) => {
  try {
    await scan();
    res.redirect('/?flash=scan-ok');
  } catch (err) {
    next(err);
  }
});

router.get('/admin/cards', async (req, res, next) => {
  try {
    const [cards, categories] = await Promise.all([
      Card.find({}).populate('category').sort({ order: 1, createdAt: -1 }),
      Category.find({ isActive: true }).sort({ name: 1 }),
    ]);

    res.render('pages/admin/cards.njk', {
      title: 'Cards Manuais — Admin',
      cards,
      categories,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/admin/cards', async (req, res, next) => {
  try {
    const { title, description, url, icon, color, category, tags, order } = req.body;

    await Card.create({
      title,
      description,
      url,
      icon,
      color,
      category: category || undefined,
      tags: tags ? tags.split(',').map(t => t.trim()).filter(Boolean) : [],
      order: order ? Number(order) : 0,
    });

    res.redirect('/admin/cards?flash=card-criado');
  } catch (err) {
    next(err);
  }
});

router.put('/admin/cards/:id', async (req, res, next) => {
  try {
    const { title, description, url, icon, color, category, tags, order } = req.body;

    const card = await Card.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          title, description, url, icon, color,
          category: category || undefined,
          tags: tags ? tags.split(',').map(t => t.trim()).filter(Boolean) : [],
          order: order ? Number(order) : 0,
        },
      },
      { new: true }
    );

    if (!card) return res.status(404).json({ error: 'Card não encontrado' });
    res.json({ ok: true, card });
  } catch (err) {
    next(err);
  }
});

router.delete('/admin/cards/:id', async (req, res, next) => {
  try {
    await Card.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
