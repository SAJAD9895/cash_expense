import { useState } from 'react';
import { api } from '../lib/api';
import { useAuth } from '../store/auth';
import { useTheme } from '../store/theme';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { PageHeader } from '../components/PageHeader';
import { Input, Select } from '../components/ui/Input';
import { toast, ensureNotificationPermission } from '../components/ui/Toast';

const CURRENCIES = [
  ['INR', '₹ Indian Rupee'],
  ['USD', '$ US Dollar'],
  ['EUR', '€ Euro'],
  ['GBP', '£ British Pound'],
  ['AED', 'د.إ UAE Dirham'],
  ['SAR', '﷼ Saudi Riyal'],
  ['AUD', 'A$ Australian Dollar'],
  ['CAD', 'C$ Canadian Dollar'],
  ['JPY', '¥ Japanese Yen'],
  ['PKR', '₨ Pakistani Rupee'],
];

export function Settings() {
  const { user, updateUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const [name, setName] = useState(user?.name || '');
  const [currency, setCurrency] = useState(user?.currency || 'INR');
  const [notifyBrowser, setNotify] = useState(user?.notifyBrowser ?? true);
  const [resetDay, setResetDay] = useState(user?.monthlyResetDay || 1);

  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');

  async function saveProfile() {
    try {
      await updateUser({ name, currency, notifyBrowser, monthlyResetDay: Number(resetDay) });
      if (notifyBrowser) await ensureNotificationPermission();
      toast.success('Settings saved');
    } catch (err) { toast.error('Failed', err.message); }
  }

  async function changePw() {
    if (!curPw || !newPw) return toast.error('Fill both fields');
    try {
      await api.changePassword({ currentPassword: curPw, newPassword: newPw });
      toast.success('Password changed');
      setCurPw(''); setNewPw('');
    } catch (err) { toast.error('Failed', err.message); }
  }

  return (
    <div>
      <PageHeader title="Settings" subtitle="Manage your account and preferences" />

      <div className="grid lg:grid-cols-2 gap-4">
        <Card>
          <h3 className="font-semibold mb-4">Profile</h3>
          <div className="space-y-3">
            <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} />
            <Input label="Email" value={user?.email} disabled />
            <Select label="Currency" value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {CURRENCIES.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
            </Select>
            <Input label="Monthly reset day" type="number" min="1" max="28" value={resetDay} onChange={(e) => setResetDay(e.target.value)} />
            <Button onClick={saveProfile}>Save changes</Button>
          </div>
        </Card>

        <Card>
          <h3 className="font-semibold mb-4">Appearance</h3>
          <div className="grid grid-cols-2 gap-2">
            {['light', 'dark'].map((t) => (
              <button
                key={t}
                onClick={() => setTheme(t)}
                className={`card p-4 text-left capitalize ${theme === t ? 'ring-2 ring-brand' : ''}`}
              >
                <div className={`mb-2 h-10 rounded-lg ${t === 'dark' ? 'bg-slate-900' : 'bg-slate-100'}`} />
                <p className="text-sm font-medium">{t} theme</p>
              </button>
            ))}
          </div>

          <h3 className="font-semibold mt-6 mb-3">Notifications</h3>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={notifyBrowser} onChange={(e) => setNotify(e.target.checked)} />
            Browser notifications for budget alerts and bills
          </label>
        </Card>

        <Card>
          <h3 className="font-semibold mb-4">Change password</h3>
          <div className="space-y-3">
            <Input label="Current password" type="password" value={curPw} onChange={(e) => setCurPw(e.target.value)} />
            <Input label="New password" type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} />
            <Button variant="outline" onClick={changePw}>Update password</Button>
          </div>
        </Card>

        <Card>
          <h3 className="font-semibold mb-1">Plan</h3>
          <p className="text-sm text-subink mb-4">
            Current plan: <span className="chip">{user?.plan || 'free'}</span>
          </p>
          <div className="rounded-xl bg-muted p-4">
            <p className="font-medium">Premium</p>
            <ul className="mt-2 text-sm text-subink list-disc list-inside space-y-1">
              <li>Unlimited reports</li>
              <li>AI spending analysis</li>
              <li>Expense predictions</li>
              <li>Smart saving suggestions</li>
            </ul>
            <Button
              className="mt-4"
              onClick={() => toast.info('Coming soon', 'Stripe checkout is wired in the backend env (STRIPE_SECRET_KEY).')}
            >
              Upgrade to Premium
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
