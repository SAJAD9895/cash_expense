import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, AlertTriangle } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../store/auth';
import { formatMoney, colorFor } from '../lib/utils';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Input, Select, Textarea } from '../components/ui/Input';
import { Card } from '../components/ui/Card';
import { PageHeader } from '../components/PageHeader';
import { Empty } from '../components/ui/Empty';
import { toast } from '../components/ui/Toast';
import {
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend,
} from 'recharts';

const CATS = ['Housing', 'Utilities', 'Loan', 'Insurance', 'Education', 'Subscriptions', 'Other'];

export function FixedExpenses() {
  const cur = useAuth((s) => s.user?.currency) || 'INR';
  const [items, setItems] = useState([]);
  const [openForm, setOpenForm] = useState(false);
  const [editing, setEditing] = useState(null);

  async function load() {
    const { items } = await api.fixed.list();
    setItems(items);
  }
  useEffect(() => { load(); }, []);

  const total = items.reduce((a, b) => a + b.amount, 0);
  const byCat = Object.values(
    items.reduce((acc, it) => {
      const k = it.category || 'Other';
      acc[k] = acc[k] || { category: k, total: 0 };
      acc[k].total += it.amount;
      return acc;
    }, {})
  );

  const today = new Date().getDate();
  const upcoming = items.filter((b) => b.due_day && b.due_day >= today && b.due_day - today <= 5);

  return (
    <div>
      <PageHeader
        title="Constant Expenses"
        subtitle={`Total monthly fixed: ${formatMoney(total, cur)}`}
        action={
          <Button onClick={() => { setEditing(null); setOpenForm(true); }}>
            <Plus className="size-4" /> Add Fixed Expense
          </Button>
        }
      />

      {upcoming.length > 0 && (
        <div className="mb-4 card p-4 border-warn/40 bg-warn/5">
          <div className="flex items-center gap-2 mb-2 text-warn">
            <AlertTriangle className="size-4" />
            <p className="font-medium">Upcoming bills</p>
          </div>
          <ul className="text-sm space-y-1">
            {upcoming.map((b) => (
              <li key={b.id} className="flex justify-between">
                <span>{b.title} <span className="text-subink">— due on day {b.due_day}</span></span>
                <span className="font-medium">{formatMoney(b.amount, cur)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          {items.length === 0 ? (
            <Empty
              title="No fixed expenses yet"
              subtitle="Add recurring bills like rent, EMI, school fees…"
              action={
                <Button onClick={() => { setEditing(null); setOpenForm(true); }}>
                  <Plus className="size-4" /> Add Fixed Expense
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-subink border-b border-border">
                    <th className="py-2 px-2">Title</th>
                    <th className="py-2 px-2">Category</th>
                    <th className="py-2 px-2">Due day</th>
                    <th className="py-2 px-2 text-right">Amount</th>
                    <th className="py-2 px-2"></th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((it) => (
                    <tr key={it.id} className="border-b border-border last:border-0">
                      <td className="py-2.5 px-2">
                        <p className="font-medium">{it.title}</p>
                        {it.notes && <p className="text-xs text-subink">{it.notes}</p>}
                      </td>
                      <td className="py-2.5 px-2"><span className="chip">{it.category || '—'}</span></td>
                      <td className="py-2.5 px-2 text-subink">{it.due_day ? `Day ${it.due_day}` : '—'}</td>
                      <td className="py-2.5 px-2 text-right font-medium">{formatMoney(it.amount, cur)}</td>
                      <td className="py-2.5 px-2 text-right">
                        <div className="flex justify-end gap-1">
                          <button className="p-1.5 rounded-lg hover:bg-muted" onClick={() => { setEditing(it); setOpenForm(true); }}>
                            <Pencil className="size-4" />
                          </button>
                          <button className="p-1.5 rounded-lg hover:bg-muted text-danger" onClick={async () => {
                            if (!confirm('Delete?')) return;
                            await api.fixed.remove(it.id); toast.success('Deleted'); load();
                          }}>
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card>
          <h3 className="font-semibold mb-3">Breakdown</h3>
          {byCat.length === 0 ? (
            <Empty title="No data" />
          ) : (
            <div className="h-64">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={byCat} dataKey="total" nameKey="category" cx="50%" cy="50%" innerRadius={40} outerRadius={70}>
                    {byCat.map((_, i) => <Cell key={i} fill={colorFor(i)} />)}
                  </Pie>
                  <Tooltip formatter={(v) => formatMoney(v, cur)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      <FixedForm
        open={openForm}
        editing={editing}
        onClose={() => setOpenForm(false)}
        onSaved={() => { setOpenForm(false); load(); }}
      />
    </div>
  );
}

function FixedForm({ open, onClose, onSaved, editing }) {
  const [form, setForm] = useState({
    title: '', amount: '', category: 'Housing', dueDay: 1, recurring: true, notes: '',
  });
  useEffect(() => {
    if (editing) setForm({
      title: editing.title,
      amount: editing.amount,
      category: editing.category || 'Housing',
      dueDay: editing.due_day || 1,
      recurring: !!editing.recurring,
      notes: editing.notes || '',
    });
    else setForm({ title: '', amount: '', category: 'Housing', dueDay: 1, recurring: true, notes: '' });
  }, [editing, open]);

  async function submit(e) {
    e.preventDefault();
    try {
      const payload = { ...form, dueDay: Number(form.dueDay) || null };
      if (editing) await api.fixed.update(editing.id, payload);
      else await api.fixed.create(payload);
      toast.success(editing ? 'Updated' : 'Added');
      onSaved();
    } catch (err) { toast.error('Failed', err.message); }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit fixed expense' : 'Add fixed expense'}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={submit}>{editing ? 'Save' : 'Add'}</Button>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-3">
        <Input label="Title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="House rent, Internet…" />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Amount" required type="number" min="0" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          <Select label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {CATS.map((c) => <option key={c}>{c}</option>)}
          </Select>
        </div>
        <Input label="Due day of month" type="number" min="1" max="31" value={form.dueDay} onChange={(e) => setForm({ ...form, dueDay: e.target.value })} />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.recurring} onChange={(e) => setForm({ ...form, recurring: e.target.checked })} />
          Auto-recurring monthly
        </label>
        <Textarea label="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
      </form>
    </Modal>
  );
}
