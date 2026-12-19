import type { ExchangeRequest, Skill, User } from '@/types';

export function timeAgo(iso: string): string {
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function statusTone(status: ExchangeRequest['status']): 'amber' | 'emerald' | 'red' {
  if (status === 'accepted') return 'emerald';
  if (status === 'rejected') return 'red';
  return 'amber';
}

export function isInterestedIn(skill: Skill, user: User): boolean {
  return skill.userId === user.id;
}

export function categoryIcon(category: string): string {
  const map: Record<string, string> = {
    Design: 'bg-violet-50 text-violet-600',
    Development: 'bg-sky-50 text-sky-600',
    Languages: 'bg-emerald-50 text-emerald-600',
    Music: 'bg-amber-50 text-amber-600',
    Business: 'bg-indigo-50 text-indigo-600',
    Cooking: 'bg-orange-50 text-orange-600',
    Photography: 'bg-rose-50 text-rose-600',
    Fitness: 'bg-lime-50 text-lime-600',
  };
  return map[category] ?? 'bg-gray-100 text-gray-600';
}
