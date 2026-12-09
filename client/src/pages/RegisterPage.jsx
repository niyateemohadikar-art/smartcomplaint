import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, Lock, Mail, ShieldCheck, Sparkles, User, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getRoleHomeRoute } from '../utils/constants.js';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [campusId, setCampusId] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedCampusId = campusId.trim().toUpperCase();
    if (!/^[A-Z0-9-]{4,24}$/.test(trimmedCampusId)) {
      setError('Campus ID must be 4-24 alphanumeric characters (e.g., STU2026045).');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    try {
      setSubmitting(true);
      const user = await register({
        campusId: trimmedCampusId,
        fullName: fullName.trim(),
        email: email.trim(),
        password,
      });
      navigate(getRoleHomeRoute(user.role), { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-4xl w-full bg-white border border-slate-200 rounded-2xl shadow-lg overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Form Column */}
        <div className="lg:col-span-7 p-6 sm:p-10 space-y-5">
          <div>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 mb-5"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Back to Home
            </Link>

            <div className="flex items-center gap-2.5 mb-4">
              <span className="w-9 h-9 rounded-xl bg-blue-900 text-white flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              </span>
              <span className="text-lg font-bold tracking-tight text-slate-900">ResolveAI</span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Create Complainant Account
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Register with your institutional Campus ID to submit and track grievances.
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-800 text-xs font-medium rounded-lg px-3.5 py-2.5">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label htmlFor="campusId" className="block text-xs font-semibold text-slate-700 mb-1">
                Institutional Campus ID
              </label>
              <div className="relative">
                <BadgeCheck
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="campusId"
                  type="text"
                  required
                  value={campusId}
                  onChange={(e) => setCampusId(e.target.value)}
                  placeholder="STU2026045"
                  className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm font-mono uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <label htmlFor="fullName" className="block text-xs font-semibold text-slate-700 mb-1">
                Full Name
              </label>
              <div className="relative">
                <User
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="fullName"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-xs font-semibold text-slate-700 mb-1">
                Campus Email
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="aarav@campus.edu"
                  className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-password"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Password (min 8 characters)
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="reg-password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <UserPlus className="w-4 h-4" aria-hidden="true" />
              {submitting ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          <p className="text-center text-xs text-slate-600 pt-1">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-blue-600 hover:text-blue-700">
              Sign In
            </Link>
          </p>
        </div>

        {/* Right Showcase Column */}
        <div className="hidden lg:flex lg:col-span-5 bg-gradient-to-br from-blue-900 via-indigo-900 to-violet-900 p-8 text-white flex-col justify-between">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-violet-300" aria-hidden="true" />
              Campus Grievance Portal
            </span>
            <h2 className="text-xl font-bold leading-snug">
              Every grievance gets a verified tracking ID and live status timeline.
            </h2>
            <p className="text-xs text-indigo-100 leading-relaxed">
              Report campus maintenance, IT outages, hostel issues, or safety concerns directly
              to the right operational unit.
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur border border-white/15 rounded-xl p-4 space-y-2 text-xs text-indigo-100">
            <p className="font-semibold text-white">What happens after registration?</p>
            <p>1. Submit issues with campus zone &amp; photo evidence</p>
            <p>2. Track AI triage &amp; departmental assignment</p>
            <p>3. Review resolution notes or reopen if unresolved</p>
          </div>
        </div>
      </div>
    </div>
  );
}
