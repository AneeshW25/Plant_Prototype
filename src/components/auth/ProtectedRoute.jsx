import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function ProtectedRoute({
  children,
  adminOnly = false,
  requiredPermission = null,
}) {
  const { isAuthenticated, isAdmin, hasPermission, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div
        className="login-gateway-page"
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            color: 'var(--primary-light, #34d399)',
            fontSize: '0.92rem',
            fontWeight: 600,
            letterSpacing: '0.02em',
          }}
        >
          Verifying session...
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (adminOnly && !isAdmin) {
    return <Navigate to="/" replace />;
  }

  if (requiredPermission && !hasPermission(requiredPermission)) {
    return <Navigate to="/" replace />;
  }

  return children;
}
