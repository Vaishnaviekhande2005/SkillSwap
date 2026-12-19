import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Database, LogOut, Shield, Bell } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui';
import { apiRequest } from '@/lib/api';
import type { NotificationPreferences } from '@/types';

function Toggle({
  checked,
  label,
  disabled,
  onChange,
}: {
  checked: boolean;
  label: string;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={label}
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60 ${checked ? 'bg-indigo-600' : 'bg-gray-300'}`}
    >
      <span
        className={`inline-block h-4 w-4 translate-y-1 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-6' : 'translate-x-1'}`}
      />
    </button>
  );
}

export default function SettingsPage() {
  const { currentUser, logout } = useAuth();
  const { success, error } = useToast();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [loadingPreferences, setLoadingPreferences] = useState(true);
  const [preferencesError, setPreferencesError] = useState('');
  const [preferencesRetry, setPreferencesRetry] = useState(0);
  const [savingPreferences, setSavingPreferences] = useState(false);

  useEffect(() => {
    let active = true;
    setLoadingPreferences(true);
    setPreferencesError('');
    apiRequest<{ preferences: NotificationPreferences }>('/users/me/notification-preferences')
      .then(({ preferences: loadedPreferences }) => {
        if (active) setPreferences(loadedPreferences);
      })
      .catch((loadError) => {
        if (active) setPreferencesError(loadError instanceof Error ? loadError.message : 'Unable to load notification preferences.');
      })
      .finally(() => {
        if (active) setLoadingPreferences(false);
      });
    return () => {
      active = false;
    };
  }, [preferencesRetry]);

  if (!currentUser) return null;

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await logout();
      success('You have been signed out.');
    } catch (logoutError) {
      error(logoutError instanceof Error ? logoutError.message : 'Unable to complete sign out.');
    } finally {
      navigate('/');
      setSigningOut(false);
    }
  };

  const savePreference = async (key: keyof NotificationPreferences, checked: boolean) => {
    if (!preferences) return;
    const previousPreferences = preferences;
    setPreferences({ ...previousPreferences, [key]: checked });
    setSavingPreferences(true);
    try {
      const response = await apiRequest<{ preferences: NotificationPreferences }>('/users/me/notification-preferences', {
        method: 'PATCH',
        body: { [key]: checked },
      });
      setPreferences(response.preferences);
      success('Notification preference saved.');
    } catch (saveError) {
      setPreferences(previousPreferences);
      error(saveError instanceof Error ? saveError.message : 'Unable to save notification preference.');
    } finally {
      setSavingPreferences(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Settings</h1>
        <p className="mt-1 text-sm text-gray-500">Manage your account preferences and application data.</p>
      </div>

      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-gray-900">Notifications</h2>
            <p className="text-sm text-gray-500">Choose what you want to be notified about.</p>
          </div>
        </div>
        <div className="mt-5 divide-y divide-gray-100">
          {loadingPreferences ? (
            <p className="py-4 text-sm text-gray-500" role="status">Loading notification preferences…</p>
          ) : preferencesError ? (
            <p className="py-4 text-sm text-red-700" role="alert">
              {preferencesError}{' '}
              <button className="font-semibold underline" onClick={() => setPreferencesRetry((value) => value + 1)}>
                Try again
              </button>
            </p>
          ) : preferences && (
            [
              { key: 'newExchangeRequests', title: 'New exchange requests', description: 'Alert me when someone requests to learn one of my skills.' },
              { key: 'requestResponses', title: 'Request responses', description: 'Alert me when someone accepts or rejects my request.' },
              { key: 'newMemberSuggestions', title: 'New member suggestions', description: 'Occasionally suggest members who match my skills.' },
            ] as const
          ).map(({ key, title, description }) => (
            <div key={key} className="flex items-center justify-between gap-4 py-4">
              <div>
                <p className="text-sm font-medium text-gray-900">{title}</p>
                <p className="mt-0.5 text-sm text-gray-500">{description}</p>
              </div>
              <Toggle
                label={title}
                checked={preferences[key]}
                disabled={savingPreferences}
                onChange={(checked) => void savePreference(key, checked)}
              />
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-gray-900">Data</h2>
            <p className="text-sm text-gray-500">Your profile, skills and exchanges are stored on your SkillSwap account.</p>
          </div>
        </div>
        <div className="mt-5 space-y-3">
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-gray-100 p-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-medium text-gray-900">Sign out</p>
              <p className="mt-0.5 text-sm text-gray-500">Sign out of your account on this device.</p>
            </div>
            <Button variant="secondary" onClick={() => void handleLogout()} disabled={signingOut}>
              <LogOut className="h-4 w-4" />
              {signingOut ? 'Signing out…' : 'Sign out'}
            </Button>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-gray-900">About</h2>
            <p className="text-sm text-gray-500">SkillSwap v1.0 — connected to the SkillSwap API.</p>
          </div>
        </div>
      </section>

    </div>
  );
}
