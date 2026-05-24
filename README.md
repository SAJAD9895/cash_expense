# Family Finance — Micro SaaS

A modern, simple monthly income and expense manager for non-technical family users. Includes daily budgeting with smart alerts, fixed/recurring expenses, savings goals, reports with CSV export, and an AI assistant.

## Stack

- **Frontend**: Vite + React 18 + Tailwind CSS, Zustand state, Recharts, lucide-react
- **Backend**: Node.js + Express + Postgres (`pg`)
- **Auth**: Email + password (JWT). Google OAuth wired (`/api/auth/google` stub)
- **AI**: Built-in rule-based insights, optional Gemini API
- **Notifications**: In-app toasts + Browser Notification API

## Quick start (local)

You need a Postgres database. The easiest options:

- **Neon** (recommended, free, no install): create a free project at https://neon.tech and copy the connection string.
- **Docker locally**: `docker run --name pg -e POSTGRES_PASSWORD=pass -e POSTGRES_DB=expense_manager -p 5432:5432 -d postgres:16`

```bash
# 1. Install dependencies
npm install

# 2. Configure backend env (paste your Postgres URL into DATABASE_URL)
cp backend/.env.example backend/.env

# 3. Seed demo data (creates tables and demo@family.app / demo1234)
npm run seed

# 4. Run backend + frontend together
npm run dev
```

- Frontend: http://localhost:5173
- Backend:  http://localhost:4000

The frontend dev server proxies `/api/*` to the backend, so no extra CORS setup is needed in development.

## Features

| Page | What it does |
| --- | --- |
| Dashboard | KPIs, daily-spending bar, category pie, savings trend, today's budget |
| Monthly Income | CRUD + recurring flag + category chart, month switcher |
| Constant Expenses | CRUD + due-day, upcoming-bills banner, breakdown chart |
| Daily Expenses | CRUD + quick-add, search, category filter, calendar-style grouping |
| Daily Budget | Set limit, progress bar, 80% warning + 100% alert (toast & browser) |
| Savings | Monthly summary, trend chart, goals with progress bars |
| Reports & Analytics | Income vs Expense, category breakdown, **CSV download**, Print → PDF |
| AI Assistant | Spending insights and saving tips (rule-based fallback + Gemini ready) |
| Settings | Profile, currency, dark/light, password, browser notifications |

## Backend API

All routes are under `/api`. Routes besides `/auth/signup` and `/auth/login` require `Authorization: Bearer <token>`.

```
POST   /api/auth/signup
POST   /api/auth/login
POST   /api/auth/google                  (stub — add your OAuth setup)
POST   /api/auth/forgot-password
GET    /api/auth/me
PATCH  /api/auth/me
POST   /api/auth/change-password

GET    /api/income?month=YYYY-MM
POST   /api/income
PUT    /api/income/:id
DELETE /api/income/:id

GET    /api/fixed-expenses
POST   /api/fixed-expenses
PUT    /api/fixed-expenses/:id
DELETE /api/fixed-expenses/:id

GET    /api/daily-expenses?from=&to=&month=&day=&category=&q=
POST   /api/daily-expenses
PUT    /api/daily-expenses/:id
DELETE /api/daily-expenses/:id

GET    /api/budget
PUT    /api/budget

GET    /api/savings
POST   /api/savings
PUT    /api/savings/:id
DELETE /api/savings/:id

GET    /api/reports/summary?month=YYYY-MM
GET    /api/reports/export.csv?month=YYYY-MM

GET    /api/notifications
POST   /api/ai/ask
```

## Database

Postgres. Schema lives in [backend/src/db.js](backend/src/db.js) and is created on first boot via `ensureSchema()`. Tables: `users`, `income`, `fixed_expenses`, `daily_expenses`, `budgets`, `savings_goals`, `notifications`. Every domain table has a `user_id` FK with `ON DELETE CASCADE`.

## Optional integrations

Add these to `backend/.env` to enable:

- `GEMINI_API_KEY` — uses Gemini for richer AI answers in **AI Assistant**. Without it, the assistant uses local rule-based insights so the page still works.
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` — verify Google ID tokens in `backend/src/routes/auth.js` (`/google` route is stubbed).
- `STRIPE_SECRET_KEY` — wire `/api/billing` checkout for premium upgrades.

The "Continue with Google" button on the login page is wired and will hit the stub; finish the verification logic with `google-auth-library` when you're ready.

## Multi-tenant SaaS architecture

Every domain table has a `user_id` foreign key and **every protected route filters by `req.userId`** (set by [auth middleware](backend/src/middleware/auth.js)). New users are isolated by default — adding paid plans means flipping the `plan` column and gating premium features in the UI.

## Deployment (Netlify + Render + Neon — all free)

This repo includes [`netlify.toml`](netlify.toml) and [`render.yaml`](render.yaml) so most settings are auto-detected.

### 1) Database — Neon (free Postgres)

1. Sign up at https://neon.tech and create a project (region close to your Render region).
2. From the **Connection string** section, copy the `postgresql://...?sslmode=require` URL.
3. Keep this — you'll paste it into Render in step 2.

