import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useAuth } from '../store/auth';
import { formatMoney } from '../lib/utils';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { PageHeader } from '../components/PageHeader';
import { Input } from '../components/ui/Input';
import { toast, notifyBrowser, ensureNotificationPermission } from '../components/ui/Toast';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';

export function Budget() {
  const cur = useAuth((s) => s.user?.currency) || 'INR';
  const [budget, setBudget] = useState(null);
  const [limit, setLimit] = useState(0);

  async function load() {
    const b = await api.budget.get();
    setBudget(b);
    setLimit(b.dailyLimit);
  }
  useEffect(() => { load(); }, []);

  async function save() {
    await api.budget.update({ dailyLimit: Number(limit) });
    toast.success('Daily budget saved');
    await load();
  }

  if (!budget) return null;

  const pct = budget.dailyLimit > 0 ? Math.min(100, (budget.spentToday / budget.dailyLimit) * 100) : 0;
  const over = budget.spentToday > budget.dailyLimit && budget.dailyLimit > 0;
  const color = over ? 'bg-danger' : pct >= 80 ? 'bg-warn' : 'bg-success';

  return (
    <div>
      <PageHeader
        title="Daily Budget"
        subtitle="Set your daily spending limit and get smart warnings"
      />

      <div className="grid lg:grid-cols-2 gap-4">
        <Card>
          <h3 className="font-semibold mb-1">Set daily budget</h3>
          <p className="text-sm text-subink mb-4">You'll get alerts at 80% and at 100%.</p>
          <div className="flex gap-2">
            <input
              type="number"
              min="0"
              step="1"
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
              className="input"
              placeholder="e.g. 500"
            />
            <Button onClick={save}>Save</Button>
          </div>
          <Button
            variant="outline"
            className="mt-3 w-full"
            onClick={async () => {
              const status = await ensureNotificationPermission();
              if (status === 'granted') {
                notifyBrowser('Notifications enabled', 'You will get budget alerts here.');
                toast.success('Notifications enabled');
              } else {
                toast.info('Notifications', `Permission: ${status}`);
              }
            }}
          >
            Enable browser notifications
          </Button>
        </Card>

        <Card>
          <h3 className="font-semibold mb-1">Today</h3>
          <p className="text-sm text-subink mb-4">
            {budget.dailyLimit > 0
              ? `${formatMoney(budget.spentToday, cur)} spent of ${formatMoney(budget.dailyLimit, cur)}`
              : 'No daily budget set yet.'}
          </p>
          <div className="h-6 rounded-full bg-muted overflow-hidden">
            <div className={`h-full ${color} transition-all`} style={{ width: `${pct}%` }} />
          </div>
          <div className="flex items-center justify-between mt-3 text-sm">
            <span className="text-subink">{Math.round(pct)}% used</span>
            <span className={over ? 'text-danger font-medium' : 'text-success font-medium'}>
              {over
                ? `Over by ${formatMoney(Math.abs(budget.remaining), cur)}`
                : `Left: ${formatMoney(budget.remaining, cur)}`}
            </span>
          </div>
          {budget.dailyLimit > 0 && (
            <div className="mt-4 space-y-2">
              {pct >= 100 ? (
                <Alert tone="danger" icon={AlertTriangle} message="Budget Limit Reached! Try to avoid extra spending today." />
              ) : pct >= 80 ? (
                <Alert tone="warn" icon={AlertTriangle} message={`Warning: You have used ${Math.round(pct)}% of today's budget.`} />
              ) : (
                <Alert tone="success" icon={CheckCircle2} message="You're within your budget — great job!" />
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

function Alert({ tone, icon: Icon, message }) {
  const tones = {
    danger: 'bg-danger/10 text-danger',
    warn: 'bg-warn/10 text-warn',
    success: 'bg-success/10 text-success',
  };
  return (
    <div className={`rounded-xl px-3 py-2.5 text-sm flex items-center gap-2 ${tones[tone]}`}>
      <Icon className="size-4 shrink-0" />
      {message}
    </div>
  );
}
