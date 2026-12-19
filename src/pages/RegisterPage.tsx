import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { useState } from 'react';
import { Logo } from '@/components/Logo';
import { Button, Field, Input, useForm } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const { success, error: showError } = useToast();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const { values, errors, handleChange, handleSubmit } = useForm(
    { name: '', email: '', password: '', confirm: '' },
    (v) => {
      const errs: Record<string, string> = {};
      if (!v.name.trim()) errs.name = 'Name is required.';
      else if (v.name.trim().length < 2) errs.name = 'Name must be at least 2 characters.';
      if (!v.email.trim()) errs.email = 'Email is required.';
      else if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) errs.email = 'Enter a valid email address.';
      if (!v.password) errs.password = 'Password is required.';
      else if (v.password.length < 8) errs.password = 'Password must be at least 8 characters.';
      if (v.confirm !== v.password) errs.confirm = 'Passwords do not match.';
      return errs;
    }
  );

  const onSubmit = async (v: { name: string; email: string; password: string }) => {
    setSubmitting(true);
    try {
      await register(v.name, v.email, v.password);
      success('Account created. Welcome to SkillSwap!');
      navigate('/dashboard', { replace: true });
    } catch (submitError) {
      showError(submitError instanceof Error ? submitError.message : 'Unable to create your account.');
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
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">Create your account</h1>
            <p className="mt-2 text-sm text-gray-600">Join the community and start exchanging skills today.</p>
            <form className="mt-8 space-y-5" onSubmit={(e) => handleSubmit(e, onSubmit)} noValidate>
              <Field label="Full name" error={errors.name}>
                <Input
                  name="name"
                  placeholder="Jane Cooper"
                  value={values.name}
                  onChange={handleChange}
                  error={!!errors.name}
                  autoComplete="name"
                />
              </Field>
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
                  placeholder="At least 8 characters"
                  value={values.password}
                  onChange={handleChange}
                  error={!!errors.password}
                  autoComplete="new-password"
                />
              </Field>
              <Field label="Confirm password" error={errors.confirm}>
                <Input
                  name="confirm"
                  type="password"
                  placeholder="Repeat your password"
                  value={values.confirm}
                  onChange={handleChange}
                  error={!!errors.confirm}
                  autoComplete="new-password"
                />
              </Field>
              <Button type="submit" className="w-full py-3" disabled={submitting}>
                <UserPlus className="h-4 w-4" />
                {submitting ? 'Creating account…' : 'Create account'}
              </Button>
            </form>
          </div>
          <p className="mt-6 text-center text-sm text-gray-600">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
