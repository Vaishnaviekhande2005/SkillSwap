import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { Button, Field, Input, useForm } from '@/components/ui';
import { Logo } from '@/components/Logo';
import { apiRequest } from '@/lib/api';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const { values, errors, handleChange, handleSubmit } = useForm(
    { newPassword: '', confirmPassword: '' },
    (value) => {
      const fieldErrors: Record<string, string> = {};
      if (value.newPassword.length < 8) fieldErrors.newPassword = 'Use at least 8 characters.';
      else if (value.newPassword.length > 128) fieldErrors.newPassword = 'Password must be 128 characters or fewer.';
      if (!value.confirmPassword) fieldErrors.confirmPassword = 'Confirm your new password.';
      else if (value.confirmPassword !== value.newPassword) fieldErrors.confirmPassword = 'Passwords do not match.';
      return fieldErrors;
    }
  );

  const onSubmit = async (value: { newPassword: string; confirmPassword: string }) => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      await apiRequest<{ message: string }>('/auth/reset-password', {
        method: 'POST',
        body: { token, newPassword: value.newPassword },
      });
      setCompleted(true);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Unable to reset your password.');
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
            {completed ? (
              <>
                <h1 className="text-2xl font-bold tracking-tight text-gray-900">Password updated</h1>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">
                  Your password has been changed. Sign in using your new password.
                </p>
                <Link
                  to="/login"
                  className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                >
                  Back to sign in
                </Link>
              </>
            ) : (
              <>
                <h1 className="text-2xl font-bold tracking-tight text-gray-900">Set a new password</h1>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">
                  Choose a new password with at least 8 characters.
                </p>
                {!token ? (
                  <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">
                    This reset link is missing its token or is invalid.{' '}
                    <Link to="/forgot-password" className="font-semibold underline">Request a new link</Link>.
                  </div>
                ) : (
                  <form className="mt-8 space-y-5" onSubmit={(event) => handleSubmit(event, onSubmit)} noValidate>
                    <Field label="New Password" error={errors.newPassword}>
                      <Input
                        name="newPassword"
                        type="password"
                        placeholder="At least 8 characters"
                        value={values.newPassword}
                        onChange={handleChange}
                        error={!!errors.newPassword}
                        autoComplete="new-password"
                      />
                    </Field>
                    <Field label="Confirm Password" error={errors.confirmPassword}>
                      <Input
                        name="confirmPassword"
                        type="password"
                        placeholder="Re-enter your new password"
                        value={values.confirmPassword}
                        onChange={handleChange}
                        error={!!errors.confirmPassword}
                        autoComplete="new-password"
                      />
                    </Field>
                    {submitError && <p className="text-sm text-red-700" role="alert">{submitError}</p>}
                    <Button type="submit" className="w-full py-3" disabled={submitting}>
                      <KeyRound className="h-4 w-4" aria-hidden="true" />
                      {submitting ? 'Updating…' : 'Update password'}
                    </Button>
                  </form>
                )}
              </>
            )}
          </div>
          {!completed && (
            <p className="mt-6 text-center text-sm text-gray-600">
              <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">Back to sign in</Link>
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
