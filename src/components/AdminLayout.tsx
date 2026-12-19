import { useState } from 'react';
import { Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Archive,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { Avatar } from '@/components/ui';
import { LogoMark } from '@/components/Logo';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

const ADMIN_NAV_ITEMS = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'Users', icon: Users, end: false },
  { to: '/admin/skills', label: 'Skills', icon: Archive, end: false },
  { to: '/admin/requests', label: 'Exchange requests', icon: Activity, end: false },
];

export default function AdminLayout() {
  const { currentUser, authLoading, authError, retrySession, adminLogout } = useAuth();
  const { success, error } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (authLoading) {
    return <p className="p-8 text-center text-sm text-gray-500" role="status">Checking your session…</p>;
  }
  if (authError) {
    return (
      <div className="mx-auto mt-12 max-w-lg rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
        {authError}{' '}
        <button type="button" className="font-semibold underline" onClick={() => void retrySession()}>
          Try again
        </button>
      </div>
    );
  }
  if (!currentUser) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }
  if (currentUser.role !== 'admin') return <Navigate to="/dashboard" replace />;

  const handleLogout = async () => {
    try {
      await adminLogout();
      success('You have been signed out.');
    } catch (logoutError) {
      error(logoutError instanceof Error ? logoutError.message : 'Unable to complete sign out.');
    } finally {
      navigate('/admin/login', { replace: true });
    }
  };

  const navigation = (
    <nav aria-label="Admin navigation" className="flex flex-1 flex-col gap-1">
      {ADMIN_NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={() => setMobileOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
              isActive
                ? 'bg-indigo-50 text-indigo-700'
                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
            }`
          }
        >
          <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
          {label}
        </NavLink>
      ))}
    </nav>
  );

  const sidebar = (
    <div className="flex h-full flex-col p-4">
      <div className="mb-5 flex items-center gap-2 px-2 py-4">
        <LogoMark />
        <div>
          <p className="text-lg font-bold tracking-tight text-gray-900">SkillSwap</p>
          <p className="text-xs font-medium text-indigo-600">Administration</p>
        </div>
      </div>
      {navigation}
      <div className="mt-auto space-y-1 border-t border-gray-100 pt-4">
        <div className="flex items-center gap-3 rounded-xl px-3 py-2">
          <Avatar name={currentUser.name} color={currentUser.avatarColor} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-gray-900">{currentUser.name}</p>
            <p className="truncate text-xs text-gray-500">Administrator</p>
          </div>
          <ShieldCheck className="ml-auto h-4 w-4 shrink-0 text-indigo-600" aria-label="Administrator account" />
        </div>
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-50 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-gray-100 bg-white lg:block">
        {sidebar}
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-gray-900/50"
            aria-label="Close admin menu"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-72 bg-white shadow-xl">{sidebar}</aside>
        </div>
      )}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-gray-100 bg-white/90 px-4 backdrop-blur sm:px-6 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <span className="font-bold text-gray-900">SkillSwap Admin</span>
          <Avatar name={currentUser.name} color={currentUser.avatarColor} size="sm" />
        </header>
        <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
