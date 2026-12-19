export type Category =
  | 'Design'
  | 'Development'
  | 'Languages'
  | 'Music'
  | 'Business'
  | 'Cooking'
  | 'Photography'
  | 'Fitness';

export const CATEGORIES: Category[] = [
  'Design',
  'Development',
  'Languages',
  'Music',
  'Business',
  'Cooking',
  'Photography',
  'Fitness',
];

export type Level = 'Beginner' | 'Intermediate' | 'Advanced';

export const LEVELS: Level[] = ['Beginner', 'Intermediate', 'Advanced'];

export type RequestStatus = 'pending' | 'accepted' | 'rejected';

export interface NotificationPreferences {
  newExchangeRequests: boolean;
  requestResponses: boolean;
  newMemberSuggestions: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  isActive: boolean;
  bio: string;
  location: string;
  avatarColor: string;
  joinedAt: string;
  notificationPreferences: NotificationPreferences;
}

export type PublicUser = Pick<User, 'id' | 'name' | 'location' | 'avatarColor' | 'joinedAt'>;

export interface Skill {
  id: string;
  userId: string;
  title: string;
  category: Category;
  level: Level;
  description: string;
  createdAt: string;
  archivedAt?: string | null;
}

export interface ExchangeRequest {
  id: string;
  skillId: string;
  fromUserId: string;
  toUserId: string;
  message: string;
  status: RequestStatus;
  createdAt: string;
  resolutionReason?: 'skill_archived' | null;
}

export interface ExchangeRequestWithContext {
  request: ExchangeRequest;
  skill?: Skill;
  otherUser?: PublicUser;
  direction: 'incoming' | 'outgoing';
}

export interface DashboardActivity extends ExchangeRequest {
  direction: 'incoming' | 'outgoing';
  skill?: Skill;
  otherUser?: PublicUser;
}

export interface DashboardSummary {
  stats: {
    skillsTaught: number;
    pendingIncoming: number;
    requestsSent: number;
    activeExchanges: number;
    memberCount: number;
  };
  recentActivity: DashboardActivity[];
  newMembers: PublicUser[];
}

export interface SiteStats {
  memberCount: number;
  skillCount: number;
  activeExchanges: number;
}
