import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Building2,
  ClipboardList,
  Home,
  Inbox,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { CAMPUS_ZONES, ROLES } from '../utils/constants.js';

export function OperationsSidebarLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [zoneFilter, setZoneFilter] = useState('');

  const isAdmin = user?.role === ROLES.ADMIN;

  const navItems = isAdmin
    ? [
        { to: '/admin/triage', label: 'Triage Inbox', icon: Inbox },
        { to: '/admin/complaints', label: 'All Complaints', icon: ClipboardList },
        { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
        { to: '/admin/departments', label: 'Departments & SLAs', icon: Building2 },
        { to: '/admin/ai-audit', label: 'AI Accuracy Audit', icon: Sparkles },
      ]
    : [
        { to: '/staff/queue', label: 'Assigned Queue', icon: Inbox },
        { to: '/staff/in-progress', label: 'In Progress', icon: Wrench },
        { to: '/staff/resolved', label: 'Resolved History', icon: ClipboardList },
      ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initials = (user?.fullName || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const SidebarContent = () => (
    <div className="h-full flex flex-col bg-slate-950 text-slate-300 w-64">
      <div className="h-16 px-5 border-b border-slate-800 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          </span>
          <div>
            <span className="text-base font-bold tracking-tight text-white block leading-none">
              ResolveAI
            </span>
            <span className="text-[10px] font-semibold text-violet-300 uppercase tracking-wider">
              {isAdmin ? 'Admin Console' : 'Department Ops'}
            </span>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1 text-slate-400 hover:text-white"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Operations Navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}

        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-400 hover:bg-slate-900 hover:text-white transition"
        >
          <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Home</span>
        </Link>
      </nav>

      <div className="p-4 border-t border-slate-800 space-y-3">
        <div className="px-1">
          <p className="text-xs font-semibold text-white truncate">{user?.fullName}</p>
          <p className="text-[11px] font-mono text-slate-400">{user?.campusId}</p>
          {user?.departmentId?.name && (
            <p className="text-[11px] font-medium text-blue-300 mt-0.5 truncate">
              {user.departmentId.name}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs font-semibold text-slate-200 hover:bg-slate-800"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <div className="hidden lg:block shrink-0">
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">
            <SidebarContent />
          </div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 flex-1 max-w-2xl">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search by tracking ID (CMP-2026-...) or keyword..."
                className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <select
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value)}
              aria-label="Quick filter by campus zone"
              className="hidden sm:block rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="">All Campus Zones</option>
              {CAMPUS_ZONES.map((zone) => (
                <option key={zone} value={zone}>
                  {zone}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-900 border border-blue-200">
              {user?.role}
            </span>
            <span
              className="w-8 h-8 rounded-full bg-blue-900 text-white text-xs font-bold flex items-center justify-center"
              title={user?.fullName}
            >
              {initials}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <Outlet context={{ globalSearch, zoneFilter }} />
        </main>
      </div>
    </div>
  );
}
