import { Router } from 'express';
import db from '../db.js';
import { authRequired } from '../middleware/auth.js';

const router = Router();
router.use(authRequired);

router.get('/', async (req, res, next) => {
  try {
    const { month } = req.query;
    let rows;
    if (month) {
      rows = await db.all(
        `SELECT * FROM income
         WHERE user_id = $1 AND substring(date, 1, 7) = $2
         ORDER BY date DESC, id DESC`,
        [req.userId, month]
      );
    } else {
      rows = await db.all(
        'SELECT * FROM income WHERE user_id = $1 ORDER BY date DESC, id DESC',
        [req.userId]
      );
    }
    res.json({ items: rows });
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  try {
    const { title, amount, category, date, recurring, notes } = req.body || {};
    if (!title || amount == null || !date) return res.status(400).json({ error: 'Missing fields' });
    const row = await db.one(
      `INSERT INTO income (user_id, title, amount, category, date, recurring, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [req.userId, title, Number(amount), category || null, date, recurring ? 1 : 0, notes || null]
    );
    res.json({ item: row });
  } catch (err) { next(err); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const { title, amount, category, date, recurring, notes } = req.body || {};
    const rec = recurring == null ? null : (recurring ? 1 : 0);
    const changed = await db.run(
      `UPDATE income SET
         title = COALESCE($1::text, title),
         amount = COALESCE($2::real, amount),
         category = COALESCE($3::text, category),
         date = COALESCE($4::text, date),
         recurring = COALESCE($5::smallint, recurring),
         notes = COALESCE($6::text, notes)
       WHERE id = $7 AND user_id = $8`,
      [
        title ?? null,
        amount != null ? Number(amount) : null,
        category ?? null,
        date ?? null,
        rec,
        notes ?? null,
        req.params.id,
        req.userId,
      ]
    );
    if (!changed) return res.status(404).json({ error: 'Not found' });
    const row = await db.one('SELECT * FROM income WHERE id = $1', [req.params.id]);
    res.json({ item: row });
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const changed = await db.run(
      'DELETE FROM income WHERE id = $1 AND user_id = $2',
      [req.params.id, req.userId]
    );
    if (!changed) return res.status(404).json({ error: 'Not found' });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

export default router;
