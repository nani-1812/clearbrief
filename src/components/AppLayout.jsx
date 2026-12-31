import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import BackgroundTriangles from './BackgroundTriangles';
import Navbar from './Navbar';
import { useApp } from '../context/AppContext';

export default function AppLayout({ children }) {
  const { toast } = useApp();
  const { pathname } = useLocation();
  const isFullWidth = pathname === '/review-brief';
  const [visibleToast, setVisibleToast] = useState(toast);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    if (toast) {
      setVisibleToast(toast);
      setIsExiting(false);
      return;
    }
    if (!visibleToast) return;
    setIsExiting(true);
    const timer = setTimeout(() => {
      setVisibleToast(null);
      setIsExiting(false);
    }, 300);
    return () => clearTimeout(timer);
  }, [toast]);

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
      {visibleToast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] px-5 py-3 font-label text-label-md rich-offset-navy whitespace-nowrap max-w-[calc(100vw-2rem)] truncate print:hidden ${
            isExiting ? 'toast-exit' : 'toast-enter'
          }`}
        >
          {visibleToast}
        </div>
      )}
    </div>
  );
}
