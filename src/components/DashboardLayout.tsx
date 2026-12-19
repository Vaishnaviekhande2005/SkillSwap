import { useState } from 'react';
import { Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Compass,
  Handshake,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Avatar } from '@/components/ui';
import { LogoMark } from '@/components/Logo';
import { useToast } from '@/context/ToastContext';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/explore', label: 'Explore Skills', icon: Compass },
  { to: '/my-skills', label: 'My Skills', icon: Wrench },
  { to: '/requests', label: 'Exchange Requests', icon: Handshake },
  { to: '/profile', label: 'Profile', icon: User },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function DashboardLayout() {
  const { currentUser, authLoading, authError, retrySession, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { success, error } = useToast();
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
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (currentUser.role === 'admin') return <Navigate to="/admin" replace />;

  const handleLogout = async () => {
    try {
      await logout();
      success('You have been signed out.');
    } catch (logoutError) {
      error(logoutError instanceof Error ? logoutError.message : 'Unable to complete sign out.');
    } finally {
      navigate('/');
    }
  };

  const nav = (
    <nav className="flex flex-1 flex-col gap-1">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={() => setMobileOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
              isActive
                ? 'bg-indigo-50 text-indigo-700'
                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
            }`
          }
        >
          <Icon className="h-[18px] w-[18px]" />
          {label}
        </NavLink>
      ))}
    </nav>
  );

  const sidebarContent = (
    <div className="flex h-full flex-col p-4">
      <div className="flex items-center gap-2 px-2 py-4">
        <LogoMark />
        <span className="text-lg font-bold tracking-tight text-gray-900">SkillSwap</span>
      </div>
      {nav}
      <div className="mt-auto space-y-1 border-t border-gray-100 pt-4">
        <div className="flex items-center gap-3 rounded-xl px-3 py-2">
          <Avatar name={currentUser.name} color={currentUser.avatarColor} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-gray-900">{currentUser.name}</p>
            <p className="truncate text-xs text-gray-500">{currentUser.email}</p>
          </div>
        </div>
        <button
          onClick={() => void handleLogout()}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-50 hover:text-gray-900"
        >
          <LogOut className="h-[18px] w-[18px]" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-gray-100 bg-white lg:block">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-gray-900/50" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-white shadow-xl">{sidebarContent}</aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-gray-100 bg-white/90 px-4 backdrop-blur sm:px-6 lg:hidden">
          <button
            onClick={() => setMobileOpen(true)}
            className="rounded-lg p-2 text-gray-600 hover:bg-gray-100"
            aria-label="Open menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-indigo-600" />
            <span className="font-bold text-gray-900">SkillSwap</span>
          </div>
          <div className="ml-auto">
            <Avatar name={currentUser.name} color={currentUser.avatarColor} size="sm" />
          </div>
        </header>
        <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
