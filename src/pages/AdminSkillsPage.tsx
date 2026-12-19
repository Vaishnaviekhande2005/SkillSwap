import { useEffect, useState } from 'react';
import { Archive, Search } from 'lucide-react';
import { Badge, Button, Input, Select } from '@/components/ui';
import AdminPagination from '@/components/AdminPagination';
import { useToast } from '@/context/ToastContext';
import { archiveAdminSkill, getAdminSkills, type AdminPage, type AdminSkill } from '@/lib/adminApi';

function formatDate(value: string) {
  return new Date(value).toLocaleDateString();
}

export default function AdminSkillsPage() {
  const { success, error: showError } = useToast();
  const [data, setData] = useState<AdminPage<AdminSkill> | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [archivingId, setArchivingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const result = await getAdminSkills({ page, search, status });
        if (active) setData(result);
      } catch (loadFailure) {
        if (active) setLoadError(loadFailure instanceof Error ? loadFailure.message : 'Unable to load skills.');
      } finally {
        if (active) setLoading(false);
      }
    }, search ? 250 : 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [page, refreshKey, search, status]);

  const archiveSkill = async (skill: AdminSkill) => {
    const accepted = window.confirm(
      `Archive "${skill.title}"? It will be removed from discovery, pending requests will be rejected, and completed exchange history will be preserved.`
    );
    if (!accepted) return;

    setArchivingId(skill.id);
    try {
      const response = await archiveAdminSkill(skill.id);
      success(`Skill archived. ${response.pendingRequestsClosed} pending request(s) closed; completed history was preserved.`);
      setRefreshKey((key) => key + 1);
    } catch (archiveError) {
      showError(archiveError instanceof Error ? archiveError.message : 'Unable to archive this skill.');
    } finally {
      setArchivingId(null);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <p className="text-sm font-semibold text-indigo-600">Administration</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">Skill management</h1>
        <p className="mt-2 text-sm text-gray-600">Review listings and archive content while preserving exchange history.</p>
      </div>

      <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <label className="relative block w-full sm:max-w-sm">
            <span className="sr-only">Search skills by title or description</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              className="pl-9"
              placeholder="Search title or description"
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-600">
            <span>Listing status</span>
            <Select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              className="w-auto min-w-32 py-2"
            >
              <option value="all">All skills</option>
              <option value="listed">Listed</option>
              <option value="archived">Archived</option>
            </Select>
          </label>
        </div>

        {loadError && <p className="p-5 text-sm text-red-700" role="alert">{loadError}</p>}
        {loading && !data && <p className="p-5 text-sm text-gray-500" role="status">Loading skills…</p>}
        {!loadError && data?.items.length === 0 && (
          <p className="p-8 text-center text-sm text-gray-500">No skills match your search.</p>
        )}
        {data && data.items.length > 0 && (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-[850px] w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">Skill</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Owner</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Category / level</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Created</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.items.map((skill) => {
                    const archived = Boolean(skill.archivedAt);
                    return (
                      <tr key={skill.id} className="align-top">
                        <td className="max-w-sm px-4 py-4">
                          <p className="font-semibold text-gray-900">{skill.title}</p>
                          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-gray-500">{skill.description}</p>
                        </td>
                        <td className="px-4 py-4">
                          {skill.owner ? (
                            <>
                              <p className="font-medium text-gray-900">{skill.owner.name}</p>
                              <p className="mt-1 text-xs text-gray-500">{skill.owner.email}</p>
                            </>
                          ) : <span className="text-gray-500">Account unavailable</span>}
                        </td>
                        <td className="px-4 py-4">
                          <p className="text-gray-700">{skill.category}</p>
                          <p className="mt-1 text-xs text-gray-500">{skill.level}</p>
                        </td>
                        <td className="px-4 py-4">
                          <Badge tone={archived ? 'gray' : 'emerald'}>{archived ? 'Archived' : 'Listed'}</Badge>
                          {skill.archivedAt && <p className="mt-1 text-xs text-gray-500">{formatDate(skill.archivedAt)}</p>}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-gray-600">{formatDate(skill.createdAt)}</td>
                        <td className="px-4 py-4">
                          <Button
                            variant="danger"
                            className="px-3 py-2"
                            disabled={archived || archivingId === skill.id}
                            onClick={() => void archiveSkill(skill)}
                          >
                            <Archive className="h-4 w-4" aria-hidden="true" />
                            {archivingId === skill.id ? 'Archiving…' : archived ? 'Archived' : 'Archive'}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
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
