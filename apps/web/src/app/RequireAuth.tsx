import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useMe } from '../features/useMe';
import { errorMessage, isApiError } from '../lib/api';
import { Skeleton } from '../components/Skeleton';
import { ErrorPanel } from '../components/Panel';

export function RequireAuth() {
  const { data: me, isLoading, isError, error } = useMe();
  const location = useLocation();

  if (isLoading) {
    return (
      <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
        <Skeleton height="2.5rem" width="14rem" />
        <Skeleton height="12rem" />
      </div>
    );
  }

  if (isError) {
    if (isApiError(error) && error.status === 401) {
      return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
    }
    return <ErrorPanel message={errorMessage(error)} />;
  }

  if (!me) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
