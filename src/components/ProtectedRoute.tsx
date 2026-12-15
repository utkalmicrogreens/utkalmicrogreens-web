import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { isStaffRole, useAuth, UserRole } from '../context/AuthContext';

export function ProtectedRoute({
  children,
  requiredRole,
}: {
  children: React.ReactNode;
  requiredRole?: 'staff' | UserRole;
}) {
  const { user, authLoading } = useAuth();
  const location = useLocation();

  const needsStaff =
    requiredRole === 'staff' ||
    (requiredRole !== undefined && isStaffRole(requiredRole));

  if (authLoading) {
    return (
      <div className="min-h-[45vh] flex items-center justify-center text-sm text-muted" role="status">
        Checking your account…
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        state={{
          from: location,
          reason: needsStaff
            ? 'Sign in with an Owner, Manager, Editor, or Fulfillment staff account to access the Admin Dashboard.'
            : 'Sign in or create an account to continue.',
          preferredTab: needsStaff ? 'admin' : 'login',
        }}
        replace
      />
    );
  }

  if (requiredRole === 'staff' && !isStaffRole(user.role)) {
    return (
      <Navigate
        to="/login"
        state={{
          from: location,
          reason:
            'Staff access required. Sign in with an Owner-assigned staff email below.',
          preferredTab: 'admin',
        }}
        replace
      />
    );
  }

  if (
    requiredRole &&
    requiredRole !== 'staff' &&
    user.role !== requiredRole
  ) {
    return (
      <Navigate
        to="/login"
        state={{
          from: location,
          reason: 'You do not have permission to access this route.',
          preferredTab: needsStaff ? 'admin' : 'login',
        }}
        replace
      />
    );
  }

  return <>{children}</>;
}
