import { Router } from 'express';
import db from '../db.js';
import { authRequired } from '../middleware/auth.js';

const router = Router();
router.use(authRequired);

function monthKey(d = new Date()) {
  return d.toISOString().slice(0, 7);
}
function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

router.get('/summary', async (req, res, next) => {
  try {
    const month = req.query.month || monthKey();
    const userId = req.userId;

    const [incomeRow, recurringRow, fixedRow, dailyRow, todayRow, budgetRow] = await Promise.all([
      db.one(
        `SELECT COALESCE(SUM(amount), 0) AS s FROM income WHERE user_id = $1 AND substring(date, 1, 7) = $2`,
        [userId, month]
      ),
      db.one(`SELECT COALESCE(SUM(amount), 0) AS s FROM income WHERE user_id = $1 AND recurring = 1`, [userId]),
      db.one(`SELECT COALESCE(SUM(amount), 0) AS s FROM fixed_expenses WHERE user_id = $1`, [userId]),
      db.one(
        `SELECT COALESCE(SUM(amount), 0) AS s FROM daily_expenses WHERE user_id = $1 AND substring(date, 1, 7) = $2`,
        [userId, month]
      ),
      db.one(
        `SELECT COALESCE(SUM(amount), 0) AS s FROM daily_expenses WHERE user_id = $1 AND date = $2`,
        [userId, todayStr()]
      ),
      db.one('SELECT daily_limit FROM budgets WHERE user_id = $1', [userId]),
    ]);

    const byCategory = await db.all(
      `SELECT category, SUM(amount) AS total FROM daily_expenses
       WHERE user_id = $1 AND substring(date, 1, 7) = $2
       GROUP BY category ORDER BY total DESC`,
      [userId, month]
    );

    const byDay = await db.all(
      `SELECT date, SUM(amount) AS total FROM daily_expenses
       WHERE user_id = $1 AND substring(date, 1, 7) = $2
       GROUP BY date ORDER BY date ASC`,
      [userId, month]
    );

    const trendDesc = await db.all(
      `SELECT substring(date, 1, 7) AS month, SUM(amount) AS expenses FROM daily_expenses
       WHERE user_id = $1
       GROUP BY substring(date, 1, 7)
       ORDER BY month DESC LIMIT 6`,
      [userId]
    );
    const trend = [...trendDesc].reverse();

    const incomeTrendDesc = await db.all(
      `SELECT substring(date, 1, 7) AS month, SUM(amount) AS income FROM income
       WHERE user_id = $1
       GROUP BY substring(date, 1, 7)
       ORDER BY month DESC LIMIT 6`,
      [userId]
    );
    const incomeTrend = [...incomeTrendDesc].reverse();

    const income = Number(incomeRow.s) || 0;
    const recurringIncome = Number(recurringRow.s) || 0;
    const fixed = Number(fixedRow.s) || 0;
    const dailySpending = Number(dailyRow.s) || 0;
    const todaySpending = Number(todayRow.s) || 0;
    const totalExpenses = fixed + dailySpending;
    const savings = income - totalExpenses;

    res.json({
      month,
      income,
      recurringIncome,
      fixedExpenses: fixed,
      dailySpending,
      todaySpending,
      totalExpenses,
      savings,
      dailyLimit: Number(budgetRow?.daily_limit) || 0,
      byCategory: byCategory.map((r) => ({ category: r.category, total: Number(r.total) })),
      byDay: byDay.map((r) => ({ date: r.date, total: Number(r.total) })),
      trend: trend.map((r) => ({ month: r.month, expenses: Number(r.expenses) })),
      incomeTrend: incomeTrend.map((r) => ({ month: r.month, income: Number(r.income) })),
    });
  } catch (err) { next(err); }
});

router.get('/export.csv', async (req, res, next) => {
  try {
    const month = req.query.month || monthKey();
    const userId = req.userId;

    const income = await db.all(
      `SELECT date, title, category, amount, notes FROM income
       WHERE user_id = $1 AND substring(date, 1, 7) = $2 ORDER BY date`,
      [userId, month]
    );
    const fixed = await db.all(
      `SELECT title, category, amount, due_day, notes FROM fixed_expenses WHERE user_id = $1`,
      [userId]
    );
    const daily = await db.all(
      `SELECT date, category, description, amount, payment_method FROM daily_expenses
       WHERE user_id = $1 AND substring(date, 1, 7) = $2 ORDER BY date`,
      [userId, month]
    );

    const lines = [];
    const esc = (v) => {
      if (v == null) return '';
      const s = String(v).replace(/"/g, '""');
      return /[",\n]/.test(s) ? `"${s}"` : s;
    };

    lines.push(`Monthly Report,${month}`);
    lines.push('');
    lines.push('INCOME');
    lines.push('Date,Title,Category,Amount,Notes');
    for (const r of income) lines.push([r.date, r.title, r.category, r.amount, r.notes].map(esc).join(','));
    lines.push('');
    lines.push('FIXED EXPENSES');
    lines.push('Title,Category,Amount,Due Day,Notes');
    for (const r of fixed) lines.push([r.title, r.category, r.amount, r.due_day, r.notes].map(esc).join(','));
    lines.push('');
    lines.push('DAILY EXPENSES');
    lines.push('Date,Category,Description,Amount,Payment');
    for (const r of daily)
      lines.push([r.date, r.category, r.description, r.amount, r.payment_method].map(esc).join(','));

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="report-${month}.csv"`);
    res.send(lines.join('\n'));
  } catch (err) { next(err); }
});

export default router;
