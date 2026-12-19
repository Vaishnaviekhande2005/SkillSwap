import { Link } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowRight,
  Compass,
  Handshake,
  Inbox,
  PlusCircle,
  Star,
  Wrench,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { Avatar, Badge, ButtonLink } from '@/components/ui';
import { categoryIcon, timeAgo } from '@/lib/format';

const ACTIVITY_ICONS = {
  skill_added: { icon: PlusCircle, tone: 'bg-emerald-50 text-emerald-600' },
  skill_updated: { icon: Wrench, tone: 'bg-sky-50 text-sky-600' },
  skill_deleted: { icon: Wrench, tone: 'bg-red-50 text-red-600' },
  request_received: { icon: Inbox, tone: 'bg-indigo-50 text-indigo-600' },
  request_accepted: { icon: Handshake, tone: 'bg-emerald-50 text-emerald-600' },
  request_rejected: { icon: Handshake, tone: 'bg-red-50 text-red-600' },
} as const;

export default function DashboardPage() {
  const { currentUser } = useAuth();
  const { mySkills, dashboard, loading, loadError, refresh } = useData();
  if (!currentUser) return null;
  if (loading) return <p className="py-8 text-center text-sm text-gray-500" role="status">Loading your dashboard…</p>;
  if (loadError || !dashboard) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
        {loadError ?? 'Dashboard data is unavailable.'}{' '}
        <button className="font-semibold underline" onClick={() => void refresh().catch(() => undefined)}>Try again</button>
      </div>
    );
  }

  const { recentActivity: withContext, stats: dashboardStats, newMembers } = dashboard;

  const stats = [
    { label: 'My skills', value: dashboardStats.skillsTaught, icon: Wrench, to: '/my-skills', tone: 'bg-indigo-600' },
    { label: 'Pending requests', value: dashboardStats.pendingIncoming, icon: Inbox, to: '/requests', tone: 'bg-amber-500' },
    { label: 'Active exchanges', value: dashboardStats.activeExchanges, icon: ArrowLeftRight, to: '/requests', tone: 'bg-emerald-600' },
    { label: 'Requests sent', value: dashboardStats.requestsSent, icon: Handshake, to: '/requests', tone: 'bg-sky-600' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Welcome back, {currentUser.name.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-gray-500">Here is what is happening with your skills today.</p>
        </div>
        <div className="flex gap-2">
          <ButtonLink to="/explore" variant="secondary">
            <Compass className="h-4 w-4" />
            Explore
          </ButtonLink>
          <ButtonLink to="/my-skills">
            <PlusCircle className="h-4 w-4" />
            Add skill
          </ButtonLink>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, to, tone }) => (
          <Link key={label} to={to} className="group rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex items-center justify-between">
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl text-white ${tone}`}>
                <Icon className="h-5 w-5" />
              </div>
              <ArrowRight className="h-4 w-4 text-gray-300 transition-transform group-hover:translate-x-0.5 group-hover:text-gray-400" />
            </div>
            <p className="mt-4 text-3xl font-bold tracking-tight text-gray-900">{value}</p>
            <p className="mt-1 text-sm text-gray-500">{label}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm lg:col-span-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-gray-900">Recent activity</h2>
            <Link to="/requests" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
              View requests
            </Link>
          </div>
          {dashboardStats.pendingIncoming > 0 && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm font-medium text-amber-900">
                You have {dashboardStats.pendingIncoming} pending exchange request{dashboardStats.pendingIncoming > 1 ? 's' : ''} waiting for a response.
              </p>
              <Link to="/requests" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-amber-700 hover:text-amber-800">
                Review now
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
          <ul className="mt-4 divide-y divide-gray-100">
            {withContext.slice(0, 6).map((activity) => {
              const meta = ACTIVITY_ICONS[activity.status === 'pending' ? 'request_received' : activity.status === 'accepted' ? 'request_accepted' : 'request_rejected'];
              const Icon = meta.icon;
              const activityText = activity.status === 'pending'
                ? activity.direction === 'incoming' ? 'sent you an exchange request' : 'received your exchange request'
                : `exchange request ${activity.status}`;
              return (
                <li key={activity.id} className="flex items-start gap-3 py-3">
                  <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.tone}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-gray-900">
                      <span className="font-semibold">{activity.otherUser?.name ?? 'Someone'}</span>{' '}
                      {activityText}
                      {activity.skill ? ` · ${activity.skill.title}` : ''}
                    </p>
                    <p className="mt-0.5 text-xs text-gray-500">{timeAgo(activity.createdAt)}</p>
                  </div>
                  <Badge tone={activity.status === 'accepted' ? 'emerald' : activity.status === 'rejected' ? 'red' : 'amber'}>
                    {activity.status}
                  </Badge>
                </li>
              );
            })}
            {withContext.length === 0 && mySkills.length > 0 && (
              <li className="py-8 text-center text-sm text-gray-500">No activity yet. Add a skill and share it with the community.</li>
            )}
            {mySkills.length === 0 && (
              <li className="py-8 text-center text-sm text-gray-500">
                You have no skills yet.{' '}
                <Link to="/my-skills" className="font-semibold text-indigo-600 hover:text-indigo-700">
                  Add your first one
                </Link>
              </li>
            )}
          </ul>
        </section>

        <section className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-gray-900">Your skills</h2>
              <Link to="/my-skills" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
                Manage
              </Link>
            </div>
            {mySkills.length === 0 ? (
              <p className="mt-4 text-sm text-gray-500">No skills yet. Share what you know to start exchanging.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {mySkills.slice(0, 4).map((skill) => (
                  <li key={skill.id} className="flex items-center gap-3">
                    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${categoryIcon(skill.category)}`}>
                      <Star className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-gray-900">{skill.title}</p>
                      <p className="text-xs text-gray-500">{skill.category} · {skill.level}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <h2 className="text-base font-semibold text-gray-900">New members</h2>
            <ul className="mt-4 space-y-3">
              {newMembers.map((u) => (
                <li key={u.id} className="flex items-center gap-3">
                  <Avatar name={u.name} color={u.avatarColor} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-gray-900">{u.name}</p>
                    <p className="truncate text-xs text-gray-500">{u.location || 'Joined recently'}</p>
                  </div>
                </li>
              ))}
            </ul>
            <ButtonLink to="/explore" variant="secondary" className="mt-4 w-full">
              Discover members
            </ButtonLink>
          </div>
        </section>
      </div>
    </div>
  );
}
