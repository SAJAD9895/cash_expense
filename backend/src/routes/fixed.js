import { Router } from 'express';
import db from '../db.js';
import { authRequired } from '../middleware/auth.js';

const router = Router();
router.use(authRequired);

router.get('/', async (req, res, next) => {
  try {
    const rows = await db.all(
      'SELECT * FROM fixed_expenses WHERE user_id = $1 ORDER BY due_day ASC NULLS LAST, id DESC',
      [req.userId]
    );
    res.json({ items: rows });
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  try {
    const { title, amount, category, dueDay, recurring, notes } = req.body || {};
    if (!title || amount == null) return res.status(400).json({ error: 'Missing fields' });
    const row = await db.one(
      `INSERT INTO fixed_expenses (user_id, title, amount, category, due_day, recurring, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [
        req.userId,
        title,
        Number(amount),
        category || null,
        dueDay ?? null,
        recurring === false ? 0 : 1,
        notes || null,
      ]
    );
    res.json({ item: row });
  } catch (err) { next(err); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const { title, amount, category, dueDay, recurring, notes } = req.body || {};
    const rec = recurring == null ? null : (recurring ? 1 : 0);
    const changed = await db.run(
      `UPDATE fixed_expenses SET
         title = COALESCE($1::text, title),
         amount = COALESCE($2::real, amount),
         category = COALESCE($3::text, category),
         due_day = COALESCE($4::int, due_day),
         recurring = COALESCE($5::smallint, recurring),
         notes = COALESCE($6::text, notes)
       WHERE id = $7 AND user_id = $8`,
      [
        title ?? null,
        amount != null ? Number(amount) : null,
        category ?? null,
        dueDay ?? null,
        rec,
        notes ?? null,
        req.params.id,
        req.userId,
      ]
    );
    if (!changed) return res.status(404).json({ error: 'Not found' });
    const row = await db.one('SELECT * FROM fixed_expenses WHERE id = $1', [req.params.id]);
    res.json({ item: row });
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const changed = await db.run(
      'DELETE FROM fixed_expenses WHERE id = $1 AND user_id = $2',
      [req.params.id, req.userId]
    );
    if (!changed) return res.status(404).json({ error: 'Not found' });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

export default router;
