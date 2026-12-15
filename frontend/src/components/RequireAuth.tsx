import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Spinner } from './Feedback';

export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, initializing } = useAuth();
  const location = useLocation();

  if (initializing) return <Spinner />;

  if (!user) {
    // remember where they were going so we can send them back after login
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return children;
}
