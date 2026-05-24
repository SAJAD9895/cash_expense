import { Router } from 'express';
import db from '../db.js';
import { authRequired } from '../middleware/auth.js';

const router = Router();
router.use(authRequired);

router.get('/', async (req, res, next) => {
  try {
    const { from, to, category, q, month, day } = req.query;
    const where = ['user_id = $1'];
    const params = [req.userId];
    const push = (sql, value) => {
      params.push(value);
      where.push(sql.replace('$?', `$${params.length}`));
    };
    if (from) push('date >= $?', from);
    if (to) push('date <= $?', to);
    if (month) push('substring(date, 1, 7) = $?', month);
    if (day) push('date = $?', day);
    if (category) push('category = $?', category);
    if (q) {
      params.push(`%${q}%`);
      params.push(`%${q}%`);
      where.push(`(description ILIKE $${params.length - 1} OR category ILIKE $${params.length})`);
    }

    const rows = await db.all(
      `SELECT * FROM daily_expenses WHERE ${where.join(' AND ')} ORDER BY date DESC, id DESC`,
      params
    );
    res.json({ items: rows });
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  try {
    const { amount, category, description, date, paymentMethod } = req.body || {};
    if (amount == null || !category || !date) return res.status(400).json({ error: 'Missing fields' });
    const row = await db.one(
      `INSERT INTO daily_expenses (user_id, amount, category, description, date, payment_method)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [req.userId, Number(amount), category, description || null, date, paymentMethod || null]
    );
    res.json({ item: row });
  } catch (err) { next(err); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const { amount, category, description, date, paymentMethod } = req.body || {};
    const changed = await db.run(
      `UPDATE daily_expenses SET
         amount = COALESCE($1::real, amount),
         category = COALESCE($2::text, category),
         description = COALESCE($3::text, description),
         date = COALESCE($4::text, date),
         payment_method = COALESCE($5::text, payment_method)
       WHERE id = $6 AND user_id = $7`,
      [
        amount != null ? Number(amount) : null,
        category ?? null,
        description ?? null,
        date ?? null,
        paymentMethod ?? null,
        req.params.id,
        req.userId,
      ]
    );
    if (!changed) return res.status(404).json({ error: 'Not found' });
    const row = await db.one('SELECT * FROM daily_expenses WHERE id = $1', [req.params.id]);
    res.json({ item: row });
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const changed = await db.run(
      'DELETE FROM daily_expenses WHERE id = $1 AND user_id = $2',
      [req.params.id, req.userId]
    );
    if (!changed) return res.status(404).json({ error: 'Not found' });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

export default router;
