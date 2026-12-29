import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import AppLayout from './components/AppLayout';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import NewRequestPage from './pages/NewRequestPage';
import ProjectsPage from './pages/ProjectsPage';
import ReviewBriefPage from './pages/ReviewBriefPage';
import ChangesPage from './pages/ChangesPage';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppLayout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/new-request" element={<NewRequestPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/review-brief" element={<ReviewBriefPage />} />
            <Route path="/changes" element={<ChangesPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppLayout>
      </BrowserRouter>
    </AppProvider>
  );
}
