import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type {
  DashboardSummary,
  ExchangeRequest,
  ExchangeRequestWithContext,
  PublicUser,
  SiteStats,
  Skill,
} from '@/types';
import { useAuth } from '@/context/AuthContext';
import { ApiError, apiRequest } from '@/lib/api';

interface DataContextValue {
  skills: Skill[];
  mySkills: Skill[];
  requests: ExchangeRequest[];
  requestsWithContext: ExchangeRequestWithContext[];
  users: PublicUser[];
  memberCount: number;
  siteStats: SiteStats;
  dashboard: DashboardSummary | null;
  loading: boolean;
  loadError: string | null;
  refresh: () => Promise<void>;
  browseSkills: (filters: { search?: string; category?: string; level?: string }) => Promise<Skill[]>;
  addSkill: (data: Pick<Skill, 'title' | 'category' | 'level' | 'description'>) => Promise<Skill>;
  editSkill: (id: string, data: Pick<Skill, 'title' | 'category' | 'level' | 'description'>) => Promise<Skill>;
  removeSkill: (id: string) => Promise<{ pendingRequestsClosed: number }>;
  sendRequest: (skill: Skill, message: string) => Promise<void>;
  respondToRequest: (id: string, status: 'accepted' | 'rejected') => Promise<void>;
  getRequestsWithContext: () => ExchangeRequestWithContext[];
}

interface EnrichedRequest extends ExchangeRequest {
  direction: 'incoming' | 'outgoing';
  skill?: Skill;
  otherUser?: PublicUser;
}

const DataContext = createContext<DataContextValue | null>(null);

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}

export function DataProvider({ children }: { children: ReactNode }) {
  const { currentUser, authLoading, clearSession } = useAuth();
  const [skills, setSkills] = useState<Skill[]>([]);
  const [mySkills, setMySkills] = useState<Skill[]>([]);
  const [requests, setRequests] = useState<ExchangeRequest[]>([]);
  const [requestsWithContext, setRequestsWithContext] = useState<ExchangeRequestWithContext[]>([]);
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [memberCount, setMemberCount] = useState(0);
  const [siteStats, setSiteStats] = useState<SiteStats>({
    memberCount: 0,
    skillCount: 0,
    activeExchanges: 0,
  });
  const [dashboard, setDashboard] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (authLoading) return;
    setLoading(true);
    setLoadError(null);
    if (currentUser?.role === 'admin') {
      setSkills([]);
      setMySkills([]);
      setRequests([]);
      setRequestsWithContext([]);
      setUsers([]);
      setMemberCount(0);
      setSiteStats({ memberCount: 0, skillCount: 0, activeExchanges: 0 });
      setDashboard(null);
      setLoading(false);
      return;
    }
    try {
      const [skillsResponse, usersResponse, statsResponse] = await Promise.all([
        apiRequest<{ skills: Skill[] }>('/skills'),
        apiRequest<{ users: PublicUser[]; total: number }>('/users/public'),
        apiRequest<SiteStats>('/stats'),
      ]);
      setSkills(skillsResponse.skills);
      setUsers(usersResponse.users);
      setMemberCount(usersResponse.total);
      setSiteStats(statsResponse);

      if (currentUser) {
        const [mySkillsResponse, requestsResponse, dashboardResponse] = await Promise.all([
          apiRequest<{ skills: Skill[] }>('/skills/mine'),
          apiRequest<{ requests: EnrichedRequest[] }>('/requests'),
          apiRequest<DashboardSummary>('/dashboard'),
        ]);
        const enrichedRequests = requestsResponse.requests.map(
          ({ direction, skill, otherUser, ...request }) => ({
            request,
            direction,
            skill,
            otherUser,
          })
        );
        setMySkills(mySkillsResponse.skills);
        setRequests(enrichedRequests.map((item) => item.request));
        setRequestsWithContext(enrichedRequests);
        setDashboard(dashboardResponse);
      } else {
        setMySkills([]);
        setRequests([]);
        setRequestsWithContext([]);
        setDashboard(null);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to load SkillSwap data.';
      setLoadError(message);
      if (error instanceof ApiError && error.status === 401) clearSession();
      throw error;
    } finally {
      setLoading(false);
    }
  }, [authLoading, clearSession, currentUser]);

  useEffect(() => {
    if (!authLoading) void refresh().catch(() => undefined);
  }, [authLoading, refresh]);

  const browseSkills = useCallback<DataContextValue['browseSkills']>(async (filters) => {
    const params = new URLSearchParams();
    if (filters.search?.trim()) params.set('search', filters.search.trim());
    if (filters.category) params.set('category', filters.category);
    if (filters.level) params.set('level', filters.level);
    const query = params.size ? `?${params.toString()}` : '';
    const response = await apiRequest<{ skills: Skill[] }>(`/skills${query}`);
    return response.skills;
  }, []);

  const addSkill = useCallback<DataContextValue['addSkill']>(async (data) => {
    if (!currentUser) throw new Error('You must be signed in to add a skill.');
    const response = await apiRequest<{ skill: Skill }>('/skills', {
      method: 'POST',
      body: data,
    });
    await refresh();
    return response.skill;
  }, [currentUser, refresh]);

  const editSkill = useCallback<DataContextValue['editSkill']>(async (id, data) => {
    if (!currentUser) throw new Error('You must be signed in to edit a skill.');
    const response = await apiRequest<{ skill: Skill }>(`/skills/${id}`, {
      method: 'PATCH',
      body: data,
    });
    await refresh();
    return response.skill;
  }, [currentUser, refresh]);

  const removeSkill = useCallback<DataContextValue['removeSkill']>(async (id) => {
    if (!currentUser) throw new Error('You must be signed in to archive a skill.');
    const response = await apiRequest<{ message: string; pendingRequestsClosed: number }>(`/skills/${id}`, {
      method: 'DELETE',
    });
    await refresh();
    return { pendingRequestsClosed: response.pendingRequestsClosed };
  }, [currentUser, refresh]);

  const sendRequest = useCallback<DataContextValue['sendRequest']>(async (skill, message) => {
    if (!currentUser) throw new Error('You must be signed in to request a skill exchange.');
    await apiRequest<{ request: ExchangeRequest }>('/requests', {
      method: 'POST',
      body: { skillId: skill.id, message },
    });
    await refresh();
  }, [currentUser, refresh]);

  const respondToRequest = useCallback<DataContextValue['respondToRequest']>(async (id, status) => {
    if (!currentUser) throw new Error('You must be signed in to respond to a request.');
    await apiRequest<{ request: ExchangeRequest }>(`/requests/${id}/status`, {
      method: 'PATCH',
      body: { status },
    });
    await refresh();
  }, [currentUser, refresh]);

  const getRequestsWithContext = useCallback(
    () => requestsWithContext,
    [requestsWithContext]
  );

  const value = useMemo(
    () => ({
      skills,
      mySkills,
      requests,
      requestsWithContext,
      users,
      memberCount,
      siteStats,
      dashboard,
      loading,
      loadError,
      refresh,
      browseSkills,
      addSkill,
      editSkill,
      removeSkill,
      sendRequest,
      respondToRequest,
      getRequestsWithContext,
    }),
    [
      skills,
      mySkills,
      requests,
      requestsWithContext,
      users,
      memberCount,
      siteStats,
      dashboard,
      loading,
      loadError,
      refresh,
      browseSkills,
      addSkill,
      editSkill,
      removeSkill,
      sendRequest,
      respondToRequest,
      getRequestsWithContext,
    ]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}
