import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail } from 'lucide-react';
import { Button, Field, Input, useForm } from '@/components/ui';
import { Logo } from '@/components/Logo';
import { apiRequest } from '@/lib/api';

export default function ForgotPasswordPage() {
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const { values, errors, handleChange, handleSubmit } = useForm(
    { email: '' },
    (value) => {
      const fieldErrors: Record<string, string> = {};
      if (!value.email.trim()) fieldErrors.email = 'Email is required.';
      else if (!/^\S+@\S+\.\S+$/.test(value.email.trim())) fieldErrors.email = 'Enter a valid email address.';
      return fieldErrors;
    }
  );

  const onSubmit = async (value: { email: string }) => {
    setSubmitting(true);
    setMessage(null);
    setSubmitError(null);
    try {
      const response = await apiRequest<{ message: string }>('/auth/forgot-password', {
        method: 'POST',
        body: { email: value.email },
      });
      setMessage(response.message);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Unable to request a password reset.');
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
              <Mail className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">Forgot your password?</h1>
            <p className="mt-2 text-sm leading-relaxed text-gray-600">
              Enter the email address associated with your account and we’ll send a reset link.
            </p>
            <form className="mt-8 space-y-5" onSubmit={(event) => handleSubmit(event, onSubmit)} noValidate>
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
              {submitError && <p className="text-sm text-red-700" role="alert">{submitError}</p>}
              {message && (
                <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800" role="status">
                  {message}
                </p>
              )}
              <Button type="submit" className="w-full py-3" disabled={submitting}>
                <Mail className="h-4 w-4" aria-hidden="true" />
                {submitting ? 'Sending…' : 'Send reset link'}
              </Button>
            </form>
          </div>
          <p className="mt-6 text-center text-sm">
            <Link to="/login" className="inline-flex items-center gap-1.5 font-semibold text-indigo-600 hover:text-indigo-700">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
