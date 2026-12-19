import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { Button, Field, Input, useForm } from '@/components/ui';
import { Logo } from '@/components/Logo';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

export default function AdminLoginPage() {
  const { currentUser, authLoading, adminLogin } = useAuth();
  const { success, error: showError } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const { values, errors, handleChange, handleSubmit } = useForm(
    { email: '', password: '' },
    (value) => {
      const fieldErrors: Record<string, string> = {};
      if (!value.email.trim()) fieldErrors.email = 'Email is required.';
      else if (!/^\S+@\S+\.\S+$/.test(value.email.trim())) fieldErrors.email = 'Enter a valid email address.';
      if (!value.password) fieldErrors.password = 'Password is required.';
      return fieldErrors;
    }
  );

  if (authLoading) {
    return <p className="p-8 text-center text-sm text-gray-500" role="status">Checking your session…</p>;
  }
  if (currentUser?.role === 'admin') return <Navigate to="/admin" replace />;

  const onSubmit = async (value: { email: string; password: string }) => {
    setSubmitting(true);
    try {
      await adminLogin(value.email, value.password);
      success('Administrator signed in.');
      navigate('/admin', { replace: true });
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
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <KeyRound className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">Administrator sign in</h1>
            <p className="mt-2 text-sm text-gray-600">Sign in with your provisioned administrator account.</p>
            <form className="mt-8 space-y-5" onSubmit={(event) => handleSubmit(event, onSubmit)} noValidate>
              <Field label="Email" error={errors.email}>
                <Input
                  name="email"
                  type="email"
                  placeholder="admin@example.com"
                  value={values.email}
                  onChange={handleChange}
                  error={!!errors.email}
                  autoComplete="username"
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
              <Button type="submit" className="w-full py-3" disabled={submitting}>
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                {submitting ? 'Signing in…' : 'Sign in to admin'}
              </Button>
            </form>
          </div>
          <p className="mt-6 text-center text-sm text-gray-600">
            <Link to="/" className="font-semibold text-indigo-600 hover:text-indigo-700">Return to SkillSwap</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
