import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import { Shield } from 'lucide-react';

const ProtectedRoute = ({ requiredRole }) => {
  const { isAuthenticated, loading, initializing, isAdmin } = useAuth();

  if (loading || initializing) {
    return (
      <div className="min-h-screen bg-brand-bg flex flex-col items-center justify-center text-slate-500">
        <div className="relative flex items-center justify-center w-20 h-20">
          <div className="absolute inset-0 border border-blue-100 rounded-full animate-ping opacity-75"></div>
          <div className="absolute inset-2 border-2 border-t-cyan-300 border-r-transparent border-b-blue-300 border-l-transparent rounded-full animate-spin"></div>
          <Shield className="w-8 h-8 text-blue-600 relative animate-pulse" />
        </div>
        <div className="mt-6 text-sm tracking-widest font-sans text-blue-600 uppercase animate-pulse">
          Establishing Secure Session...
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole === 'admin' && !isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
