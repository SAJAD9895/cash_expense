import 'dotenv/config';
import bcrypt from 'bcryptjs';
import db, { ensureSchema, pool } from './db.js';

async function main() {
  await ensureSchema();

  const email = 'demo@family.app';
  const password = 'demo1234';

  let user = await db.one('SELECT * FROM users WHERE email = $1', [email]);
  if (!user) {
    const hash = bcrypt.hashSync(password, 10);
    user = await db.one(
      'INSERT INTO users (email, password_hash, name, currency) VALUES ($1, $2, $3, $4) RETURNING *',
      [email, hash, 'Demo Family', 'INR']
    );
    await db.run(
      `INSERT INTO budgets (user_id, daily_limit) VALUES ($1, 500)
       ON CONFLICT (user_id) DO UPDATE SET daily_limit = 500`,
      [user.id]
    );
    console.log('Created demo user:', email, '/', password);
  } else {
    console.log('Demo user exists. Resetting demo data...');
    await db.run('DELETE FROM income WHERE user_id = $1', [user.id]);
    await db.run('DELETE FROM fixed_expenses WHERE user_id = $1', [user.id]);
    await db.run('DELETE FROM daily_expenses WHERE user_id = $1', [user.id]);
    await db.run('DELETE FROM savings_goals WHERE user_id = $1', [user.id]);
    await db.run(
      `INSERT INTO budgets (user_id, daily_limit) VALUES ($1, 500)
       ON CONFLICT (user_id) DO UPDATE SET daily_limit = 500`,
      [user.id]
    );
  }

  const today = new Date();
  const monthKey = today.toISOString().slice(0, 7);
  const day = (d) => `${monthKey}-${String(d).padStart(2, '0')}`;

  const incomeRows = [
    ['Salary', 65000, 'Salary', day(1), 1, 'Monthly salary'],
    ['Freelance project', 12000, 'Freelance', day(8), 0, 'Logo design'],
    ['Rental income', 8000, 'Rental', day(5), 1, 'Shop rent'],
  ];
  for (const r of incomeRows) {
    await db.run(
      'INSERT INTO income (user_id, title, amount, category, date, recurring, notes) VALUES ($1, $2, $3, $4, $5, $6, $7)',
      [user.id, ...r]
    );
  }

  const fixedRows = [
    ['House rent', 15000, 'Housing', 5, 1, ''],
    ['Electricity bill', 1800, 'Utilities', 12, 1, ''],
    ['Internet', 800, 'Utilities', 10, 1, ''],
    ['School fees', 6500, 'Education', 7, 1, ''],
    ['Car EMI', 9500, 'Loan', 15, 1, ''],
    ['Health insurance', 1200, 'Insurance', 20, 1, ''],
  ];
  for (const r of fixedRows) {
    await db.run(
      'INSERT INTO fixed_expenses (user_id, title, amount, category, due_day, recurring, notes) VALUES ($1, $2, $3, $4, $5, $6, $7)',
      [user.id, ...r]
    );
  }

  const cats = ['Food', 'Travel', 'Shopping', 'Medical', 'Entertainment', 'Bills', 'Education', 'Other'];
  const methods = ['Cash', 'UPI', 'Card', 'Wallet'];
  const todayDay = today.getDate();
  for (let d = 1; d <= todayDay; d++) {
    const n = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      const cat = cats[Math.floor(Math.random() * cats.length)];
      const amount = Math.round(50 + Math.random() * 600);
      const desc = `${cat} expense`;
      await db.run(
        'INSERT INTO daily_expenses (user_id, amount, category, description, date, payment_method) VALUES ($1, $2, $3, $4, $5, $6)',
        [user.id, amount, cat, desc, day(d), methods[Math.floor(Math.random() * methods.length)]]
      );
    }
  }

  await db.run(
    'INSERT INTO savings_goals (user_id, title, target_amount, saved_amount, deadline) VALUES ($1, $2, $3, $4, $5)',
    [user.id, 'Emergency Fund', 50000, 18500, null]
  );
  await db.run(
    'INSERT INTO savings_goals (user_id, title, target_amount, saved_amount, deadline) VALUES ($1, $2, $3, $4, $5)',
    [user.id, 'Vacation', 30000, 7000, null]
  );

  console.log('Seed complete. Login with', email, '/', password);
  await pool.end();
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
