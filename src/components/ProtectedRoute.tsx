import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, authReady } = useAuth();

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#070913] p-6">
        <div className="w-full max-w-md space-y-4">
          <div className="h-8 w-36 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse mx-auto" />
          <div className="h-44 rounded-2xl bg-slate-200/70 dark:bg-slate-800/60 animate-pulse" />
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
