import { useCallback, useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { departmentsApi } from '../api/endpoints.js';
import { ErrorState, LoadingState } from '../components/UiStates.jsx';

export function DepartmentsSlaPage() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDepartments = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const data = await departmentsApi.list();
      setDepartments(data.departments || []);
    } catch (err) {
      setError(err.message || 'Failed to load departments.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Campus Departments &amp; SLA Policies
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Target turnaround hours by operational unit and ticket severity.
        </p>
      </div>

      {loading ? (
        <LoadingState label="Loading department directory..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadDepartments} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {departments.map((dept) => (
            <div
              key={dept._id}
              className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">{dept.name}</h2>
                  <p className="text-xs text-slate-500 mt-0.5">{dept.category}</p>
                </div>
                <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-xs font-semibold text-slate-700">
                  {dept.code}
                </span>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">{dept.description}</p>

              <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-100 text-center">
                {['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((level) => (
                  <div key={level} className="bg-slate-50 rounded-lg p-2 border border-slate-200">
                    <span className="block text-[10px] font-semibold text-slate-500">{level}</span>
                    <span className="inline-flex items-center gap-1 text-xs font-mono font-bold text-slate-900 mt-0.5">
                      <Clock className="w-3 h-3 text-blue-600" aria-hidden="true" />
                      {dept.slaHours?.[level] ?? '—'}h
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
