'use client';

import {
  Headphones,
  Shield,
  ShieldCheck,
  Truck,
  User,
  UserPlus,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { BrandLogo } from '@/components/BrandLogo';
import { AuthUser, saveAuthSession } from '@/lib/client-auth';
import { API_GATEWAY_URL } from '@/lib/config';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('shehab.customer@gmail.com');
  const [password, setPassword] = useState('Customer123!');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const routeForRole = (role: AuthUser['role']) => {
    if (role === 'admin') return '/admin';
    if (role === 'delivery') return '/delivery';
    if (role === 'customer_service') return '/support';
    return '/catalog';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const body =
        mode === 'login' ? { email, password } : { fullName, email, password };

      const res = await fetch(`${API_GATEWAY_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.message || 'Authentication failed');
      }

      saveAuthSession(data.accessToken, data.user);
      router.push(routeForRole(data.user.role));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in right now');
    } finally {
      setLoading(false);
    }
  };

  const demoAccounts = [
    {
      label: 'Customer',
      hint: '@gmail.com',
      email: 'shehab.customer@gmail.com',
      pass: 'Customer123!',
      icon: User,
    },
    {
      label: 'Admin',
      hint: '@outlook.com',
      email: 'shehab.admin@outlook.com',
      pass: 'Admin123!',
      icon: Shield,
    },
    {
      label: 'Delivery',
      hint: '@yahoo.com',
      email: 'shehab.delivery@yahoo.com',
      pass: 'Delivery123!',
      icon: Truck,
    },
    {
      label: 'Customer Service',
      hint: '@hotmail.com',
      email: 'shehab.support@hotmail.com',
      pass: 'Support123!',
      icon: Headphones,
    },
  ];

  return (
    <div className="mx-auto max-w-md space-y-5 py-4">
      <div className="text-center">
        <div className="inline-flex justify-center">
          <BrandLogo darkText showTagline href="/" />
        </div>
        <p className="mt-2 text-xs text-slate-600">
          Sign in with Gmail, Yahoo, Outlook, or Hotmail
        </p>
      </div>

      <div className="rounded-2xl border border-violet-100/90 bg-white/90 p-7 shadow-lg backdrop-blur-md">
        <h1 className="mb-4 text-xl font-black text-slate-900">
          {mode === 'login' ? 'Welcome back' : 'Create your account'}
        </h1>

        <div className="mb-5 flex gap-1.5 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`flex-1 rounded-lg py-1.5 text-xs font-bold ${
              mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`flex-1 rounded-lg py-1.5 text-xs font-bold ${
              mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-bold text-slate-700">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Shehab Ahmed"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-600/15"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@gmail.com / @yahoo.com / @outlook.com"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-600/15"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-600/15"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="store-btn-accent flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold shadow-sm disabled:opacity-50"
          >
            {mode === 'login' ? (
              <ShieldCheck className="h-4 w-4" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}
            <span>
              {loading
                ? 'Signing in...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account & Sign In'}
            </span>
          </button>
        </form>

        <div className="mt-6 border-t border-slate-100 pt-4">
          <div className="text-xs font-bold text-slate-500">Quick Role Access:</div>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {demoAccounts.map((acc) => (
              <button
                key={acc.label}
                type="button"
                onClick={() => {
                  setMode('login');
                  setEmail(acc.email);
                  setPassword(acc.pass);
                }}
                className="flex flex-col items-start rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left transition hover:border-violet-400 hover:bg-violet-50"
              >
                <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <acc.icon className="h-3.5 w-3.5 text-violet-700" />
                  <span>{acc.label}</span>
                </span>
                <span className="mt-0.5 text-[10px] font-medium text-slate-500">
                  {acc.hint}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
