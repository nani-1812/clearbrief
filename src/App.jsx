import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import AppLayout from './components/AppLayout';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import NewRequestPage from './pages/NewRequestPage';
import ProjectsPage from './pages/ProjectsPage';
import ReviewBriefPage from './pages/ReviewBriefPage';
import ChangesPage from './pages/ChangesPage';

function ProtectedRoute({ children }) {
  const { user, authLoading } = useApp();

  if (authLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="font-body text-body-md rich-ink-muted">Checking authentication…</p>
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
        </AppLayout>
      </BrowserRouter>
    </AppProvider>
  );
}
