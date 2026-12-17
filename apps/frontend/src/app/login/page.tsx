'use client';

import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Mail,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { BrandLogo } from '@/components/BrandLogo';
import { AuthUser, saveAuthSession } from '@/lib/client-auth';
import { API_GATEWAY_URL } from '@/lib/config';

type AuthMode = 'login' | 'register' | 'forgot' | 'reset';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [emailPreviewUrl, setEmailPreviewUrl] = useState('');

  const routeForRole = (role: AuthUser['role']) => {
    if (role === 'admin') return '/admin';
    if (role === 'delivery') return '/delivery';
    if (role === 'customer_service') return '/support';
    return '/catalog';
  };

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError('');
    if (next === 'register' || next === 'forgot') {
      setNotice('');
      setEmailPreviewUrl('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setNotice('');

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

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setNotice('');
    setEmailPreviewUrl('');

    try {
      const res = await fetch(`${API_GATEWAY_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      if (res.status === 404) {
        throw new Error(
          'Password reset API is not live on the backend yet. Redeploy auth-service on Railway from the latest repo commit and set SMTP/Resend env vars.',
        );
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || 'Unable to send reset code');
      }

      setNotice(
        data?.message ||
          `If an account exists for ${email}, a 6-digit verification code has been sent.`,
      );
      if (data?.previewUrl) {
        setEmailPreviewUrl(String(data.previewUrl));
      }
      setMode('reset');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send reset code');
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_GATEWAY_URL}/auth/reset-password`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          email,
          code: resetCode.trim(),
          newPassword,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || 'Invalid or expired verification code');
      }

      setResetCode('');
      setNewPassword('');
      setConfirmPassword('');
      setPassword('');
      setEmailPreviewUrl('');
      setNotice(
        data?.message || 'Password updated successfully. You can now sign in.',
      );
      setMode('login');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  const isAuthTabs = mode === 'login' || mode === 'register';

  return (
    <div className="mx-auto max-w-md space-y-5 py-6">
      <div className="text-center">
        <div className="inline-flex justify-center">
          <BrandLogo darkText showTagline href="/" />
        </div>
        <p className="mt-2 text-xs text-slate-600">
          {isAuthTabs
            ? 'Sign in to your account or register a new shopper profile'
            : 'Recover account access securely via email verification'}
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-7 shadow-lg backdrop-blur-md">
        <h1 className="mb-4 text-xl font-black text-slate-900">
          {mode === 'login' && 'Welcome back'}
          {mode === 'register' && 'Create your account'}
          {mode === 'forgot' && 'Forgot your password?'}
          {mode === 'reset' && 'Reset your password'}
        </h1>

        {isAuthTabs && (
          <div className="mb-5 flex gap-1.5 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`flex-1 rounded-lg py-1.5 text-xs font-bold ${
                mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`flex-1 rounded-lg py-1.5 text-xs font-bold ${
                mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Create Account
            </button>
          </div>
        )}

        {notice && (
          <div className="mb-4 space-y-2 rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs font-medium text-teal-900">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
              <span>{notice}</span>
            </div>
            {emailPreviewUrl && (
              <a
                href={emailPreviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-teal-800 shadow-sm ring-1 ring-teal-200 hover:bg-teal-100"
              >
                <span>Open Test Email Inbox</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        )}

        {isAuthTabs && (
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-bold text-slate-700">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700">Email</label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-700">Password</label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-xs font-bold text-teal-700 hover:text-teal-800 hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                type="password"
                required
                minLength={6}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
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
        )}

        {mode === 'forgot' && (
          <form onSubmit={handleForgotSubmit} className="space-y-4">
            <p className="text-xs leading-relaxed text-slate-600">
              Enter your registered email address and we will send a 6-digit verification
              code so you can set a new password.
            </p>

            <div>
              <label className="block text-xs font-bold text-slate-700">
                Account Email
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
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
              <Mail className="h-4 w-4" />
              <span>{loading ? 'Sending code...' : 'Send Reset Code to Email'}</span>
            </button>

            <div className="flex items-center justify-between pt-1 text-xs">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-slate-900"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Sign In</span>
              </button>
              <button
                type="button"
                onClick={() => switchMode('reset')}
                className="font-bold text-teal-700 hover:underline"
              >
                Already have a code?
              </button>
            </div>
          </form>
        )}

        {mode === 'reset' && (
          <form onSubmit={handleResetSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700">
                Account Email
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">
                6-Digit Code from Email
              </label>
              <input
                type="text"
                required
                inputMode="numeric"
                maxLength={6}
                minLength={6}
                value={resetCode}
                onChange={(e) => setResetCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-base font-bold tracking-[0.35em] focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">
                New Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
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
              <KeyRound className="h-4 w-4" />
              <span>{loading ? 'Updating password...' : 'Update Password'}</span>
            </button>

            <div className="flex items-center justify-between pt-1 text-xs">
              <button
                type="button"
                onClick={() => switchMode('forgot')}
                className="font-bold text-teal-700 hover:underline"
              >
                Resend code
              </button>
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-slate-900"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Sign In</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
