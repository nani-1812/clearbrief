import React from 'react';
import { useLocation } from 'react-router-dom';
import BackgroundTriangles from './BackgroundTriangles';
import Navbar from './Navbar';
import { useApp } from '../context/AppContext';

export default function AppLayout({ children }) {
  const { toast } = useApp();
  const { pathname } = useLocation();
  const isFullWidth = pathname === '/review-brief';

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden flex flex-col">
      <BackgroundTriangles />
      <Navbar />
      <main
        className={`relative z-10 flex-1 w-full flex flex-col ${
          isFullWidth
            ? 'px-6 py-8'
            : 'max-w-6xl mx-auto px-page-margin py-12 justify-center'
        }`}
      >
        {children}
      </main>
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] px-5 py-3 font-label text-label-md rich-offset-navy"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
