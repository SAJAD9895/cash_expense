import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../store/auth';
import { formatMoney, monthLabel } from '../lib/utils';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { Card } from '../components/ui/Card';
import { PageHeader } from '../components/PageHeader';
import { Empty } from '../components/ui/Empty';
import { toast } from '../components/ui/Toast';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
} from 'recharts';

export function Savings() {
  const cur = useAuth((s) => s.user?.currency) || 'INR';
  const [goals, setGoals] = useState([]);
  const [summary, setSummary] = useState(null);
  const [openForm, setOpenForm] = useState(false);
  const [editing, setEditing] = useState(null);

  async function load() {
    const [g, s] = await Promise.all([api.savings.list(), api.reports.summary()]);
    setGoals(g.items);
    setSummary(s);
  }
  useEffect(() => { load(); }, []);

  if (!summary) return null;
  const savingsTrend = summary.trend.map((t) => ({
    month: t.month,
    savings: (summary.incomeTrend.find((x) => x.month === t.month)?.income || 0) - t.expenses,
  }));

  return (
    <div>
      <PageHeader
        title="Savings"
        subtitle="Track your savings and goals"
        action={
          <Button onClick={() => { setEditing(null); setOpenForm(true); }}>
            <Plus className="size-4" /> Add Goal
          </Button>
        }
      />

      <div className="grid lg:grid-cols-3 gap-4 mb-6">
        <Card>
          <p className="text-sm text-subink">Income ({monthLabel(summary.month)})</p>
          <p className="text-2xl font-bold mt-1">{formatMoney(summary.income, cur)}</p>
        </Card>
        <Card>
          <p className="text-sm text-subink">Total expenses</p>
          <p className="text-2xl font-bold mt-1">{formatMoney(summary.totalExpenses, cur)}</p>
        </Card>
        <Card>
          <p className="text-sm text-subink">Savings this month</p>
          <p className={`text-2xl font-bold mt-1 ${summary.savings >= 0 ? 'text-success' : 'text-danger'}`}>
            {formatMoney(summary.savings, cur)}
          </p>
        </Card>
      </div>

      <Card className="mb-6">
        <h3 className="font-semibold mb-3">Savings trend</h3>
        {savingsTrend.length === 0 ? (
          <Empty title="No history yet" />
        ) : (
          <div className="h-64">
            <ResponsiveContainer>
              <LineChart data={savingsTrend}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip formatter={(v) => formatMoney(v, cur)} />
                <Line type="monotone" dataKey="savings" stroke="rgb(var(--success))" strokeWidth={2} dot />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      <h3 className="font-semibold mb-3">Goals</h3>
      {goals.length === 0 ? (
        <Card>
          <Empty
            title="No goals yet"
            subtitle="Set a savings goal — like an emergency fund or vacation."
            action={
              <Button onClick={() => { setEditing(null); setOpenForm(true); }}>
                <Plus className="size-4" /> Add Goal
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {goals.map((g) => {
            const pct = g.target_amount > 0 ? Math.min(100, (g.saved_amount / g.target_amount) * 100) : 0;
            return (
              <Card key={g.id}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">{g.title}</p>
                    {g.deadline && <p className="text-xs text-subink">Target by {g.deadline}</p>}
                  </div>
                  <div className="flex gap-1">
                    <button className="p-1.5 rounded-lg hover:bg-muted" onClick={() => { setEditing(g); setOpenForm(true); }}>
                      <Pencil className="size-4" />
                    </button>
                    <button className="p-1.5 rounded-lg hover:bg-muted text-danger" onClick={async () => {
                      if (!confirm('Delete this goal?')) return;
                      await api.savings.remove(g.id); toast.success('Deleted'); load();
                    }}>
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
                <div className="mt-4 h-3 rounded-full bg-muted overflow-hidden">
                  <div className="h-full bg-brand transition-all" style={{ width: `${pct}%` }} />
                </div>
                <div className="mt-2 flex items-center justify-between text-sm">
                  <span className="text-subink">{formatMoney(g.saved_amount, cur)} / {formatMoney(g.target_amount, cur)}</span>
                  <span className="font-medium">{Math.round(pct)}%</span>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <GoalForm
        open={openForm}
        editing={editing}
        onClose={() => setOpenForm(false)}
        onSaved={() => { setOpenForm(false); load(); }}
      />
    </div>
  );
}

function GoalForm({ open, onClose, onSaved, editing }) {
  const [form, setForm] = useState({ title: '', targetAmount: '', savedAmount: '', deadline: '' });
  useEffect(() => {
    if (editing) setForm({
      title: editing.title,
      targetAmount: editing.target_amount,
      savedAmount: editing.saved_amount,
      deadline: editing.deadline || '',
    });
    else setForm({ title: '', targetAmount: '', savedAmount: '', deadline: '' });
  }, [editing, open]);

  async function submit(e) {
    e.preventDefault();
    try {
      const payload = {
        title: form.title,
        targetAmount: Number(form.targetAmount),
        savedAmount: Number(form.savedAmount) || 0,
        deadline: form.deadline || null,
      };
      if (editing) await api.savings.update(editing.id, payload);
      else await api.savings.create(payload);
      toast.success(editing ? 'Updated' : 'Goal added');
      onSaved();
    } catch (err) { toast.error('Failed', err.message); }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit goal' : 'Add savings goal'}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={submit}>{editing ? 'Save' : 'Add'}</Button>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-3">
        <Input label="Goal title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Emergency fund, Vacation…" />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Target amount" required type="number" min="0" step="1" value={form.targetAmount} onChange={(e) => setForm({ ...form, targetAmount: e.target.value })} />
          <Input label="Already saved" type="number" min="0" step="1" value={form.savedAmount} onChange={(e) => setForm({ ...form, savedAmount: e.target.value })} />
        </div>
        <Input label="Deadline (optional)" type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
      </form>
    </Modal>
  );
}
