import { useEffect, useRef, useState } from 'react';
import { Download, FileText, Printer } from 'lucide-react';
import { api, downloadCsv } from '../lib/api';
import { useAuth } from '../store/auth';
import { formatMoney, monthStr, monthLabel, colorFor } from '../lib/utils';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { PageHeader } from '../components/PageHeader';
import { Input } from '../components/ui/Input';
import { Empty } from '../components/ui/Empty';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  PieChart, Pie, Cell, LineChart, Line,
} from 'recharts';

export function Reports() {
  const cur = useAuth((s) => s.user?.currency) || 'INR';
  const [month, setMonth] = useState(monthStr());
  const [data, setData] = useState(null);
  const printRef = useRef(null);

  async function load() {
    const s = await api.reports.summary(month);
    setData(s);
  }
  useEffect(() => { load(); }, [month]);

  function handlePrint() {
    window.print();
  }

  if (!data) return null;

  const incomeVsExpense = data.trend.map((t) => ({
    month: t.month,
    income: data.incomeTrend.find((x) => x.month === t.month)?.income || 0,
    expenses: t.expenses,
  }));

  return (
    <div ref={printRef}>
      <PageHeader
        title="Reports & Analytics"
        subtitle={monthLabel(month)}
        action={
          <>
            <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="h-10" />
            <Button variant="outline" onClick={() => downloadCsv(month)}>
              <Download className="size-4" /> CSV
            </Button>
            <Button variant="outline" onClick={handlePrint}>
              <Printer className="size-4" /> Print / PDF
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <Card><p className="text-sm text-subink">Income</p><p className="text-xl font-bold mt-1">{formatMoney(data.income, cur)}</p></Card>
        <Card><p className="text-sm text-subink">Fixed</p><p className="text-xl font-bold mt-1">{formatMoney(data.fixedExpenses, cur)}</p></Card>
        <Card><p className="text-sm text-subink">Daily</p><p className="text-xl font-bold mt-1">{formatMoney(data.dailySpending, cur)}</p></Card>
        <Card>
          <p className="text-sm text-subink">Savings</p>
          <p className={`text-xl font-bold mt-1 ${data.savings >= 0 ? 'text-success' : 'text-danger'}`}>
            {formatMoney(data.savings, cur)}
          </p>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-4 mb-6">
        <Card>
          <h3 className="font-semibold mb-3">Income vs Expenses</h3>
          {incomeVsExpense.length === 0 ? <Empty title="No data" /> : (
            <div className="h-72">
              <ResponsiveContainer>
                <BarChart data={incomeVsExpense}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip formatter={(v) => formatMoney(v, cur)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="income" fill="rgb(var(--success))" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="expenses" fill="rgb(var(--danger))" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card>
          <h3 className="font-semibold mb-3">Daily spending</h3>
          {data.byDay.length === 0 ? <Empty title="No data" /> : (
            <div className="h-72">
              <ResponsiveContainer>
                <LineChart data={data.byDay}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={(d) => d.slice(8)} fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip formatter={(v) => formatMoney(v, cur)} />
                  <Line type="monotone" dataKey="total" stroke="rgb(var(--brand))" strokeWidth={2} dot />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      <Card>
        <h3 className="font-semibold mb-3">Category breakdown</h3>
        {data.byCategory.length === 0 ? (
          <Empty title="No category data" />
        ) : (
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="h-64">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={data.byCategory} dataKey="total" nameKey="category" cx="50%" cy="50%" innerRadius={50} outerRadius={90}>
                    {data.byCategory.map((_, i) => <Cell key={i} fill={colorFor(i)} />)}
                  </Pie>
                  <Tooltip formatter={(v) => formatMoney(v, cur)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-subink border-b border-border">
                    <th className="py-2">Category</th>
                    <th className="py-2 text-right">Amount</th>
                    <th className="py-2 text-right">Share</th>
                  </tr>
                </thead>
                <tbody>
                  {data.byCategory.map((c, i) => (
                    <tr key={c.category} className="border-b border-border last:border-0">
                      <td className="py-2 flex items-center gap-2">
                        <span className="size-3 rounded-full" style={{ background: colorFor(i) }} />
                        {c.category}
                      </td>
                      <td className="py-2 text-right">{formatMoney(c.total, cur)}</td>
                      <td className="py-2 text-right text-subink">
                        {data.dailySpending > 0 ? `${((c.total / data.dailySpending) * 100).toFixed(0)}%` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
