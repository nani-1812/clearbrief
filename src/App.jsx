import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import AppLayout from './components/AppLayout';

const HomePage = lazy(() => import('./pages/HomePage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'));
const NewRequestPage = lazy(() => import('./pages/NewRequestPage'));
const ProjectsPage = lazy(() => import('./pages/ProjectsPage'));
const ReviewBriefPage = lazy(() => import('./pages/ReviewBriefPage'));
const ChangesPage = lazy(() => import('./pages/ChangesPage'));

function PageLoader() {
  return (
    <div className="flex items-center justify-center py-24">
      <p className="font-body text-body-md rich-ink-muted">Opening page…</p>
    </div>
  );
}

function ProtectedRoute({ children }) {
  const { user, authLoading } = useApp();

  if (authLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="font-body text-body-md rich-ink-muted">Checking your account…</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppLayout>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route
                path="/new-request"
                element={
                  <ProtectedRoute>
                    <NewRequestPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/projects"
                element={
                  <ProtectedRoute>
                    <ProjectsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/review-brief"
                element={
                  <ProtectedRoute>
                    <ReviewBriefPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/changes/:projectId"
                element={
                  <ProtectedRoute>
                    <ChangesPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/changes" element={<Navigate to="/projects" replace />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </AppLayout>
      </BrowserRouter>
    </AppProvider>
  );
}
