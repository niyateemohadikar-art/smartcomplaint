import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ROLES, getRoleHomeRoute } from './utils/constants.js';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { ComplainantLayout } from './layouts/ComplainantLayout.jsx';
import { OperationsSidebarLayout } from './layouts/OperationsSidebarLayout.jsx';
import { LandingPage } from './pages/LandingPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { StudentPortalPage } from './pages/StudentPortalPage.jsx';
import { NewComplaintPage } from './pages/NewComplaintPage.jsx';
import { AdminTriagePage } from './pages/AdminTriagePage.jsx';
import { DeptQueuePage } from './pages/DeptQueuePage.jsx';
import { DepartmentsSlaPage } from './pages/DepartmentsSlaPage.jsx';
import { AiAuditPage } from './pages/AiAuditPage.jsx';
import { AnalyticsPage } from './pages/AnalyticsPage.jsx';

function FallbackRedirect() {
  const { user, loading, isAuthenticated } = useAuth();
  if (loading) return null;
  if (!isAuthenticated) return <Navigate to="/" replace />;
  return <Navigate to={getRoleHomeRoute(user.role)} replace />;
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Complainant Portal */}
          <Route
            path="/portal"
            element={
              <ProtectedRoute allowedRoles={[ROLES.COMPLAINANT]}>
                <ComplainantLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<StudentPortalPage />} />
            <Route path="new" element={<NewComplaintPage />} />
          </Route>

          {/* Department Staff Workspace */}
          <Route
            path="/staff"
            element={
              <ProtectedRoute allowedRoles={[ROLES.DEPARTMENT_STAFF]}>
                <OperationsSidebarLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/staff/queue" replace />} />
            <Route path="queue" element={<DeptQueuePage filterMode="assigned" />} />
            <Route path="in-progress" element={<DeptQueuePage filterMode="in_progress" />} />
            <Route path="resolved" element={<DeptQueuePage filterMode="resolved" />} />
          </Route>

          {/* Admin Console */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
                <OperationsSidebarLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/admin/triage" replace />} />
            <Route path="triage" element={<AdminTriagePage mode="triage" />} />
            <Route path="complaints" element={<AdminTriagePage mode="all" />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="departments" element={<DepartmentsSlaPage />} />
            <Route path="ai-audit" element={<AiAuditPage />} />
          </Route>

          <Route path="*" element={<FallbackRedirect />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
export default App;
