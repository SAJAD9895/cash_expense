import { useEffect, useState, useMemo } from 'react';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../store/auth';
import { formatMoney, todayStr, monthStr, monthLabel } from '../lib/utils';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Input, Select, Textarea } from '../components/ui/Input';
import { Card, CardHeader } from '../components/ui/Card';
import { PageHeader } from '../components/PageHeader';
import { Empty } from '../components/ui/Empty';
import { toast, notifyBrowser } from '../components/ui/Toast';

const CATS = ['Food', 'Travel', 'Shopping', 'Medical', 'Entertainment', 'Bills', 'Education', 'Other'];
const METHODS = ['Cash', 'UPI', 'Card', 'Wallet', 'Other'];

export function DailyExpenses() {
  const cur = useAuth((s) => s.user?.currency) || 'INR';
  const [items, setItems] = useState([]);
  const [month, setMonth] = useState(monthStr());
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [openForm, setOpenForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [budget, setBudget] = useState(null);

  async function load() {
    const [a, b] = await Promise.all([
      api.daily.list({ month, q, category }),
      api.budget.get(),
    ]);
    setItems(a.items);
    setBudget(b);
  }
  useEffect(() => { load(); }, [month, q, category]);

  const total = items.reduce((a, b) => a + b.amount, 0);

  // Group by date for calendar-ish view
  const byDay = useMemo(() => {
    const map = {};
    for (const it of items) {
      (map[it.date] = map[it.date] || []).push(it);
    }
    return Object.entries(map).sort((a, b) => b[0].localeCompare(a[0]));
  }, [items]);

  async function onDelete(id) {
    if (!confirm('Delete this entry?')) return;
    await api.daily.remove(id);
    toast.success('Deleted');
    load();
  }

  async function quickAdd() {
    const amountStr = prompt('Quick add — amount?');
    if (!amountStr) return;
    const amount = Number(amountStr);
    if (!amount || amount <= 0) return toast.error('Invalid amount');
    try {
      await api.daily.create({ amount, category: 'Other', description: 'Quick add', date: todayStr(), paymentMethod: 'Cash' });
      toast.success('Added');
      load();
      await checkBudget();
    } catch (err) { toast.error('Failed', err.message); }
  }

  async function checkBudget() {
    const b = await api.budget.get();
    setBudget(b);
    if (b.dailyLimit > 0) {
      if (b.percent >= 100) {
        toast.error('Budget Limit Reached!', 'Try to avoid extra spending today.');
        notifyBrowser('Budget Limit Reached!', 'Try to avoid extra spending today.');
      } else if (b.percent >= 80) {
        toast.warning('Budget warning', `You have used ${Math.round(b.percent)}% of today's budget.`);
        notifyBrowser('Budget warning', `You have used ${Math.round(b.percent)}% of today's budget.`);
      }
    }
  }

  return (
    <div>
      <PageHeader
        title="Daily Expenses"
        subtitle={`${formatMoney(total, cur)} this period`}
        action={
          <>
            <Button variant="outline" onClick={quickAdd}>⚡ Quick add</Button>
            <Button onClick={() => { setEditing(null); setOpenForm(true); }}>
              <Plus className="size-4" /> Add Expense
            </Button>
          </>
        }
      />

      <div className="grid lg:grid-cols-4 gap-3 mb-4">
        <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
        <Select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {CATS.map((c) => <option key={c}>{c}</option>)}
        </Select>
        <div className="relative lg:col-span-2">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-subink" />
          <input
            className="input pl-9"
            placeholder="Search description…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </div>

      <Card>
        {byDay.length === 0 ? (
          <Empty
            title="No expenses for this filter"
            action={
              <Button onClick={() => { setEditing(null); setOpenForm(true); }}>
                <Plus className="size-4" /> Add expense
              </Button>
            }
          />
        ) : (
          <div className="space-y-5">
            {byDay.map(([date, entries]) => (
              <div key={date}>
                <div className="flex items-center justify-between mb-2 text-sm">
                  <p className="font-medium">{date}</p>
                  <span className="text-subink">{formatMoney(entries.reduce((a, b) => a + b.amount, 0), cur)}</span>
                </div>
                <div className="rounded-xl border border-border divide-y divide-border">
                  {entries.map((it) => (
                    <div key={it.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{it.description || it.category}</p>
                        <p className="text-xs text-subink">
                          <span className="chip mr-1">{it.category}</span>
                          {it.payment_method && <span className="text-subink">{it.payment_method}</span>}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">{formatMoney(it.amount, cur)}</p>
                      </div>
                      <div className="flex gap-1">
                        <button className="p-1.5 rounded-lg hover:bg-muted" onClick={() => { setEditing(it); setOpenForm(true); }}>
                          <Pencil className="size-4" />
                        </button>
                        <button className="p-1.5 rounded-lg hover:bg-muted text-danger" onClick={() => onDelete(it.id)}>
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <DailyForm
        open={openForm}
        editing={editing}
        onClose={() => setOpenForm(false)}
        onSaved={async () => { setOpenForm(false); await load(); await checkBudget(); }}
      />
    </div>
  );
}

function DailyForm({ open, onClose, onSaved, editing }) {
  const [form, setForm] = useState({
    amount: '', category: 'Food', description: '', date: todayStr(), paymentMethod: 'UPI',
  });
  useEffect(() => {
    if (editing) setForm({
      amount: editing.amount,
      category: editing.category,
      description: editing.description || '',
      date: editing.date,
      paymentMethod: editing.payment_method || 'UPI',
    });
    else setForm({ amount: '', category: 'Food', description: '', date: todayStr(), paymentMethod: 'UPI' });
  }, [editing, open]);

  async function submit(e) {
    e.preventDefault();
    try {
      if (editing) await api.daily.update(editing.id, form);
      else await api.daily.create(form);
      toast.success(editing ? 'Updated' : 'Added');
      onSaved();
    } catch (err) { toast.error('Failed', err.message); }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit expense' : 'Add daily expense'}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={submit}>{editing ? 'Save' : 'Add'}</Button>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Input label="Amount" required type="number" min="0" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          <Select label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {CATS.map((c) => <option key={c}>{c}</option>)}
          </Select>
        </div>
        <Input label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What did you buy?" />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
          <Select label="Payment" value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}>
            {METHODS.map((m) => <option key={m}>{m}</option>)}
          </Select>
        </div>
      </form>
    </Modal>
  );
}
