import { Router } from 'express';
import bcrypt from 'bcryptjs';
import db from '../db.js';
import { authRequired, signToken } from '../middleware/auth.js';

const router = Router();

function publicUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    currency: u.currency,
    plan: u.plan,
    notifyBrowser: !!u.notify_browser,
    monthlyResetDay: u.monthly_reset_day,
  };
}

router.post('/signup', async (req, res, next) => {
  try {
    const { email, password, name } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
    if (password.length < 6) return res.status(400).json({ error: 'Password too short' });

    const existing = await db.one('SELECT id FROM users WHERE email = $1', [email]);
    if (existing) return res.status(409).json({ error: 'Email already registered' });

    const hash = bcrypt.hashSync(password, 10);
    const user = await db.one(
      `INSERT INTO users (email, password_hash, name) VALUES ($1, $2, $3) RETURNING *`,
      [email, hash, name || email.split('@')[0]]
    );

    await db.run('INSERT INTO budgets (user_id, daily_limit) VALUES ($1, 0)', [user.id]);

    const token = signToken(user.id);
    res.json({ token, user: publicUser(user) });
  } catch (err) { next(err); }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

    const user = await db.one('SELECT * FROM users WHERE email = $1', [email]);
    if (!user || !user.password_hash) return res.status(401).json({ error: 'Invalid credentials' });

    const ok = bcrypt.compareSync(password, user.password_hash);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });

    const token = signToken(user.id);
    res.json({ token, user: publicUser(user) });
  } catch (err) { next(err); }
});

router.post('/forgot-password', (req, res) => {
  const { email } = req.body || {};
  if (!email) return res.status(400).json({ error: 'Email required' });
  res.json({ ok: true, message: 'If an account exists, a reset link will be emailed.' });
});

router.post('/google', (req, res) => {
  return res.status(501).json({ error: 'Google login not configured on this server.' });
});

router.get('/me', authRequired, async (req, res, next) => {
  try {
    const user = await db.one('SELECT * FROM users WHERE id = $1', [req.userId]);
    res.json({ user: publicUser(user) });
  } catch (err) { next(err); }
});

router.patch('/me', authRequired, async (req, res, next) => {
  try {
    const { name, currency, notifyBrowser, monthlyResetDay } = req.body || {};
    const notify = typeof notifyBrowser === 'boolean' ? (notifyBrowser ? 1 : 0) : null;
    await db.run(
      `UPDATE users SET
         name = COALESCE($1::text, name),
         currency = COALESCE($2::text, currency),
         notify_browser = COALESCE($3::smallint, notify_browser),
         monthly_reset_day = COALESCE($4::int, monthly_reset_day)
       WHERE id = $5`,
      [name ?? null, currency ?? null, notify, monthlyResetDay ?? null, req.userId]
    );
    const user = await db.one('SELECT * FROM users WHERE id = $1', [req.userId]);
    res.json({ user: publicUser(user) });
  } catch (err) { next(err); }
});

router.post('/change-password', authRequired, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword) return res.status(400).json({ error: 'Missing fields' });
    if (newPassword.length < 6) return res.status(400).json({ error: 'Password too short' });
    const user = await db.one('SELECT * FROM users WHERE id = $1', [req.userId]);
    if (!bcrypt.compareSync(currentPassword, user.password_hash || '')) {
      return res.status(401).json({ error: 'Current password incorrect' });
    }
    const hash = bcrypt.hashSync(newPassword, 10);
    await db.run('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, req.userId]);
    res.json({ ok: true });
  } catch (err) { next(err); }
});

export default router;
