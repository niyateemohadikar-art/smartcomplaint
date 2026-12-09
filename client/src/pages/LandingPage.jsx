import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Bot,
  CheckCircle2,
  Clock,
  GitBranch,
  Lock,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getRoleHomeRoute } from '../utils/constants.js';

export function LandingPage() {
  const { isAuthenticated, user } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-blue-900 text-white flex items-center justify-center shadow-sm">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="text-lg font-bold tracking-tight text-slate-900">ResolveAI</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-slate-900 transition">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-slate-900 transition">
              How It Works
            </a>
            <a href="#for-students" className="hover:text-slate-900 transition">
              For Students
            </a>
            <a href="#for-admins" className="hover:text-slate-900 transition">
              For Admins
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {isAuthenticated && user ? (
              <Link
                to={getRoleHomeRoute(user.role)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition"
              >
                Open Dashboard
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-white via-slate-50 to-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-50 border border-violet-200 text-violet-800 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-violet-600" aria-hidden="true" />
              AI-Powered Campus Complaint Management System
            </span>

            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12]">
              Report Issues.
              <br />
              Track Progress.
              <br />
              <span className="text-blue-700">Get Resolved.</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              ResolveAI helps students and faculty report campus grievances effortlessly, enables
              administrators to verify and route tickets with human-in-the-loop AI triage, and tracks
              every step through audited resolution.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to={isAuthenticated && user ? getRoleHomeRoute(user.role) : '/register'}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition"
              >
                {isAuthenticated ? 'Go to My Portal' : 'Get Started'}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition"
              >
                How It Works
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                Zero-data-loss intake
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-blue-600" aria-hidden="true" />
                Role-based access control
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-violet-600" aria-hidden="true" />
                Audited SLA tracking
              </span>
            </div>
          </div>

          {/* Right Hero Showcase Card */}
          <div className="lg:col-span-6">
            <div className="bg-slate-950 rounded-2xl p-3 shadow-2xl border border-slate-800">
              <div className="flex items-center gap-1.5 px-2 pb-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                <span className="ml-2 text-[11px] font-mono text-slate-400">
                  resolveai.campus.edu/admin/triage
                </span>
              </div>

              <div className="bg-slate-50 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Live Triage Pipeline
                    </p>
                    <p className="text-base font-bold text-slate-900 mt-0.5">
                      Advisory AI + Human Verification
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-violet-100 border border-violet-200 text-violet-800 font-mono text-xs font-semibold">
                    v1.0.0
                  </span>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-800">
                      CMP-2026-00482
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-900 border border-red-300">
                      CRITICAL
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">
                    Exposed electrical wiring near Block C stairwell
                  </p>
                  <div className="bg-violet-50 border border-violet-200 rounded-lg p-3 flex items-center justify-between gap-2">
                    <div className="text-xs">
                      <p className="font-semibold text-violet-950 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-violet-600" aria-hidden="true" />
                        Suggested: Electrical &amp; Civil Works
                      </p>
                      <p className="text-violet-700 mt-0.5 font-mono">
                        DEPT_ELEC_MAINT · 96% Confidence
                      </p>
                    </div>
                    <span className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold shrink-0">
                      Accept &amp; Assign
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5 text-center">
                  <div className="bg-white border border-slate-200 rounded-lg p-2.5">
                    <span className="block text-[10px] font-semibold text-slate-500 uppercase">
                      Domains
                    </span>
                    <span className="block text-base font-bold text-slate-900 mt-0.5">6 Depts</span>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-lg p-2.5">
                    <span className="block text-[10px] font-semibold text-slate-500 uppercase">
                      AI Latency Cap
                    </span>
                    <span className="block text-base font-bold font-mono text-blue-700 mt-0.5">
                      2.5s
                    </span>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-lg p-2.5">
                    <span className="block text-[10px] font-semibold text-slate-500 uppercase">
                      Governance
                    </span>
                    <span className="block text-base font-bold text-emerald-700 mt-0.5">
                      Audited
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-10">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Built for Operational Clarity
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-2">
            Every complaint moves through a deterministic lifecycle with transparent accountability.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-3">
            <span className="w-11 h-11 rounded-xl bg-violet-50 border border-violet-200 text-violet-700 flex items-center justify-center">
              <Bot className="w-5 h-5" aria-hidden="true" />
            </span>
            <h3 className="text-lg font-semibold text-slate-900">AI-Powered Categorization</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Automatically analyzes grievance descriptions to suggest category, severity priority,
              and target campus department—with safe human-in-the-loop verification.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-3">
            <span className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
              <GitBranch className="w-5 h-5" aria-hidden="true" />
            </span>
            <h3 className="text-lg font-semibold text-slate-900">Smart Workflow</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Step-by-step tracking from submission to triage, departmental assignment, resolution
              summary, and audited closure—or complainant reopening if needed.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-3">
            <span className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center">
              <BarChart3 className="w-5 h-5" aria-hidden="true" />
            </span>
            <h3 className="text-lg font-semibold text-slate-900">Real-Time Analytics</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Live MongoDB aggregations reveal campus zone hotspots, department turnaround times,
              and AI accuracy vs. human override audit logs.
            </p>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="bg-white border-y border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              How ResolveAI Works
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-2">
              A four-stage operational loop designed for reliability even during AI downtime.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                step: '01',
                title: 'Submit Grievance',
                desc: 'Students or faculty select a campus zone, describe the issue, attach photo evidence, and immediately receive a tracking code.',
              },
              {
                step: '02',
                title: 'Advisory AI Triage',
                desc: 'Our FastAPI microservice recommends category, priority, and department within 2.5 seconds—falling back gracefully if offline.',
              },
              {
                step: '03',
                title: 'Admin Verification',
                desc: 'Campus administrators review AI suggestions in one click or override & reassign with logged audit feedback.',
              },
              {
                step: '04',
                title: 'Resolution & Closure',
                desc: 'Department staff update progress and submit a mandatory resolution summary before final administrative closure.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-2.5"
              >
                <span className="inline-block font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-blue-900 text-white">
                  STEP {item.step}
                </span>
                <h3 className="text-base font-semibold text-slate-900">{item.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Role Spotlights: For Students & For Admins */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div
          id="for-students"
          className="bg-white border border-slate-200 rounded-2xl p-7 shadow-sm flex flex-col justify-between space-y-5"
        >
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-xs font-semibold">
              <Users className="w-3.5 h-3.5" aria-hidden="true" />
              For Students &amp; Faculty
            </span>
            <h3 className="text-xl font-bold text-slate-900">
              Fast Reporting &amp; Transparent Timelines
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Submit hostel, IT, sanitation, academic, or electrical issues in under a minute, track
              live status changes, and reopen tickets if an issue persists.
            </p>
          </div>
          <div>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition"
            >
              Register Campus ID
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div
          id="for-admins"
          className="bg-slate-950 text-white rounded-2xl p-7 shadow-sm flex flex-col justify-between space-y-5"
        >
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-500/20 border border-violet-400/30 text-violet-200 text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              For Administrators &amp; Dept Staff
            </span>
            <h3 className="text-xl font-bold">
              High-Throughput Triage &amp; SLA Governance
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              Filter campus-wide queues by priority and zone, inspect AI confidence rationales in a
              slide-over drawer, dispatch technicians, and monitor operational KPIs.
            </p>
          </div>
          <div>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white text-slate-900 hover:bg-slate-100 text-sm font-semibold transition"
            >
              Operations Sign In
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-white border-t border-slate-200 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-2 font-semibold text-slate-700">
            <ShieldCheck className="w-4 h-4 text-blue-900" aria-hidden="true" />
            ResolveAI – Smart Campus Complaint Management System
          </div>
          <div className="flex items-center gap-4">
            <Link to="/login" className="hover:text-slate-900">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-slate-900">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
