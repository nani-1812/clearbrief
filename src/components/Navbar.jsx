import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

function ActiveTriangle() {
  return (
    <svg
      aria-hidden="true"
      className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 w-3 h-2.5"
      viewBox="0 0 12 10"
      fill="none"
    >
      <path
        d="M6 1 L11 9 L1 9 Z"
        fill="#B83B0A"
        stroke="#08132B"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function Navbar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useApp();
  const [showSignOutModal, setShowSignOutModal] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  useEffect(() => {
    if (!showSignOutModal) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isSigningOut) {
        setShowSignOutModal(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [showSignOutModal, isSigningOut]);

  const handleConfirmSignOut = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isSigningOut) return;
    setIsSigningOut(true);
    const result = await logout();
    setIsSigningOut(false);
    setShowSignOutModal(false);
    if (!result?.error) {
      navigate('/login');
    }
  };

  const isHome = pathname === '/';
  const isNewRequest = pathname === '/new-request';
  const isProjects = pathname === '/projects' || pathname.startsWith('/changes') || pathname === '/review-brief';
  const isLogin = pathname === '/login';

  return (
    <header className="relative z-10 w-full border-b-2 rich-header print:hidden">
      <div className="w-full px-6 py-gutter-lg flex items-center justify-between gap-gutter-lg">
        <Link
          to="/"
          className="inline-flex items-center gap-gutter-sm group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-orange rounded-sm px-1"
        >
          <svg width="32" height="32" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M6 5.5C12 4.8 22 4.5 29 5.5C30 12 30.2 22 29.5 30C22 30.8 13 30.5 6.5 29.8C5.5 22 5.4 13 6 5.5Z" fill="#FAF4E8" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M11 13.5H24.5" stroke="#08132B" strokeWidth="2" strokeLinecap="round" />
            <path d="M11 19H21.5" stroke="#08132B" strokeWidth="2" strokeLinecap="round" />
            <path d="M11 24.5L15.5 24.5" stroke="#B83B0A" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M21 23L23.5 25.5L28 19.5" stroke="#B83B0A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="font-headline text-title-lg rich-ink tracking-tight">ClearBrief</span>
        </Link>

        <nav aria-label="Primary navigation" className="flex items-center gap-gutter-xl">
          <Link
            to="/"
            aria-current={isHome ? 'page' : undefined}
            className={`relative font-label text-label-lg py-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-orange rounded-sm ${
              isHome ? 'rich-ink' : 'rich-ink-muted hover:opacity-80 transition-opacity duration-state-change ease-state-change'
            }`}
          >
            Home
            {isHome && <ActiveTriangle />}
          </Link>

          <Link
            to="/new-request"
            aria-current={isNewRequest ? 'page' : undefined}
            className={`relative font-label text-label-lg py-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-orange rounded-sm ${
              isNewRequest ? 'rich-ink' : 'rich-ink-muted hover:opacity-80 transition-opacity duration-state-change ease-state-change'
            }`}
          >
            New project
            {isNewRequest && <ActiveTriangle />}
          </Link>

          <Link
            to="/projects"
            aria-current={isProjects ? 'page' : undefined}
            className={`relative font-label text-label-lg py-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-orange rounded-sm ${
              isProjects ? 'rich-ink' : 'rich-ink-muted hover:opacity-80 transition-opacity duration-state-change ease-state-change'
            }`}
          >
            My projects
            {isProjects && <ActiveTriangle />}
          </Link>

          {user ? (
            <button
              type="button"
              onClick={() => setShowSignOutModal(true)}
              className="sketch-btn rich-btn-orange inline-flex items-center justify-center px-gutter-lg py-gutter-sm border-2 font-label text-label-md transition-transform duration-state-change ease-state-change hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-orange"
              title={`Logged in as ${user.email}`}
            >
              Log out
            </button>
          ) : (
            <div className="flex items-center gap-3">
              <Link
                to="/login"
                aria-current={isLogin ? 'page' : undefined}
                className="relative sketch-btn bg-transparent text-[#08132B] border-2 border-[#08132B] inline-flex items-center justify-center px-gutter-lg py-gutter-sm font-label text-label-md hover:bg-[#08132B]/5 transition-colors duration-state-change ease-state-change cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-orange"
              >
                Log in
                {isLogin && <ActiveTriangle />}
              </Link>
              <Link
                to="/login"
                state={{ mode: 'signup' }}
                className="sketch-btn rich-btn-orange inline-flex items-center justify-center px-gutter-lg py-gutter-sm border-2 font-label text-label-md transition-transform duration-state-change ease-state-change hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-orange"
              >
                Sign up
              </Link>
            </div>
          )}
        </nav>
      </div>

      {showSignOutModal &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="signout-dialog-message"
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#08132B]/40 p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget && !isSigningOut) {
                setShowSignOutModal(false);
              }
            }}
          >
            <div className="sketch-card bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rich-offset-navy p-6 w-full max-w-sm flex flex-col gap-5">
              <p id="signout-dialog-message" className="font-headline text-title-lg rich-ink">
                Log out? You can log back in anytime.
              </p>
              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  disabled={isSigningOut}
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowSignOutModal(false);
                  }}
                  className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rich-offset-navy px-5 py-2 font-label text-label-md hover:bg-[#EFE3CC] transition-colors cursor-pointer disabled:opacity-70"
                >
                  Stay here
                </button>
                <button
                  type="button"
                  disabled={isSigningOut}
                  onClick={handleConfirmSignOut}
                  className="sketch-btn rich-btn-orange px-5 py-2 border-2 font-label text-label-md transition-transform duration-state-change ease-state-change hover:-translate-y-0.5 cursor-pointer disabled:opacity-70"
                >
                  {isSigningOut ? 'Logging out...' : 'Log out'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </header>
  );
}
