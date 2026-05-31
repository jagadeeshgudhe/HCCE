import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import Contracts from './pages/Contracts';
import ContractUpload from './pages/ContractUpload';
import ContractView from './pages/ContractView';
import ComplianceDashboard from './pages/ComplianceDashboard';
import AuditHistory from './pages/AuditHistory';
import AdminPanel from './pages/AdminPanel';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public auth routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          {/* Protected routes wrapped in DashboardLayout */}
          <Route element={<ProtectedRoute />}>
            <Route element={<DashboardLayout />}>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/contracts" element={<Contracts />} />
              <Route path="/contracts/upload" element={<ContractUpload />} />
              <Route path="/contracts/view/:id" element={<ContractView />} />
              <Route path="/compliance" element={<ComplianceDashboard />} />
              <Route path="/compliance/:contractId" element={<ComplianceDashboard />} />
              <Route path="/audit-history" element={<AuditHistory />} />
              <Route element={<ProtectedRoute requiredRole="admin" />}>
                <Route path="/admin" element={<AdminPanel />} />
              </Route>
            </Route>
          </Route>

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#111827',
              color: '#E2E8F0',
              border: '1px solid #1E293B',
              fontSize: '13px',
            },
          }}
        />
      </Router>
    </AuthProvider>
  );
}

export default App;
