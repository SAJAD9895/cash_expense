import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, RefreshCw } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../store/auth';
import { formatMoney, monthStr, todayStr, monthLabel } from '../lib/utils';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Input, Select, Textarea } from '../components/ui/Input';
import { Card } from '../components/ui/Card';
import { PageHeader } from '../components/PageHeader';
import { Empty } from '../components/ui/Empty';
import { toast } from '../components/ui/Toast';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
} from 'recharts';

const CATS = ['Salary', 'Business', 'Freelance', 'Rental', 'Investment', 'Other'];

export function Income() {
  const cur = useAuth((s) => s.user?.currency) || 'INR';
  const [items, setItems] = useState([]);
  const [month, setMonth] = useState(monthStr());
  const [openForm, setOpenForm] = useState(false);
  const [editing, setEditing] = useState(null);

  async function load() {
    const { items } = await api.income.list(month);
    setItems(items);
  }
  useEffect(() => { load(); }, [month]);

  const total = items.reduce((a, b) => a + b.amount, 0);

  async function onDelete(id) {
    if (!confirm('Delete this income entry?')) return;
    await api.income.remove(id);
    toast.success('Deleted');
    load();
  }

  // group by category for the chart
  const byCat = Object.values(
    items.reduce((acc, it) => {
      const k = it.category || 'Other';
      acc[k] = acc[k] || { category: k, total: 0 };
      acc[k].total += it.amount;
      return acc;
    }, {})
  );

  return (
    <div>
      <PageHeader
        title="Monthly Income"
        subtitle={`Total for ${monthLabel(month)}: ${formatMoney(total, cur)}`}
        action={
          <>
            <Input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="h-10"
            />
            <Button onClick={() => { setEditing(null); setOpenForm(true); }}>
              <Plus className="size-4" /> Add Income
            </Button>
          </>
        }
      />

      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          {items.length === 0 ? (
            <Empty
              title="No income for this month"
              subtitle="Add a salary, freelance, or rental income to get started."
              action={
                <Button onClick={() => { setEditing(null); setOpenForm(true); }}>
                  <Plus className="size-4" /> Add Income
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
                    <th className="py-2 px-2">Date</th>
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
                      <td className="py-2.5 px-2">
                        <span className="chip">{it.category || '—'}</span>
                        {it.recurring ? <span className="chip ml-1"><RefreshCw className="size-3" /> Monthly</span> : null}
                      </td>
                      <td className="py-2.5 px-2 text-subink">{it.date}</td>
                      <td className="py-2.5 px-2 text-right font-medium">{formatMoney(it.amount, cur)}</td>
                      <td className="py-2.5 px-2 text-right">
                        <div className="flex justify-end gap-1">
                          <button className="p-1.5 rounded-lg hover:bg-muted" onClick={() => { setEditing(it); setOpenForm(true); }}>
                            <Pencil className="size-4" />
                          </button>
                          <button className="p-1.5 rounded-lg hover:bg-muted text-danger" onClick={() => onDelete(it.id)}>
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
          <h3 className="font-semibold mb-3">By category</h3>
          {byCat.length === 0 ? (
            <Empty title="No data" />
          ) : (
            <div className="h-64">
              <ResponsiveContainer>
                <BarChart data={byCat} layout="vertical" margin={{ left: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" hide />
                  <YAxis dataKey="category" type="category" fontSize={12} width={80} />
                  <Tooltip formatter={(v) => formatMoney(v, cur)} />
                  <Bar dataKey="total" fill="rgb(var(--brand))" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      <IncomeForm
        open={openForm}
        editing={editing}
        onClose={() => setOpenForm(false)}
        onSaved={() => { setOpenForm(false); load(); }}
      />
    </div>
  );
}

function IncomeForm({ open, onClose, onSaved, editing }) {
  const [form, setForm] = useState({
    title: '', amount: '', category: 'Salary', date: todayStr(), recurring: false, notes: '',
  });
  useEffect(() => {
    if (editing) {
      setForm({
        title: editing.title,
        amount: editing.amount,
        category: editing.category || 'Salary',
        date: editing.date,
        recurring: !!editing.recurring,
        notes: editing.notes || '',
      });
    } else {
      setForm({ title: '', amount: '', category: 'Salary', date: todayStr(), recurring: false, notes: '' });
    }
  }, [editing, open]);

  async function submit(e) {
    e.preventDefault();
    try {
      if (editing) await api.income.update(editing.id, form);
      else await api.income.create(form);
      toast.success(editing ? 'Updated' : 'Income added');
      onSaved();
    } catch (err) { toast.error('Failed', err.message); }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit income' : 'Add income'}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={submit}>{editing ? 'Save' : 'Add'}</Button>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-3">
        <Input label="Title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Salary, Freelance project…" />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Amount" required type="number" min="0" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          <Select label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {CATS.map((c) => <option key={c}>{c}</option>)}
          </Select>
        </div>
        <Input label="Date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.recurring} onChange={(e) => setForm({ ...form, recurring: e.target.checked })} />
          Recurring monthly income
        </label>
        <Textarea label="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
      </form>
    </Modal>
  );
}
