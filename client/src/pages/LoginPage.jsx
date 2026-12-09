import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, ShieldCheck, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getRoleHomeRoute } from '../utils/constants.js';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      setSubmitting(true);
      const user = await login({ email: email.trim(), password });
      navigate(getRoleHomeRoute(user.role), { replace: true });
    } catch (err) {
      setError(err.message || 'Sign in failed. Check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-4xl w-full bg-white border border-slate-200 rounded-2xl shadow-lg overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Form Column */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between space-y-6">
          <div>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 mb-6"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Back to Home
            </Link>

            <div className="flex items-center gap-2.5 mb-5">
              <span className="w-9 h-9 rounded-xl bg-blue-900 text-white flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              </span>
              <span className="text-lg font-bold tracking-tight text-slate-900">ResolveAI</span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Welcome Back</h1>
            <p className="text-sm text-slate-600 mt-1">
              Login to your ResolveAI campus account
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-800 text-xs font-medium rounded-lg px-3.5 py-2.5">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Campus Email
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@campus.edu"
                  className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-lg border border-slate-300 pl-9 pr-10 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              {submitting ? 'Signing in...' : 'Login'}
            </button>
          </form>

          <p className="text-center text-xs text-slate-600 pt-2">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-semibold text-blue-600 hover:text-blue-700">
              Sign Up
            </Link>
          </p>
        </div>

        {/* Right Showcase Column */}
        <div className="hidden lg:flex lg:col-span-5 bg-gradient-to-br from-blue-900 via-indigo-900 to-violet-900 p-8 text-white flex-col justify-between">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-violet-300" aria-hidden="true" />
              Smart Campus Operations
            </span>
            <h2 className="text-xl font-bold leading-snug">
              Role-aware portals for students, staff, and administration.
            </h2>
            <p className="text-xs text-indigo-100 leading-relaxed">
              Every grievance is persisted safely, triaged with advisory AI intelligence, and
              tracked through an immutable audit trail.
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur border border-white/15 rounded-xl p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-indigo-100">Student Portal</span>
              <span className="font-mono font-semibold text-white">COMPLAINANT</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-indigo-100">Department Queue</span>
              <span className="font-mono font-semibold text-white">DEPARTMENT_STAFF</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-indigo-100">Triage &amp; Analytics</span>
              <span className="font-mono font-semibold text-white">ADMIN</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
