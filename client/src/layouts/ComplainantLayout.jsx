import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { FilePlus2, ListChecks, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export function ComplainantLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="h-16 bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <NavLink to="/portal" className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-blue-900 text-white flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <span className="text-base font-bold tracking-tight text-slate-900 block leading-none">
                  ResolveAI
                </span>
                <span className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">
                  Campus Grievance Portal
                </span>
              </div>
            </NavLink>

            <nav className="hidden sm:flex items-center gap-1" aria-label="Complainant Navigation">
              <NavLink
                to="/portal"
                end
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                    isActive
                      ? 'bg-blue-50 text-blue-900'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`
                }
              >
                <ListChecks className="w-4 h-4" aria-hidden="true" />
                My Complaints
              </NavLink>
              <NavLink
                to="/portal/new"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                    isActive
                      ? 'bg-blue-50 text-blue-900'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`
                }
              >
                <FilePlus2 className="w-4 h-4" aria-hidden="true" />
                Submit New Grievance
              </NavLink>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:block text-right">
              <p className="text-xs font-semibold text-slate-900">{user?.fullName}</p>
              <p className="text-[11px] font-mono text-slate-500">{user?.campusId}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      {/* Mobile bottom/top nav strip */}
      <div className="sm:hidden bg-white border-b border-slate-200 px-4 py-2 flex gap-2">
        <NavLink
          to="/portal"
          end
          className={({ isActive }) =>
            `flex-1 text-center py-1.5 rounded-lg text-xs font-semibold ${
              isActive ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
            }`
          }
        >
          My Complaints
        </NavLink>
        <NavLink
          to="/portal/new"
          className={({ isActive }) =>
            `flex-1 text-center py-1.5 rounded-lg text-xs font-semibold ${
              isActive ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
            }`
          }
        >
          Submit New
        </NavLink>
      </div>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6">
        <Outlet />
      </main>
    </div>
  );
}
