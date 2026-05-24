import { Router } from 'express';
import db from '../db.js';
import { authRequired } from '../middleware/auth.js';

const router = Router();
router.use(authRequired);

router.get('/', async (req, res, next) => {
  try {
    const userId = req.userId;
    const out = [];

    const today = new Date();
    const dayOfMonth = today.getDate();
    const todayStr = today.toISOString().slice(0, 10);

    const budget = await db.one('SELECT daily_limit FROM budgets WHERE user_id = $1', [userId]);
    if (budget && Number(budget.daily_limit) > 0) {
      const spentRow = await db.one(
        'SELECT COALESCE(SUM(amount), 0) AS s FROM daily_expenses WHERE user_id = $1 AND date = $2',
        [userId, todayStr]
      );
      const spent = Number(spentRow.s) || 0;
      const limit = Number(budget.daily_limit);
      const pct = (spent / limit) * 100;
      if (pct >= 100) {
        out.push({
          id: 'budget-100',
          type: 'budget',
          severity: 'error',
          title: 'Budget Limit Reached!',
          message: `Try to avoid extra spending today. You have spent ${spent.toFixed(2)} of ${limit.toFixed(2)}.`,
        });
      } else if (pct >= 80) {
        out.push({
          id: 'budget-80',
          type: 'budget',
          severity: 'warning',
          title: 'Budget Warning',
          message: `You have used ${pct.toFixed(0)}% of today's budget.`,
        });
      }
    }

    const bills = await db.all('SELECT * FROM fixed_expenses WHERE user_id = $1', [userId]);
    for (const b of bills) {
      if (!b.due_day) continue;
      const diff = b.due_day - dayOfMonth;
      if (diff >= 0 && diff <= 5) {
        out.push({
          id: `bill-${b.id}`,
          type: 'bill',
          severity: diff === 0 ? 'error' : diff <= 2 ? 'warning' : 'info',
          title: diff === 0 ? `${b.title} is due today` : `${b.title} due in ${diff} day(s)`,
          message: `Amount: ${b.amount}`,
        });
      }
    }

    res.json({ items: out });
  } catch (err) { next(err); }
});

export default router;
