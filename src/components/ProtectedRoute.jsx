// Guards routes that require authentication and (optionally) a specific role.

import { useEffect } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { homePathForRole } from '../auth/roles';
import { useToast } from './toast/ToastContext';
import Spinner from './Spinner';

export default function ProtectedRoute({ allow }) {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return (
      <div className="page-center">
        <Spinner size={32} label="Checking your session" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Authenticated but wrong role: notify and send them to their own dashboard.
  if (allow && !allow.includes(user.role)) {
    return <AccessDenied to={homePathForRole(user.role)} />;
  }

  return <Outlet />;
}

function AccessDenied({ to }) {
  const toast = useToast();
  useEffect(() => {
    toast.error('Access denied');
    // Run once on mount for this denied navigation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <Navigate to={to} replace />;
}
