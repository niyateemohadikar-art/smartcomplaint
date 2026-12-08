import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';

function BootstrapApp() {
  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 max-w-md w-full shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">ResolveAI</h1>
        <p className="text-sm text-slate-600 mt-1">
          Smart Campus Complaint Management System workspace initialized.
        </p>
      </div>
    </main>
  );
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BootstrapApp />
  </StrictMode>
);
