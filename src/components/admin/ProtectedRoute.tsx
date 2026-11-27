import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

interface ProtectedRouteProps {
  children?: ReactNode;
}

/**
 * Route guard for all /admin/* pages (except /admin/login).
 * Redirects unauthenticated visitors to /admin/login while preserving
 * their originally requested admin URL so they return there after login.
 */
export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    const requestedPath = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to="/admin/login" replace state={{ from: requestedPath }} />;
  }

  return children ? <>{children}</> : <Outlet />;
}
