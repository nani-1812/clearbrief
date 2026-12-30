import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export default function LoginPage() {
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [errors, setErrors] = useState({});
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { login, signup, resetPassword } = useApp();
  const navigate = useNavigate();

  const validate = () => {
    const nextErrors = {};
    if (mode === 'signup' && !fullName.trim()) {
      nextErrors.fullName = 'Please enter your full name.';
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim()) {
      nextErrors.email = 'Please enter your email address.';
    } else if (!emailPattern.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (mode !== 'forgot' && !password.trim()) {
      nextErrors.password = 'Please enter your password.';
    }
    return nextErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setAuthError('');
      setAuthNotice('');
      return;
    }

    setErrors({});
    setAuthError('');
    setAuthNotice('');
    setIsSubmitting(true);

    try {
      const trimmedEmail = email.trim();
      if (mode === 'forgot') {
        const { error } = await resetPassword(trimmedEmail);
        if (error) {
          setAuthError(error.message || 'Unable to send reset link. Please try again.');
          return;
        }
        setAuthNotice('Check your email for the password reset link.');
      } else if (mode === 'login') {
        const { data, error } = await login(trimmedEmail, password);
        if (error) {
          setAuthError(error.message || 'Unable to log in. Please check your credentials.');
          return;
        }
        if (data?.session) {
          navigate('/projects');
        } else {
          setAuthError('No active session was returned. Please try again.');
        }
      } else {
        const { data, error } = await signup(trimmedEmail, password, fullName.trim());
        if (error) {
          setAuthError(error.message || 'Unable to create account. Please try again.');
          return;
        }
        if (data?.session) {
          navigate('/projects');
        } else {
          setAuthNotice(
            'Account created. Please check your email to confirm your address before logging in.'
          );
        }
      }
    } catch (err) {
      setAuthError(err?.message || 'An unexpected authentication error occurred.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleMode = () => {
    setMode((m) => (m === 'login' ? 'signup' : 'login'));
    setErrors({});
    setAuthError('');
    setAuthNotice('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl">
      {/* Left column: Welcome headline + doodle */}
      <div className="lg:col-span-6 flex flex-col items-start gap-gutter-lg">
        <h1 className="font-display text-display-lg-mobile md:text-display-lg rich-ink">
          {mode === 'login' ? (
            <>
              Welcome back to
              <br />
              your <span className="italic rich-accent-orange-text">clear</span> workspace.
            </>
          ) : (
            <>
              Create your
              <br />
              <span className="italic rich-accent-orange-text">clear</span> workspace.
            </>
          )}
        </h1>
        <p className="font-body text-body-lg rich-ink-muted max-w-md">
          Sign in to review client requests, approve evidence-backed briefs, and track scope changes.
        </p>

        {/* Doodle Character */}
        <svg
          viewBox="0 0 220 150"
          className="w-52 h-auto mt-2"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <line x1="15" y1="138" x2="205" y2="138" stroke="#08132B" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="4 4" />
          <circle cx="110" cy="82" r="46" fill="#F9D8C9" fillOpacity="0.7" />
          <circle cx="110" cy="48" r="20" fill="#FAF4E8" stroke="#08132B" strokeWidth="2.2" />
          <path d="M92 42 C94 28 126 28 128 42" fill="#08132B" />
          <circle cx="103" cy="48" r="1.8" fill="#08132B" />
          <circle cx="117" cy="48" r="1.8" fill="#08132B" />
          <path d="M103 56 Q110 62 117 56" stroke="#08132B" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M88 74 C88 67 132 67 132 74 L134 114 C122 118 98 118 86 114 Z" fill="#154E5C" stroke="#08132B" strokeWidth="2.2" />
          <path d="M96 71 Q110 80 124 71" stroke="#B83B0A" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="100" y1="116" x2="98" y2="136" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="120" y1="116" x2="122" y2="136" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M88 84 L74 100" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M132 84 L148 98" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="142" y1="104" x2="155" y2="91" stroke="#B83B0A" strokeWidth="3" strokeLinecap="round" />
        </svg>
      </div>

      {/* Right column: Bent-pencil Login / Sign up card */}
      <div className="lg:col-span-6 flex justify-center lg:justify-end">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="sketch-card rich-card-teal rich-offset-navy border-2 p-8 w-full max-w-md flex flex-col gap-5"
        >
          <div>
            <h2 className="font-headline text-headline-md text-white">
              {mode === 'login' ? 'Log in' : mode === 'signup' ? 'Sign up' : 'Forgot password'}
            </h2>
            <p className="font-body text-body-sm rich-card-body mt-1">
              {mode === 'login'
                ? 'Enter your team email and password to open your projects.'
                : mode === 'signup'
                  ? 'Create a team account to start turning messy requests into clear briefs.'
                  : 'Enter your registered email address and we will send you a reset link.'}
            </p>
          </div>

          {authError && (
            <p
              role="alert"
              className="font-body text-body-sm text-[#FFDAD6] bg-[#93000A]/40 border border-[#FFDAD6]/50 rounded-xs px-3 py-2"
            >
              {authError}
            </p>
          )}

          {authNotice && (
            <p
              role="status"
              className="font-body text-body-sm text-[#08132B] bg-[#FAF4E8] border-2 border-[#08132B] rounded-xs px-3 py-2"
            >
              {authNotice}
            </p>
          )}

          {mode === 'signup' && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="signup-name" className="font-label text-label-sm text-white">
                Full name
              </label>
              <input
                id="signup-name"
                type="text"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: undefined }));
                }}
                placeholder="Maya Lin"
                aria-invalid={Boolean(errors.fullName)}
                className="w-full bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rounded-xs px-3.5 py-2.5 font-body text-body-md focus:outline-none focus:ring-2 focus:ring-warm-orange"
              />
              {errors.fullName && (
                <p role="alert" className="font-body text-body-sm text-[#FFDAD6]">
                  {errors.fullName}
                </p>
              )}
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="auth-email" className="font-label text-label-sm text-white">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
              }}
              aria-invalid={Boolean(errors.email)}
              className="w-full bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rounded-xs px-3.5 py-2.5 font-body text-body-md focus:outline-none focus:ring-2 focus:ring-warm-orange"
            />
            {errors.email && (
              <p role="alert" className="font-body text-body-sm text-[#FFDAD6]">
                {errors.email}
              </p>
            )}
          </div>

          {mode !== 'forgot' && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="auth-password" className="font-label text-label-sm text-white">
                Password
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                  }}
                  aria-invalid={Boolean(errors.password)}
                  className="w-full bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rounded-xs px-3.5 pr-11 py-2.5 font-body text-body-md focus:outline-none focus:ring-2 focus:ring-warm-orange"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#08132B] hover:text-[#B83B0A] p-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-orange rounded-xs"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
              {errors.password && (
                <p role="alert" className="font-body text-body-sm text-[#FFDAD6]">
                  {errors.password}
                </p>
              )}
              {mode === 'login' && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => {
                      setMode('forgot');
                      setErrors({});
                      setAuthError('');
                      setAuthNotice('');
                    }}
                    className="font-body text-body-sm text-[#D5E8EC] hover:text-white underline cursor-pointer disabled:opacity-70"
                  >
                    Forgot password?
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="sketch-btn rich-btn-orange flex-1 py-2.5 px-5 border-2 font-label text-label-md transition-transform duration-state-change ease-state-change hover:-translate-y-0.5 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:translate-y-0"
            >
              {isSubmitting
                ? mode === 'login'
                  ? 'Logging in...'
                  : mode === 'signup'
                    ? 'Creating account...'
                    : 'Sending...'
                : mode === 'login'
                  ? 'Log in'
                  : mode === 'signup'
                    ? 'Create account'
                    : 'Send Reset Link'}
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={toggleMode}
              className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rich-offset-navy py-2.5 px-5 font-label text-label-md hover:bg-[#EFE3CC] transition-colors cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {mode === 'login' ? 'Sign up' : 'Back to Log in'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
