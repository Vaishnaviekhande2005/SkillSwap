import { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Handshake, Inbox, Inbox as InboxIcon } from 'lucide-react';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { Avatar, Badge, Button, EmptyState } from '@/components/ui';
import { statusTone, timeAgo } from '@/lib/format';
import type { RequestStatus } from '@/types';

type Tab = 'incoming' | 'outgoing';

export default function RequestsPage() {
  const { getRequestsWithContext, respondToRequest, loading, loadError, refresh } = useData();
  const { success, error } = useToast();
  const [tab, setTab] = useState<Tab>('incoming');
  const [filter, setFilter] = useState<'all' | RequestStatus>('all');
  const [respondingTo, setRespondingTo] = useState<string | null>(null);

  const all = getRequestsWithContext();
  const items = all
    .filter((r) => r.direction === tab)
    .filter((r) => filter === 'all' || r.request.status === filter);

  const pendingIncoming = all.filter((r) => r.direction === 'incoming' && r.request.status === 'pending').length;

  const respond = async (id: string, status: 'accepted' | 'rejected', skillTitle?: string) => {
    setRespondingTo(id);
    try {
      await respondToRequest(id, status);
      success(status === 'accepted'
        ? `Exchange request${skillTitle ? ` for ${skillTitle}` : ''} accepted. Time to plan your first session!`
        : `Exchange request${skillTitle ? ` for ${skillTitle}` : ''} rejected.`);
    } catch (responseError) {
      error(responseError instanceof Error ? responseError.message : 'Unable to update the exchange request.');
    } finally {
      setRespondingTo(null);
    }
  };

  const tabs: Array<{ key: Tab; label: string; count: number }> = [
    { key: 'incoming', label: 'Received', count: all.filter((r) => r.direction === 'incoming').length },
    { key: 'outgoing', label: 'Sent', count: all.filter((r) => r.direction === 'outgoing').length },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Exchange Requests</h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage your skill exchanges. {pendingIncoming > 0 ? `${pendingIncoming} request${pendingIncoming > 1 ? 's' : ''} waiting for your response.` : 'You are all caught up.'}
        </p>
      </div>

      {loading ? (
        <p className="py-8 text-center text-sm text-gray-500" role="status">Loading exchange requests…</p>
      ) : loadError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          {loadError}{' '}
          <button className="font-semibold underline" onClick={() => void refresh().catch(() => undefined)}>Try again</button>
        </div>
      ) : (
      <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 rounded-xl bg-gray-100 p-1">
          {tabs.map(({ key, label, count }) => (
            <button
              key={key}
              type="button"
              aria-pressed={tab === key}
              onClick={() => setTab(key)}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 ${
                tab === key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {label}
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${tab === key ? 'bg-indigo-50 text-indigo-700' : 'bg-gray-200 text-gray-600'}`}>
                {count}
              </span>
            </button>
          ))}
        </div>
        <select
          aria-label="Filter exchange requests by status"
          value={filter}
          onChange={(e) => setFilter(e.target.value as typeof filter)}
          className="rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        >
          <option value="all">All statuses</option>
          <option value="pending">Pending</option>
          <option value="accepted">Accepted</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={tab === 'incoming' ? <InboxIcon className="h-6 w-6" /> : <Handshake className="h-6 w-6" />}
          title={tab === 'incoming' ? 'No requests received' : 'No requests sent'}
          description={
            tab === 'incoming'
              ? 'When someone wants to learn from you, their request will appear here.'
              : 'Explore skills from other members and send your first exchange request.'
          }
        />
      ) : (
        <div className="space-y-4">
          {items.map(({ request, skill, otherUser, direction }) => (
            <article key={request.id} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                {otherUser && <Avatar name={otherUser.name} color={otherUser.avatarColor} />}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-900">
                      {direction === 'incoming' ? (
                        <ArrowDownLeft className="h-4 w-4 text-indigo-600" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4 text-sky-600" />
                      )}
                      {otherUser?.name ?? 'Unknown member'}
                    </span>
                    <Badge tone={statusTone(request.status)}>{request.status}</Badge>
                    <span className="text-xs text-gray-500">{timeAgo(request.createdAt)}</span>
                  </div>
                  <p className="mt-2 text-sm text-gray-600">
                    {direction === 'incoming' ? 'Wants to learn:' : 'You requested:'}{' '}
                    <span className="font-semibold text-gray-900">{skill?.title ?? 'Skill no longer available'}</span>
                    {skill && <span className="text-gray-500"> · {skill.category} · {skill.level}</span>}
                  </p>
                  <blockquote className="mt-3 rounded-xl bg-gray-50 p-4 text-sm leading-relaxed text-gray-700">
                    “{request.message}”
                  </blockquote>
                  {request.resolutionReason === 'skill_archived' && (
                    <p className="mt-2 text-xs text-gray-500">
                      This request was closed because the skill was archived.
                    </p>
                  )}
                  {direction === 'incoming' && request.status === 'pending' && (
                    <div className="mt-4 flex gap-2">
                      <Button variant="success" className="px-4 py-2 text-xs" disabled={respondingTo === request.id} onClick={() => void respond(request.id, 'accepted', skill?.title)}>
                        {respondingTo === request.id ? 'Updating…' : 'Accept'}
                      </Button>
                      <Button variant="danger" className="px-4 py-2 text-xs" disabled={respondingTo === request.id} onClick={() => void respond(request.id, 'rejected', skill?.title)}>
                        Reject
                      </Button>
                    </div>
                  )}
                  {direction === 'outgoing' && request.status === 'pending' && (
                    <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-gray-500">
                      <Inbox className="h-3.5 w-3.5" />
                      Waiting for a response
                    </p>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      </>
      )}
    </div>
  );
}
