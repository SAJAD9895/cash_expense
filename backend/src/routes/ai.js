import { Router } from 'express';
import db from '../db.js';
import { authRequired } from '../middleware/auth.js';

const router = Router();
router.use(authRequired);

async function buildSummary(userId) {
  const month = new Date().toISOString().slice(0, 7);
  const [incomeRow, fixedRow, dailyRow, byCat] = await Promise.all([
    db.one(
      `SELECT COALESCE(SUM(amount), 0) AS s FROM income WHERE user_id = $1 AND substring(date, 1, 7) = $2`,
      [userId, month]
    ),
    db.one(`SELECT COALESCE(SUM(amount), 0) AS s FROM fixed_expenses WHERE user_id = $1`, [userId]),
    db.one(
      `SELECT COALESCE(SUM(amount), 0) AS s FROM daily_expenses WHERE user_id = $1 AND substring(date, 1, 7) = $2`,
      [userId, month]
    ),
    db.all(
      `SELECT category, SUM(amount) AS total FROM daily_expenses
       WHERE user_id = $1 AND substring(date, 1, 7) = $2
       GROUP BY category ORDER BY total DESC LIMIT 5`,
      [userId, month]
    ),
  ]);
  const income = Number(incomeRow.s) || 0;
  const fixed = Number(fixedRow.s) || 0;
  const daily = Number(dailyRow.s) || 0;
  return {
    month,
    income,
    fixed,
    daily,
    totalExpenses: fixed + daily,
    savings: income - (fixed + daily),
    byCategory: byCat.map((c) => ({ category: c.category, total: Number(c.total) })),
  };
}

function localInsight(summary, question) {
  const q = (question || '').toLowerCase();
  if (q.includes('most') || q.includes('biggest') || q.includes('where')) {
    if (summary.byCategory.length === 0) return 'You have no daily expenses logged yet this month.';
    const top = summary.byCategory[0];
    return `In ${summary.month}, you spent the most on ${top.category} (${top.total.toFixed(2)}). Your top categories: ${summary.byCategory.map((c) => `${c.category} ${c.total.toFixed(2)}`).join(', ')}.`;
  }
  if (q.includes('save') || q.includes('savings')) {
    const ratio = summary.income > 0 ? (summary.savings / summary.income) * 100 : 0;
    const advice = [];
    if (ratio < 20) advice.push('Aim to save at least 20% of monthly income.');
    if (summary.byCategory[0]) advice.push(`Try cutting your top category (${summary.byCategory[0].category}) by 15%.`);
    advice.push('Set a daily budget and review your spending each evening.');
    return `This month you saved ${summary.savings.toFixed(2)} (${ratio.toFixed(0)}% of income). Suggestions: ${advice.join(' ')}`;
  }
  if (q.includes('predict') || q.includes('next month')) {
    const projected = summary.fixed + summary.daily * 1.05;
    return `Estimated expenses next month: ~${projected.toFixed(2)} (fixed + a slight increase on current daily trend).`;
  }
  return `In ${summary.month} — Income: ${summary.income.toFixed(2)}, Expenses: ${summary.totalExpenses.toFixed(2)}, Savings: ${summary.savings.toFixed(2)}. Ask me "where did I spend most?" or "how can I save more?"`;
}

router.post('/ask', async (req, res, next) => {
  try {
    const { question } = req.body || {};
    const summary = await buildSummary(req.userId);

    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
        const prompt = `You are a friendly family-finance assistant. Answer briefly (max 3 sentences) using only this user's data.\n\nData (JSON): ${JSON.stringify(summary)}\n\nUser question: ${question}`;
        const r = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        });
        if (r.ok) {
          const json = await r.json();
          const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) return res.json({ answer: text, summary });
        }
      } catch {}
    }

    res.json({ answer: localInsight(summary, question), summary });
  } catch (err) { next(err); }
});

export default router;
