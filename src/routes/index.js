import { Router } from 'express';
import Category from '../models/Category.js';
import Project from '../models/Project.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true }).sort({ order: 1, name: 1 });

    const counts = await Project.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);

    const countMap = Object.fromEntries(counts.map(c => [String(c._id), c.count]));
    const totalProjects = counts.reduce((sum, c) => sum + c.count, 0);

    const categoriesWithCount = categories.map(cat => ({
      ...cat.toObject(),
      projectCount: countMap[String(cat._id)] || 0,
    }));

    res.render('pages/dashboard.njk', {
      title: 'My Projects — Dashboard',
      categories: categoriesWithCount,
      totalProjects,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
