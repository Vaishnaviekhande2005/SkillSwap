import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Archive,
  CheckCircle2,
  Clock3,
  Users,
  Wrench,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui';
import { getAdminStats, type AdminStats } from '@/lib/adminApi';

const STAT_CARDS: { label: string; key: keyof AdminStats; icon: typeof Users; tone: string }[] = [
  { label: 'Total users', key: 'totalUsers', icon: Users, tone: 'bg-indigo-50 text-indigo-600' },
  { label: 'Active users', key: 'activeUsers', icon: Activity, tone: 'bg-emerald-50 text-emerald-600' },
  { label: 'Listed skills', key: 'listedSkills', icon: Wrench, tone: 'bg-sky-50 text-sky-600' },
  { label: 'Archived skills', key: 'archivedSkills', icon: Archive, tone: 'bg-amber-50 text-amber-600' },
  { label: 'All requests', key: 'totalRequests', icon: Activity, tone: 'bg-violet-50 text-violet-600' },
  { label: 'Pending requests', key: 'pendingRequests', icon: Clock3, tone: 'bg-amber-50 text-amber-600' },
  { label: 'Accepted requests', key: 'acceptedRequests', icon: CheckCircle2, tone: 'bg-emerald-50 text-emerald-600' },
  { label: 'Rejected requests', key: 'rejectedRequests', icon: XCircle, tone: 'bg-rose-50 text-rose-600' },
];

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getAdminStats();
      setStats(response.stats);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load dashboard statistics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  return (
    <div>
      <div className="mb-8">
        <p className="text-sm font-semibold text-indigo-600">Administration</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">Platform overview</h1>
        <p className="mt-2 text-sm text-gray-600">Live totals from the SkillSwap database.</p>
      </div>

      {error && (
        <div className="mb-6 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between" role="alert">
          <span>{error}</span>
          <Button variant="secondary" onClick={() => void loadStats()}>Retry</Button>
        </div>
      )}

      {loading && !stats ? (
        <p className="rounded-xl border border-gray-100 bg-white p-6 text-sm text-gray-500" role="status">
          Loading platform statistics…
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-busy={loading}>
          {STAT_CARDS.map(({ label, key, icon: Icon, tone }) => (
            <section key={key} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-gray-500">{label}</p>
                  <p className="mt-3 text-3xl font-bold tracking-tight text-gray-900">
                    {stats ? stats[key].toLocaleString() : '—'}
                  </p>
                </div>
                <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${tone}`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
