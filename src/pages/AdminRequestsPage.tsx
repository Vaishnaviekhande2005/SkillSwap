import { useEffect, useState } from 'react';
import { Badge, Select } from '@/components/ui';
import AdminPagination from '@/components/AdminPagination';
import { getAdminRequests, type AdminPage, type AdminRequestRow } from '@/lib/adminApi';
import type { RequestStatus } from '@/types';

function formatDate(value: string) {
  return new Date(value).toLocaleString();
}

const STATUS_TONE: Record<RequestStatus, 'amber' | 'emerald' | 'red'> = {
  pending: 'amber',
  accepted: 'emerald',
  rejected: 'red',
};

export default function AdminRequestsPage() {
  const [data, setData] = useState<AdminPage<AdminRequestRow> | null>(null);
  const [status, setStatus] = useState<RequestStatus | 'all'>('all');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const result = await getAdminRequests({ page, status });
        if (active) setData(result);
      } catch (loadFailure) {
        if (active) setLoadError(loadFailure instanceof Error ? loadFailure.message : 'Unable to load requests.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [page, status]);

  return (
    <div>
      <div className="mb-6">
        <p className="text-sm font-semibold text-indigo-600">Administration</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">Exchange monitoring</h1>
        <p className="mt-2 text-sm text-gray-600">Requests are read-only here; participant decisions and completed history remain unchanged.</p>
      </div>

      <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-medium text-gray-700">Exchange activity</p>
          <label className="flex items-center gap-2 text-sm text-gray-600">
            <span>Request status</span>
            <Select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as RequestStatus | 'all');
                setPage(1);
              }}
              className="w-auto min-w-36 py-2"
            >
              <option value="all">All requests</option>
              <option value="pending">Pending</option>
              <option value="accepted">Accepted</option>
              <option value="rejected">Rejected</option>
            </Select>
          </label>
        </div>

        {loadError && <p className="p-5 text-sm text-red-700" role="alert">{loadError}</p>}
        {loading && !data && <p className="p-5 text-sm text-gray-500" role="status">Loading exchange requests…</p>}
        {!loadError && data?.items.length === 0 && (
          <p className="p-8 text-center text-sm text-gray-500">No requests found for this status.</p>
        )}
        {data && data.items.length > 0 && (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-[900px] w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">Skill</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Requester</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Recipient</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.items.map(({ request, skill, requester, recipient }) => (
                    <tr key={request.id} className="align-top">
                      <td className="max-w-sm px-4 py-4">
                        <p className="font-semibold text-gray-900">{skill?.title ?? 'Skill no longer available'}</p>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-gray-500">{request.message}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-medium text-gray-900">{requester?.name ?? 'Account unavailable'}</p>
                        {requester?.email && <p className="mt-1 text-xs text-gray-500">{requester.email}</p>}
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-medium text-gray-900">{recipient?.name ?? 'Account unavailable'}</p>
                        {recipient?.email && <p className="mt-1 text-xs text-gray-500">{recipient.email}</p>}
                      </td>
                      <td className="px-4 py-4">
                        <Badge tone={STATUS_TONE[request.status]}>{request.status}</Badge>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-gray-600">{formatDate(request.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <AdminPagination
              page={data.pagination.page}
              pages={data.pagination.pages}
              total={data.pagination.total}
              onChange={setPage}
            />
          </>
        )}
      </section>
    </div>
  );
}
