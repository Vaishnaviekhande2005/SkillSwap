import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { useState } from 'react';
import { Logo } from '@/components/Logo';
import { Button, Field, Input, useForm } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

export default function LoginPage() {
  const { login } = useAuth();
  const { success, error: showError } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from ?? '/dashboard';

  const { values, errors, handleChange, handleSubmit } = useForm(
    { email: '', password: '' },
    (v) => {
      const errs: Record<string, string> = {};
      if (!v.email.trim()) errs.email = 'Email is required.';
      else if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) errs.email = 'Enter a valid email address.';
      if (!v.password) errs.password = 'Password is required.';
      return errs;
    }
  );

  const onSubmit = async (v: { email: string; password: string }) => {
    setSubmitting(true);
    try {
      await login(v.email, v.password);
      success('Welcome back! You are signed in.');
      navigate(redirectTo, { replace: true });
    } catch (submitError) {
      showError(submitError instanceof Error ? submitError.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <header className="border-b border-gray-100 bg-white px-4 py-4 sm:px-6">
        <Logo />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <div className="rounded-2xl border border-gray-100 bg-white p-8 shadow-sm">
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">Welcome back</h1>
            <p className="mt-2 text-sm text-gray-600">Sign in to your SkillSwap account to continue.</p>
            <form className="mt-8 space-y-5" onSubmit={(e) => handleSubmit(e, onSubmit)} noValidate>
              <Field label="Email" error={errors.email}>
                <Input
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  value={values.email}
                  onChange={handleChange}
                  error={!!errors.email}
                  autoComplete="email"
                />
              </Field>
              <Field label="Password" error={errors.password}>
                <Input
                  name="password"
                  type="password"
                  placeholder="Your password"
                  value={values.password}
                  onChange={handleChange}
                  error={!!errors.password}
                  autoComplete="current-password"
                />
              </Field>
              <div className="-mt-2 text-right">
                <Link to="/forgot-password" className="text-sm font-semibold text-indigo-600 hover:text-indigo-700">
                  Forgot Password?
                </Link>
              </div>
              <Button type="submit" className="w-full py-3" disabled={submitting}>
                <LogIn className="h-4 w-4" />
                {submitting ? 'Signing in…' : 'Sign in'}
              </Button>
            </form>
          </div>
          <p className="mt-6 text-center text-sm text-gray-600">
            New to SkillSwap?{' '}
            <Link to="/register" className="font-semibold text-indigo-600 hover:text-indigo-700">
              Create an account
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
