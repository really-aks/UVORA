import { AlertCircle, Eye, EyeOff, Loader2, Lock } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { loginAdmin } from '../../lib/admin/adminApi';

interface AdminLoginPageProps {
  notice?: string | null;
  onAuthenticated: (expiresAt: string) => void;
}

export function AdminLoginPage({ notice, onAuthenticated }: AdminLoginPageProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setError(null);

    if (!password) {
      setError('Enter the administrator password to continue.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await loginAdmin(password);
      if (result.ok && result.data.authenticated) {
        setPassword('');
        onAuthenticated(result.data.expiresAt);
        return;
      }
      if (!result.ok) {
        setError(result.message);
      } else {
        setError('Unable to sign in right now.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-10rem)] flex items-center justify-center">
      <section
        aria-labelledby="admin-login-heading"
        className="w-full max-w-sm rounded-[14px] border border-slate-200 dark:border-white/10 bg-white dark:bg-[#101622] p-6 sm:p-7 space-y-6"
      >
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0F766E] dark:text-[#2DD4BF]">
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Private administration</span>
          </div>
          <h1
            id="admin-login-heading"
            className="font-display text-2xl font-bold tracking-[-0.025em] text-[#0F141E] dark:text-white"
          >
            UVORA Admin
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Enter the administrator password to access the Contact and Feedback inbox.
          </p>
        </div>

        {notice && !error && (
          <div
            role="status"
            className="rounded-[10px] border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3.5 py-2.5 text-xs text-slate-700 dark:text-slate-300"
          >
            {notice}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="uvora-admin-password"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="uvora-admin-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                autoFocus
                required
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'uvora-admin-login-error' : undefined}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Enter administrator password"
                className="w-full min-h-[44px] pl-3.5 pr-12 rounded-[8px] border border-slate-300 dark:border-white/15 bg-[#F8F9FB] dark:bg-[#090D14] text-base sm:text-sm text-[#0F141E] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] dark:focus:ring-[#2DD4BF]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="absolute right-0 top-0 h-[44px] w-[44px] flex items-center justify-center text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#2DD4BF] rounded-r-[8px] cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <div aria-live="polite">
            {error && (
              <div
                id="uvora-admin-login-error"
                role="alert"
                className="rounded-[10px] border border-[#C23B2B]/35 bg-[#C23B2B]/10 px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#7F1D1D] dark:text-[#FECACA]"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[44px] rounded-[8px] bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:hover:bg-[#2DD4BF] text-white dark:text-[#042F2E] text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-55 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#2DD4BF] dark:focus-visible:ring-offset-[#101622] cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Signing in…</span>
              </>
            ) : (
              <span>Sign in</span>
            )}
          </button>
        </form>
      </section>
    </div>
  );
}
