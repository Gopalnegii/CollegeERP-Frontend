import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Clock, Eye, EyeOff, GraduationCap, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { getRoleHomePath, useAuth } from '@/features/auth/auth-context';
import { applyApiFieldErrors, isApiClientError } from '@/lib/error-mapper';
import { Button } from '@/components/ui/button';
import { FormField, Input } from '@/components/ui/input';
import { API_BASE_URL } from '@/api/client';

const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required.').email('Invalid email address format.'),
  password: z.string().min(8, 'Password must be at least 8 characters long.'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const { login, isAuthenticated, session } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [retrySeconds, setRetrySeconds] = useState(0);

  const reason = searchParams.get('reason');
  const fromState = (location.state as { from?: string } | null)?.from;

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  // Redirect already-authenticated users to their role home
  useEffect(() => {
    if (isAuthenticated && session) {
      navigate(getRoleHomePath(session.role), { replace: true });
    }
  }, [isAuthenticated, session, navigate]);

  // Live countdown timer for 429 Too Many Requests (5 req/min/IP)
  useEffect(() => {
    if (retrySeconds <= 0) return;
    const timer = window.setInterval(() => {
      setRetrySeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [retrySeconds]);

  const onSubmit = async (values: LoginFormValues) => {
    if (retrySeconds > 0) return;
    setFormError(null);
    try {
      const nextSession = await login(values);
      toast.success(`Welcome back, ${nextSession.email}`);
      const target =
        fromState && fromState !== '/login' ? fromState : getRoleHomePath(nextSession.role);
      navigate(target, { replace: true });
    } catch (err) {
      if (isApiClientError(err)) {
        if (err.isRateLimited) {
          setRetrySeconds(err.retryAfterSeconds ?? 60);
          setFormError(err.message);
          return;
        }
        const mapped = applyApiFieldErrors(err, setError, ['email', 'password']);
        if (mapped === 0) {
          setFormError(err.message);
        }
      } else {
        setFormError('Unable to sign in. Please check your connection and try again.');
      }
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left Enterprise Brand Panel */}
      <div className="hidden flex-col justify-between bg-slate-900 p-10 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500 text-white shadow-md">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight">CollegeERP</p>
            <p className="text-xs text-slate-400">Enterprise Academic Management</p>
          </div>
        </div>

        <div className="max-w-md space-y-6">
          <h1 className="text-3xl font-bold leading-tight tracking-tight">
            Unified campus operations for administrators, faculty, and students.
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            Manage departments, academic programs, semesters, student records, faculty directories,
            and role-based access control from one secure portal.
          </p>
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="rounded-xl border border-slate-800 bg-slate-800/50 p-4">
              <ShieldCheck className="h-5 w-5 text-indigo-400" />
              <p className="mt-2 text-xs font-semibold text-white">Strict RBAC</p>
              <p className="mt-0.5 text-xs text-slate-400">
                Role-isolated workspaces with short-lived JWT enforcement.
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-800/50 p-4">
              <Clock className="h-5 w-5 text-emerald-400" />
              <p className="mt-2 text-xs font-semibold text-white">Live Session Guard</p>
              <p className="mt-0.5 text-xs text-slate-400">
                Real-time token expiry countdown and brute-force rate-limit protection.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-800 pt-5 text-xs text-slate-400">
          <span>ASP.NET Core (.NET 10) Connected</span>
          <span className="font-mono text-slate-500">{API_BASE_URL}</span>
        </div>
      </div>

      {/* Right Login Form Panel */}
      <div className="flex items-center justify-center bg-slate-50 p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <GraduationCap className="h-5 w-5" />
            </div>
            <span className="text-base font-bold text-slate-900">CollegeERP</span>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Sign in to your account</h2>
              <p className="mt-1 text-sm text-slate-500">
                Enter your institutional credentials to access your workspace.
              </p>
            </div>

            {/* Session Expired / Password Changed Notice */}
            {reason === 'expired' && (
              <div
                role="status"
                className="mt-4 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"
              >
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div>
                  <p className="font-semibold">Session expired</p>
                  <p className="mt-0.5">
                    Your 5-minute security session ended. Please sign in again to continue.
                  </p>
                </div>
              </div>
            )}

            {reason === 'password_changed' && (
              <div
                role="status"
                className="mt-4 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900"
              >
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <div>
                  <p className="font-semibold">Password updated</p>
                  <p className="mt-0.5">Sign in with your new password to start a fresh session.</p>
                </div>
              </div>
            )}

            {/* 429 Rate Limit Countdown Banner */}
            {retrySeconds > 0 && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900"
              >
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <div>
                  <p className="font-semibold">Too many login attempts (429)</p>
                  <p className="mt-0.5">
                    Login is rate-limited to 5 attempts per minute. You can try again in{' '}
                    <span className="font-mono font-bold">{retrySeconds}s</span>.
                  </p>
                </div>
              </div>
            )}

            {/* General Form Error */}
            {formError && retrySeconds === 0 && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <p>{formError}</p>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
              <FormField label="Email Address" htmlFor="login-email" required error={errors.email?.message}>
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="admin@college.edu"
                  error={errors.email?.message}
                  {...register('email')}
                />
              </FormField>

              <FormField
                label="Password"
                htmlFor="login-password"
                required
                error={errors.password?.message}
              >
                <div className="relative">
                  <Input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Minimum 8 characters"
                    className="pr-10"
                    error={errors.password?.message}
                    {...register('password')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </FormField>

              <Button
                type="submit"
                size="lg"
                loading={isSubmitting}
                disabled={retrySeconds > 0}
                className="mt-2 w-full"
              >
                {retrySeconds > 0 ? `Retry in ${retrySeconds}s` : 'Sign In'}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
