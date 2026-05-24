import { Router } from 'express';
import Project from '../models/Project.js';

const router = Router();

router.put('/admin/projects/:id', async (req, res, next) => {
  try {
    const { userComment, userStatus, tags } = req.body;

    const update = {};
    if (userComment !== undefined) update.userComment = userComment;
    if (userStatus !== undefined) update.userStatus = userStatus;
    if (tags !== undefined) {
      update.tags = Array.isArray(tags)
        ? tags
        : tags.split(',').map(t => t.trim()).filter(Boolean);
    }

    const project = await Project.findByIdAndUpdate(req.params.id, { $set: update }, { new: true });
    if (!project) return res.status(404).json({ error: 'Projeto não encontrado' });

    res.json({ ok: true, project });
  } catch (err) {
    next(err);
  }
});

export default router;
