import { useMemo, useState, useSyncExternalStore } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  Clock,
  GraduationCap,
  LogOut,
  Menu,
  Search,
  UserCircle,
  X,
} from 'lucide-react';
import { useAuth, getRoleHomePath } from '@/features/auth/auth-context';
import { getNavigationForRole } from '@/config/navigation';
import { formatCountdown } from '@/lib/jwt';
import { diagnosticsStore } from '@/lib/diagnostics-store';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CommandPalette } from '@/components/shared/command-palette';
import { DiagnosticsDrawer } from '@/components/shared/diagnostics-drawer';
import { cn } from '@/lib/cn';

export function AppShell() {
  const { session, remainingSeconds, isExpiringSoon, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);

  const errorEntries = useSyncExternalStore(
    diagnosticsStore.subscribe,
    diagnosticsStore.getSnapshot,
  );

  const role = session?.role ?? '';
  const isAdmin = ['admin', 'superadmin'].includes(role.toLowerCase());
  const sections = useMemo(() => getNavigationForRole(role), [role]);

  const handleLogout = () => {
    logout('manual');
    navigate('/login', { replace: true });
  };

  const renderNavContent = () => (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
        <Link
          to={getRoleHomePath(role)}
          className="flex items-center gap-2.5 text-slate-900"
          onClick={() => setSidebarOpen(false)}
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold leading-none tracking-tight">CollegeERP</p>
            <p className="mt-0.5 text-[11px] font-medium text-slate-500">Academic Suite</p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Primary navigation">
        {sections.map((section) => (
          <div key={section.label}>
            <p className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {section.label}
            </p>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                if (item.comingSoon) {
                  return (
                    <li key={item.to}>
                      <div className="flex items-center justify-between rounded-lg px-2.5 py-2 text-sm text-slate-400">
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4" />
                          <span>{item.label}</span>
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                          Soon
                        </span>
                      </div>
                    </li>
                  );
                }
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.to === '/admin'}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors',
                          isActive
                            ? 'bg-indigo-50 text-indigo-700'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                        )
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Signed-in identity footer */}
      <div className="border-t border-slate-200 p-3">
        <div className="rounded-lg bg-slate-50 p-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
              {session?.email.slice(0, 2).toUpperCase() ?? 'ER'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-900">{session?.email}</p>
              <Badge variant="indigo" className="mt-0.5">
                {session?.role}
              </Badge>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleLogout}
            className="mt-3 w-full justify-center"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
        <div className="sticky top-0 h-screen">{renderNavContent()}</div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 w-72 bg-white shadow-xl">
            {renderNavContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-500 transition hover:border-slate-300 hover:bg-white sm:w-64"
            >
              <Search className="h-3.5 w-3.5 text-slate-400" />
              <span className="flex-1 text-left">Quick jump...</span>
              <kbd className="hidden rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500 sm:inline">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            {/* JWT Session Countdown Pill */}
            <div
              title="Backend JWT lifetime (5 minutes, ClockSkew=0)"
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium',
                isExpiringSoon
                  ? 'border-amber-300 bg-amber-50 text-amber-800'
                  : 'border-slate-200 bg-slate-50 text-slate-600',
              )}
            >
              <Clock className="h-3.5 w-3.5" />
              <span className="font-mono">{formatCountdown(remainingSeconds)}</span>
            </div>

            {(isAdmin || import.meta.env.DEV) && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDiagnosticsOpen(true)}
                className="relative"
              >
                <Activity className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Diagnostics</span>
                {errorEntries.length > 0 && (
                  <span className="ml-1 rounded-full bg-rose-100 px-1.5 py-0.2 text-[10px] font-semibold text-rose-700">
                    {errorEntries.length}
                  </span>
                )}
              </Button>
            )}

            <Link
              to="/account"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
              title="Account & Security"
            >
              <UserCircle className="h-5 w-5" />
            </Link>
          </div>
        </header>

        {/* Proactive JWT Expiry Warning Banner (< 60s left) */}
        {isExpiringSoon && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900 sm:px-6"
          >
            <p className="font-medium">
              Your session expires in{' '}
              <span className="font-mono font-bold">{formatCountdown(remainingSeconds)}</span>{' '}
              (short-lived 5-minute JWT). Save any unsaved work and sign in again to continue.
            </p>
            <Button type="button" size="sm" variant="outline" onClick={handleLogout}>
              Sign In Again
            </Button>
          </div>
        )}

        {/* Routed Page Content */}
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>

      <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} userRole={role} />
      <DiagnosticsDrawer open={diagnosticsOpen} onOpenChange={setDiagnosticsOpen} />
    </div>
  );
}
