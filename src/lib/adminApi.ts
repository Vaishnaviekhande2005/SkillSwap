import { apiRequest } from '@/lib/api';
import type { ExchangeRequest, RequestStatus, Skill, User } from '@/types';

export interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  listedSkills: number;
  archivedSkills: number;
  totalRequests: number;
  pendingRequests: number;
  acceptedRequests: number;
  rejectedRequests: number;
}

export interface AdminPage<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export type AdminUser = User;

export interface AdminSkill extends Omit<Skill, 'userId'> {
  owner: { id: string; name: string; email: string } | null;
}

export interface AdminRequestRow {
  request: ExchangeRequest;
  skill: Skill | null;
  requester: Pick<User, 'id' | 'name' | 'email'> | null;
  recipient: Pick<User, 'id' | 'name' | 'email'> | null;
}

export function getAdminStats() {
  return apiRequest<{ stats: AdminStats }>('/admin/dashboard');
}

export function getAdminUsers(params: { page: number; search: string; status: string }) {
  const query = new URLSearchParams({
    page: String(params.page),
    search: params.search,
    status: params.status,
  });
  return apiRequest<AdminPage<AdminUser>>(`/admin/users?${query}`);
}

export function getAdminUser(id: string) {
  return apiRequest<{ user: AdminUser }>(`/admin/users/${id}`);
}

export function setAdminUserActive(id: string, isActive: boolean) {
  return apiRequest<{ user: AdminUser }>(`/admin/users/${id}/status`, {
    method: 'PATCH',
    body: { isActive },
  });
}

export function getAdminSkills(params: { page: number; search: string; status: string }) {
  const query = new URLSearchParams({
    page: String(params.page),
    search: params.search,
    status: params.status,
  });
  return apiRequest<AdminPage<AdminSkill>>(`/admin/skills?${query}`);
}

export function archiveAdminSkill(id: string) {
  return apiRequest<{ skill: Skill; pendingRequestsClosed: number }>(`/admin/skills/${id}/archive`, {
    method: 'PATCH',
  });
}

export function getAdminRequests(params: { page: number; status: RequestStatus | 'all' }) {
  const query = new URLSearchParams({
    page: String(params.page),
    status: params.status,
  });
  return apiRequest<AdminPage<AdminRequestRow>>(`/admin/requests?${query}`);
}
