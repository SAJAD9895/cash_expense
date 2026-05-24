import { useEffect, useState } from 'react';
import { Wallet, Receipt, Calendar, Target, PiggyBank, TrendingUp } from 'lucide-react';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line,
} from 'recharts';
import { api } from '../lib/api';
import { useAuth } from '../store/auth';
import { formatMoney, colorFor, monthLabel, monthStr } from '../lib/utils';
import { StatCard } from '../components/StatCard';
import { Card, CardHeader } from '../components/ui/Card';
import { PageHeader } from '../components/PageHeader';
import { Empty } from '../components/ui/Empty';

export function Dashboard() {
  const user = useAuth((s) => s.user);
  const [data, setData] = useState(null);
  const [budget, setBudget] = useState(null);

  async function load() {
    const [s, b] = await Promise.all([api.reports.summary(), api.budget.get()]);
    setData(s);
    setBudget(b);
  }
  useEffect(() => { load(); }, []);

  if (!data) return <div className="text-subink">Loading dashboard…</div>;
  const cur = user?.currency || 'INR';
  const remaining = (data.income || 0) - (data.totalExpenses || 0);

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle={`Overview for ${monthLabel(data.month)}`}
      />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <StatCard icon={Wallet} label="Monthly Income" value={data.income} currency={cur} accent="brand" />
        <StatCard icon={Receipt} label="Fixed Expenses" value={data.fixedExpenses} currency={cur} accent="warn" />
        <StatCard icon={Calendar} label="Daily Spending" value={data.dailySpending} currency={cur} accent="danger" />
        <StatCard
          icon={Target}
          label="Today's Budget Left"
          value={budget?.remaining ?? 0}
          currency={cur}
          accent={budget?.percent >= 100 ? 'danger' : budget?.percent >= 80 ? 'warn' : 'success'}
          sub={budget?.dailyLimit > 0 ? `${Math.round(budget.percent)}% used` : 'Set a daily budget'}
        />
        <StatCard
          icon={PiggyBank}
          label="Savings This Month"
          value={remaining}
          currency={cur}
          accent={remaining >= 0 ? 'success' : 'danger'}
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-4 mt-6">
        <Card className="lg:col-span-2">
          <CardHeader title="Daily spending" subtitle="Last 30 days" />
          {data.byDay.length === 0 ? (
            <Empty title="No daily expenses yet" subtitle="Add your first expense from Daily Expenses." />
          ) : (
            <div className="h-72">
              <ResponsiveContainer>
                <BarChart data={data.byDay}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={(d) => d.slice(8)} fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip formatter={(v) => formatMoney(v, cur)} />
                  <Bar dataKey="total" fill="rgb(var(--brand))" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card>
          <CardHeader title="Expense by category" subtitle="This month" />
          {data.byCategory.length === 0 ? (
            <Empty title="No spending yet" />
          ) : (
            <div className="h-72">
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={data.byCategory}
                    dataKey="total"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={2}
                  >
                    {data.byCategory.map((_, i) => (
                      <Cell key={i} fill={colorFor(i)} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatMoney(v, cur)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-4 mt-6">
        <Card>
          <CardHeader title="Savings trend" subtitle="Income minus daily expenses" />
          {data.trend.length === 0 ? (
            <Empty title="Add some data to see the trend" />
          ) : (
            <div className="h-64">
              <ResponsiveContainer>
                <LineChart
                  data={data.trend.map((t, i) => ({
                    month: t.month,
                    expenses: t.expenses,
                    income: data.incomeTrend.find((x) => x.month === t.month)?.income || 0,
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip formatter={(v) => formatMoney(v, cur)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="income" stroke="rgb(var(--success))" strokeWidth={2} dot />
                  <Line type="monotone" dataKey="expenses" stroke="rgb(var(--danger))" strokeWidth={2} dot />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card>
          <CardHeader title="Budget today" subtitle={budget?.dailyLimit > 0 ? `${formatMoney(budget.spentToday, cur)} of ${formatMoney(budget.dailyLimit, cur)}` : 'No daily budget set'} />
          <BudgetWidget budget={budget} currency={cur} />
        </Card>
      </div>
    </div>
  );
}

function BudgetWidget({ budget, currency }) {
  if (!budget || budget.dailyLimit <= 0) {
    return (
      <Empty
        title="Set your daily budget"
        subtitle="Go to Daily Budget to enable spending alerts."
      />
    );
  }
  const pct = Math.min(100, budget.percent);
  const over = budget.percent > 100;
  const color = over ? 'bg-danger' : budget.percent >= 80 ? 'bg-warn' : 'bg-success';
  return (
    <div>
      <div className="h-4 rounded-full bg-muted overflow-hidden">
        <div className={`h-full ${color} transition-all`} style={{ width: `${pct}%` }} />
      </div>
      <div className="flex items-center justify-between mt-3 text-sm">
        <span className="text-subink">Spent: {formatMoney(budget.spentToday, currency)}</span>
        <span className={over ? 'text-danger font-medium' : 'text-success font-medium'}>
          {over ? `Over by ${formatMoney(Math.abs(budget.remaining), currency)}` : `Left: ${formatMoney(budget.remaining, currency)}`}
        </span>
      </div>
      {over && (
        <div className="mt-4 rounded-xl bg-danger/10 text-danger px-3 py-2 text-sm flex items-center gap-2">
          <TrendingUp className="size-4" />
          Budget exceeded — try to avoid extra spending today.
        </div>
      )}
    </div>
  );
}
