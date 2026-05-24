import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../store/auth';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { toast } from '../components/ui/Toast';
import { UserPlus } from 'lucide-react';

export function Signup() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const signup = useAuth((s) => s.signup);
  const nav = useNavigate();

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      await signup(email, password, name);
      toast.success('Welcome!', 'Your account is ready.');
      nav('/');
    } catch (err) {
      toast.error('Signup failed', err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-md card p-6 sm:p-8">
        <div className="flex items-center gap-2 mb-6">
          <div className="size-10 rounded-xl bg-brand text-brand-fg flex items-center justify-center text-lg font-bold">₹</div>
          <div>
            <p className="font-semibold">Create your account</p>
            <p className="text-xs text-subink">Start managing your family money</p>
          </div>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <Input label="Full name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Input
            label="Password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            placeholder="At least 6 characters"
          />
          <Button type="submit" disabled={loading} className="w-full">
            <UserPlus className="size-4" />
            {loading ? 'Creating…' : 'Create account'}
          </Button>
        </form>
        <p className="mt-5 text-sm text-center text-subink">
          Already have an account? <Link to="/login" className="text-brand hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
