import { useEffect, useState } from 'react';
import { Search, UserRound } from 'lucide-react';
import { Badge, Button, Input, Modal, Select } from '@/components/ui';
import AdminPagination from '@/components/AdminPagination';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import {
  getAdminUser,
  getAdminUsers,
  setAdminUserActive,
  type AdminPage,
  type AdminUser,
} from '@/lib/adminApi';

function formatDate(value: string) {
  return new Date(value).toLocaleDateString();
}

export default function AdminUsersPage() {
  const { currentUser } = useAuth();
  const { success, error: showError } = useToast();
  const [data, setData] = useState<AdminPage<AdminUser> | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const result = await getAdminUsers({ page, search, status });
        if (active) setData(result);
      } catch (loadFailure) {
        if (active) setLoadError(loadFailure instanceof Error ? loadFailure.message : 'Unable to load users.');
      } finally {
        if (active) setLoading(false);
      }
    }, search ? 250 : 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [page, refreshKey, search, status]);

  const changeStatus = async (user: AdminUser) => {
    const nextActive = !user.isActive;
    setUpdatingId(user.id);
    try {
      await setAdminUserActive(user.id, nextActive);
      success(nextActive ? 'Account activated.' : 'Account deactivated and sessions revoked.');
      setRefreshKey((key) => key + 1);
    } catch (updateError) {
      showError(updateError instanceof Error ? updateError.message : 'Unable to update account status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const viewProfile = async (id: string) => {
    setProfileLoading(true);
    setSelectedUser(null);
    try {
      const response = await getAdminUser(id);
      setSelectedUser(response.user);
    } catch (profileError) {
      showError(profileError instanceof Error ? profileError.message : 'Unable to load this profile.');
    } finally {
      setProfileLoading(false);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <p className="text-sm font-semibold text-indigo-600">Administration</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">User management</h1>
        <p className="mt-2 text-sm text-gray-600">Review member profiles and manage account access.</p>
      </div>

      <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <label className="relative block w-full sm:max-w-sm">
            <span className="sr-only">Search users by name or email</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              className="pl-9"
              placeholder="Search name or email"
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-600">
            <span>Account status</span>
            <Select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              className="w-auto min-w-32 py-2"
            >
              <option value="all">All accounts</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </Select>
          </label>
        </div>

        {loadError && <p className="p-5 text-sm text-red-700" role="alert">{loadError}</p>}
        {loading && !data && <p className="p-5 text-sm text-gray-500" role="status">Loading users…</p>}
        {!loadError && data?.items.length === 0 && (
          <p className="p-8 text-center text-sm text-gray-500">No accounts match your search.</p>
        )}
        {data && data.items.length > 0 && (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-[760px] w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">Member</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Role</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Joined</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.items.map((user) => {
                    const cannotDeactivate = user.isActive && (user.id === currentUser?.id || user.role === 'admin');
                    return (
                      <tr key={user.id} className="align-top">
                        <td className="px-4 py-4">
                          <p className="font-semibold text-gray-900">{user.name}</p>
                          <p className="mt-1 text-xs text-gray-500">{user.email}</p>
                        </td>
                        <td className="px-4 py-4">
                          <Badge tone={user.role === 'admin' ? 'indigo' : 'gray'}>
                            {user.role === 'admin' ? 'Admin' : 'User'}
                          </Badge>
                        </td>
                        <td className="px-4 py-4">
                          <Badge tone={user.isActive ? 'emerald' : 'red'}>
                            {user.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-gray-600">{formatDate(user.joinedAt)}</td>
                        <td className="px-4 py-4">
                          <div className="flex flex-wrap gap-2">
                            <Button
                              variant="secondary"
                              className="px-3 py-2"
                              onClick={() => void viewProfile(user.id)}
                              disabled={profileLoading}
                            >
                              View profile
                            </Button>
                            <Button
                              variant={user.isActive ? 'danger' : 'success'}
                              className="px-3 py-2"
                              disabled={updatingId === user.id || cannotDeactivate}
                              title={cannotDeactivate ? 'Administrator accounts and your own account cannot be deactivated here.' : undefined}
                              onClick={() => void changeStatus(user)}
                            >
                              {updatingId === user.id ? 'Saving…' : user.isActive ? 'Deactivate' : 'Activate'}
                            </Button>
                          </div>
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

      <Modal
        open={profileLoading || selectedUser !== null}
        onClose={() => {
          setSelectedUser(null);
          setProfileLoading(false);
        }}
        title="Member profile"
      >
        {profileLoading ? (
          <p className="text-sm text-gray-500" role="status">Loading profile…</p>
        ) : selectedUser ? (
          <div className="space-y-4 text-sm">
            <div className="flex items-center gap-3">
              <span className={`flex h-11 w-11 items-center justify-center rounded-full text-sm font-semibold text-white ${selectedUser.avatarColor}`}>
                {selectedUser.name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()}
              </span>
              <div>
                <p className="font-semibold text-gray-900">{selectedUser.name}</p>
                <p className="text-gray-500">{selectedUser.email}</p>
              </div>
            </div>
            <dl className="grid gap-3 border-t border-gray-100 pt-4 sm:grid-cols-2">
              <div><dt className="text-gray-500">Role</dt><dd className="mt-1 font-medium text-gray-900">{selectedUser.role}</dd></div>
              <div><dt className="text-gray-500">Status</dt><dd className="mt-1 font-medium text-gray-900">{selectedUser.isActive ? 'Active' : 'Inactive'}</dd></div>
              <div><dt className="text-gray-500">Location</dt><dd className="mt-1 font-medium text-gray-900">{selectedUser.location || 'Not specified'}</dd></div>
              <div><dt className="text-gray-500">Joined</dt><dd className="mt-1 font-medium text-gray-900">{formatDate(selectedUser.joinedAt)}</dd></div>
            </dl>
            <div className="border-t border-gray-100 pt-4">
              <p className="font-medium text-gray-700">About</p>
              <p className="mt-1 whitespace-pre-wrap text-gray-600">{selectedUser.bio || 'No profile bio provided.'}</p>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <UserRound className="h-4 w-4" aria-hidden="true" />
            Profile unavailable.
          </div>
        )}
      </Modal>
    </div>
  );
}
