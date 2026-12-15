import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/common/ProtectedRoute';
import AppLayout from './components/layout/AppLayout';
import DeactivatedCenterModal from './components/common/DeactivatedCenterModal';
import { useAuth } from './context/AuthContext';

import Login from './pages/auth/Login';
import Dashboard from './pages/dashboard/Dashboard';
import SuperAdminDashboard from './pages/dashboard/Superadmindashboard';
import Charges from './pages/charges/Charges';
import Entries from './pages/charges/Entries';
import CompanyMaster from './pages/company/CompanyMaster';
import GlobalUsers from './pages/users/Globalusers';
import UserManagement from './pages/users/UserManagement';
import Expenses from './pages/expenses/Expenses';
import Trash from './pages/superadmin/Trash';
import Settings from './pages/settings/Settings';
import Profile from './pages/profile/Profile';
import Support from './pages/support/Support';
import ImpersonationLogs from './pages/superadmin/ImpersonationLogs';

const ADMIN = ['owner', 'superadmin'];

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'superadmin' ? '/company-master' : user.role === 'staff' ? '/charges' : '/dashboard'} replace />;
}

// Tenant-scoped page: a superadmin must pick a center to manage first (requireCompanyContext).
const Tenant = ({ roles, children }) => (
  <ProtectedRoute roles={roles} requireCompanyContext>{children}</ProtectedRoute>
);

export default function App() {
  return (
    <>
      <DeactivatedCenterModal />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<RootRedirect />} />

        <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
          <Route path="/dashboard" element={<Tenant roles={ADMIN}><Dashboard /></Tenant>} />
          <Route path="/charges" element={<Tenant roles={['owner', 'staff']}><Charges /></Tenant>} />
          <Route path="/entries" element={<Tenant roles={ADMIN}><Entries /></Tenant>} />
          <Route path="/expenses" element={<Tenant roles={ADMIN}><Expenses /></Tenant>} />
          <Route path="/users" element={<Tenant roles={ADMIN}><UserManagement /></Tenant>} />
          <Route path="/settings" element={<Tenant roles={ADMIN}><Settings /></Tenant>} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="/support" element={<ProtectedRoute><Support /></ProtectedRoute>} />

          {/* --- Superadmin (platform-wide) --- */}
          <Route path="/company-master" element={<ProtectedRoute roles={['superadmin']}><CompanyMaster /></ProtectedRoute>} />
          <Route path="/superadmin/dashboard" element={<ProtectedRoute roles={['superadmin']}><SuperAdminDashboard /></ProtectedRoute>} />
          <Route path="/superadmin/users" element={<ProtectedRoute roles={['superadmin']}><GlobalUsers /></ProtectedRoute>} />
          <Route path="/superadmin/trash" element={<ProtectedRoute roles={['superadmin']}><Trash /></ProtectedRoute>} />
          <Route path="/superadmin/audit-log" element={<ProtectedRoute roles={['superadmin']}><ImpersonationLogs /></ProtectedRoute>} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}