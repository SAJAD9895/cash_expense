import { Router } from 'express';
import db from '../db.js';
import { authRequired } from '../middleware/auth.js';

const router = Router();
router.use(authRequired);

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

router.get('/', async (req, res, next) => {
  try {
    let row = await db.one('SELECT * FROM budgets WHERE user_id = $1', [req.userId]);
    if (!row) {
      await db.run('INSERT INTO budgets (user_id, daily_limit) VALUES ($1, 0)', [req.userId]);
      row = await db.one('SELECT * FROM budgets WHERE user_id = $1', [req.userId]);
    }
    const today = todayStr();
    const spentRow = await db.one(
      'SELECT COALESCE(SUM(amount), 0) AS s FROM daily_expenses WHERE user_id = $1 AND date = $2',
      [req.userId, today]
    );
    const spent = Number(spentRow.s) || 0;
    res.json({
      dailyLimit: row.daily_limit,
      spentToday: spent,
      remaining: row.daily_limit - spent,
      percent: row.daily_limit > 0 ? (spent / row.daily_limit) * 100 : 0,
    });
  } catch (err) { next(err); }
});

router.put('/', async (req, res, next) => {
  try {
    const { dailyLimit } = req.body || {};
    if (dailyLimit == null || isNaN(Number(dailyLimit))) return res.status(400).json({ error: 'Invalid' });
    await db.run(
      `INSERT INTO budgets (user_id, daily_limit) VALUES ($1, $2)
       ON CONFLICT (user_id) DO UPDATE SET daily_limit = EXCLUDED.daily_limit, updated_at = NOW()`,
      [req.userId, Number(dailyLimit)]
    );
    res.json({ ok: true });
  } catch (err) { next(err); }
});

export default router;
