import { Router } from 'express';
import db from '../db.js';
import { authRequired } from '../middleware/auth.js';

const router = Router();
router.use(authRequired);

router.get('/', async (req, res, next) => {
  try {
    const rows = await db.all(
      'SELECT * FROM savings_goals WHERE user_id = $1 ORDER BY id DESC',
      [req.userId]
    );
    res.json({ items: rows });
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  try {
    const { title, targetAmount, savedAmount, deadline } = req.body || {};
    if (!title || targetAmount == null) return res.status(400).json({ error: 'Missing fields' });
    const row = await db.one(
      `INSERT INTO savings_goals (user_id, title, target_amount, saved_amount, deadline)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [req.userId, title, Number(targetAmount), Number(savedAmount) || 0, deadline || null]
    );
    res.json({ item: row });
  } catch (err) { next(err); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const { title, targetAmount, savedAmount, deadline } = req.body || {};
    const changed = await db.run(
      `UPDATE savings_goals SET
         title = COALESCE($1::text, title),
         target_amount = COALESCE($2::real, target_amount),
         saved_amount = COALESCE($3::real, saved_amount),
         deadline = COALESCE($4::text, deadline)
       WHERE id = $5 AND user_id = $6`,
      [
        title ?? null,
        targetAmount != null ? Number(targetAmount) : null,
        savedAmount != null ? Number(savedAmount) : null,
        deadline ?? null,
        req.params.id,
        req.userId,
      ]
    );
    if (!changed) return res.status(404).json({ error: 'Not found' });
    const row = await db.one('SELECT * FROM savings_goals WHERE id = $1', [req.params.id]);
    res.json({ item: row });
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const changed = await db.run(
      'DELETE FROM savings_goals WHERE id = $1 AND user_id = $2',
      [req.params.id, req.userId]
    );
    if (!changed) return res.status(404).json({ error: 'Not found' });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

export default router;
