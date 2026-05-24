import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../store/auth';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { toast } from '../components/ui/Toast';
import { LogIn } from 'lucide-react';

export function Login() {
  const [email, setEmail] = useState('demo@family.app');
  const [password, setPassword] = useState('demo1234');
  const [loading, setLoading] = useState(false);
  const login = useAuth((s) => s.login);
  const nav = useNavigate();

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      nav('/');
    } catch (err) {
      toast.error('Login failed', err.message);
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
            <p className="font-semibold">Family Finance</p>
            <p className="text-xs text-subink">Login to your account</p>
          </div>
        </div>
        <form onSubmit={submit} className="space-y-4">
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
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <Button type="submit" disabled={loading} className="w-full">
            <LogIn className="size-4" />
            {loading ? 'Signing in…' : 'Sign in'}
          </Button>
          <button
            type="button"
            onClick={() => toast.info('Google login', 'Add your Google OAuth client ID to enable this.')}
            className="btn-outline w-full"
          >
            Continue with Google
          </button>
        </form>
        <div className="flex justify-between mt-5 text-sm">
          <Link to="/signup" className="text-brand hover:underline">Create account</Link>
          <button
            onClick={() => toast.info('Reset link sent', 'Check your email if an account exists.')}
            className="text-subink hover:text-ink"
          >
            Forgot password?
          </button>
        </div>
        <p className="mt-6 text-xs text-subink text-center">
          Demo: demo@family.app / demo1234
        </p>
      </div>
    </div>
  );
}