> Neon free tier: 0.5 GB storage, never expires. Auto-suspends after 5 min of inactivity, wakes in <1s — fine for this app.

### 2) Backend — Render (free Node web service)

1. Push this repo to GitHub.
2. On https://render.com → **New +** → **Web Service** → connect your repo.
3. Render reads `render.yaml` and prefills most fields. Confirm:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `node src/index.js`
   - **Plan**: Free
4. In **Environment**, set:
   - `DATABASE_URL` — paste your Neon connection string.
   - `CLIENT_ORIGIN` — leave blank for now; you'll set this to your Netlify URL after step 3.
   - `JWT_SECRET` — Render auto-generates this from `render.yaml`. You can override if you want.
   - *(Optional)* `GEMINI_API_KEY`, `GOOGLE_CLIENT_ID`, etc.
5. Deploy. When the service is live, note its URL (e.g. `https://expense-manager-api.onrender.com`).
6. Seed once: in the Render dashboard → **Shell** → run `npm run seed`. (Optional — you can also just sign up via the UI.)

> Render free tier: spins down after 15 min of inactivity. The first request after a sleep takes ~30s to wake up. After that it's snappy until idle again.

### 3) Frontend — Netlify

1. On https://app.netlify.com → **Add new site** → **Import an existing project** → pick this repo.
2. Netlify reads `netlify.toml` and prefills:
   - **Build command**: `npm install && npm run build -w frontend`
   - **Publish directory**: `frontend/dist`
3. Under **Site configuration → Environment variables**, add:
   - `VITE_API_URL` = your Render URL from step 2 (e.g. `https://expense-manager-api.onrender.com`)
4. Deploy. Note your Netlify URL (e.g. `https://your-app.netlify.app`).

### 4) Wire CORS

Back in Render → your service → **Environment**, set:
- `CLIENT_ORIGIN` = your Netlify URL (e.g. `https://your-app.netlify.app`)

You can list multiple origins comma-separated if you also use a custom domain. Save — Render restarts the service automatically.

### Verify

Open your Netlify URL, log in with `demo@family.app` / `demo1234` (if you seeded), or sign up. The browser DevTools Network tab should show requests going to your Render URL with `200 OK`.

> Tip: the first request after a Render cold-start takes ~30s. You can keep the API warm with a free uptime pinger like https://uptimerobot.com hitting `/api/health` every 10 minutes.

## Demo account

Run `npm run seed` to create:

```
email:    demo@family.app
password: demo1234
```

It populates one month of realistic income, fixed expenses, daily spending, two savings goals, and a daily budget of ₹500.

## Project structure

```
expense_manager/
├── backend/
│   ├── src/
│   │   ├── index.js              # Express app entry
│   │   ├── db.js                 # Postgres pool + schema
│   │   ├── seed.js               # Demo data
│   │   ├── middleware/auth.js    # JWT middleware
│   │   └── routes/
│   │       ├── auth.js
│   │       ├── income.js
│   │       ├── fixed.js
│   │       ├── daily.js
│   │       ├── budget.js
│   │       ├── savings.js
│   │       ├── reports.js
│   │       ├── notifications.js
│   │       └── ai.js
│   └── data/app.db               # Created on first run
└── frontend/
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── lib/{api,utils}.js
        ├── store/{auth,theme}.js
        ├── components/
        │   ├── Layout, Sidebar, Topbar, ProtectedRoute, StatCard, PageHeader
        │   └── ui/{Button,Card,Input,Modal,Toast,Empty}.jsx
        └── pages/
            ├── Login.jsx        Signup.jsx        Dashboard.jsx
            ├── Income.jsx       FixedExpenses.jsx DailyExpenses.jsx
            ├── Budget.jsx       Savings.jsx       Reports.jsx
            └── AIAssistant.jsx  Settings.jsx
```

## Notes for non-tech users

- Large tap targets and a single-purpose primary button on every screen.
- The quick-add button on Daily Expenses creates an entry with two prompts.
- The dashboard's first card the user sees is always "Remaining today" so they can answer the most common question: *can I spend?*
