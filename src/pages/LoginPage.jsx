import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export default function LoginPage() {
  const location = useLocation();
  const initialMode = location.state?.mode === 'signup' ? 'signup' : 'login';
  const [mode, setMode] = useState(initialMode);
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

  const demoEmail = import.meta.env.VITE_DEMO_EMAIL?.trim() || '';
  const demoPassword = import.meta.env.VITE_DEMO_PASSWORD || '';

  useEffect(() => {
    if (location.state?.mode === 'signup') {
      setMode('signup');
    } else if (location.state?.mode === 'login') {
      setMode('login');
    }
  }, [location.state?.mode]);

  const validate = () => {
    const nextErrors = {};
    if (mode === 'signup' && !fullName.trim()) {
      nextErrors.fullName = 'Tell us your name first.';
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim()) {
      nextErrors.email = 'Add your email to continue.';
    } else if (!emailPattern.test(email.trim())) {
      nextErrors.email = "That doesn't look like an email. Check for typos.";
    }
    if (mode !== 'forgot' && !password.trim()) {
      nextErrors.password = 'Add your password to continue.';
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
          setAuthError(error.message || "We couldn't send the link. Check your email and try again.");
          return;
        }
        setAuthNotice('Check your email for a link to pick a new password.');
      } else if (mode === 'login') {
        const { data, error } = await login(trimmedEmail, password);
        if (error) {
          setAuthError(error.message || "We couldn't log you in. Check your email and password.");
          return;
        }
        if (data?.session) {
          navigate('/projects');
        } else {
          setAuthError("We couldn't log you in right now. Try again.");
        }
      } else {
        const { data, error } = await signup(trimmedEmail, password, fullName.trim());
        if (error) {
          setAuthError(error.message || "We couldn't make your account. Try again.");
          return;
        }
        if (data?.session) {
          navigate('/projects');
        } else {
          setAuthNotice(
            'Account made! Check your email and click the link to finish up.'
          );
        }
      }
    } catch (err) {
      setAuthError(err?.message || 'Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    if (isSubmitting) return;
    if (!demoEmail || !demoPassword) {
      setAuthError('Demo account is not configured yet. Add VITE_DEMO_EMAIL and VITE_DEMO_PASSWORD to .env.');
      setAuthNotice('');
      return;
    }

    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPassword);
    setErrors({});
    setAuthError('');
    setAuthNotice('');
    setIsSubmitting(true);

    try {
      const { data, error } = await login(demoEmail, demoPassword);
      if (error) {
        setAuthError(error.message || "We couldn't open the demo account right now. Try again.");
        return;
      }
      if (data?.session) {
        navigate('/projects');
      } else {
        setAuthError("We couldn't open the demo account right now. Try again.");
      }
    } catch (err) {
      setAuthError(err?.message || 'Something went wrong. Please try again.');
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
              your <span className="italic rich-accent-orange-text">simple</span> space.
            </>
          ) : mode === 'forgot' ? (
            <>
              Reset your
              <br />
              <span className="italic rich-accent-orange-text">ClearBrief</span> password.
            </>
          ) : (
            <>
              Make your
              <br />
              <span className="italic rich-accent-orange-text">ClearBrief</span> account.
            </>
          )}
        </h1>
        <p className="font-body text-body-lg rich-ink-muted max-w-md">
          Log in to turn messy client messages into clear briefs and keep every project saved.
        </p>

        {mode === 'signup' ? (
          <svg
            key="signup-illustration"
            viewBox="0 0 240 164"
            className="hidden md:block w-full max-w-[240px] h-auto mt-2"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            focusable="false"
          >
            <line
              x1="14"
              y1="148"
              x2="226"
              y2="148"
              stroke="#08132B"
              strokeOpacity="0.35"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
            <circle cx="128" cy="84" r="52" fill="#D5E8EC" fillOpacity="0.7" />

            <path
              d="M196 28 L199 36 L207 39 L199 42 L196 50 L193 42 L185 39 L193 36 Z"
              fill="#B83B0A"
              stroke="#08132B"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />

            <rect
              x="104"
              y="40"
              width="78"
              height="98"
              rx="6"
              fill="#FAF4E8"
              stroke="#08132B"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <rect
              x="128"
              y="31"
              width="30"
              height="16"
              rx="3"
              fill="#B83B0A"
              stroke="#08132B"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <line x1="136" y1="39" x2="150" y2="39" stroke="#FAF4E8" strokeWidth="2" strokeLinecap="round" />

            <path
              d="M116 69 L120.5 73.5 L128 64.5"
              pathLength="1"
              stroke="#B83B0A"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="auth-signup-check"
            />
            <line x1="134" y1="69" x2="169" y2="69" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="117" y1="90" x2="169" y2="90" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="117" y1="111" x2="156" y2="111" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />

            <circle cx="58" cy="58" r="16" fill="#FAF4E8" stroke="#08132B" strokeWidth="2.2" />
            <path d="M44 53 C46 41 70 41 72 53" fill="#08132B" />
            <circle cx="52.5" cy="58.5" r="1.6" fill="#08132B" />
            <circle cx="63.5" cy="58.5" r="1.6" fill="#08132B" />
            <path d="M53 65 Q58 69 63 65" stroke="#08132B" strokeWidth="1.8" strokeLinecap="round" />
            <path
              d="M41 82 C41 75 75 75 75 82 L77 124 C66 128 50 128 39 124 Z"
              fill="#154E5C"
              stroke="#08132B"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <line x1="50" y1="126" x2="48" y2="146" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="66" y1="126" x2="68" y2="146" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />

            <g className="auth-signup-pen">
              <path d="M74 90 Q90 86 102 74" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />
              <line x1="94" y1="79" x2="112" y2="68" stroke="#08132B" strokeWidth="3.2" strokeLinecap="round" />
              <path
                d="M111 68.5 L117 65 L114 70.5 Z"
                fill="#B83B0A"
                stroke="#B83B0A"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
            </g>
          </svg>
        ) : (
          <svg
            key="login-illustration"
            viewBox="0 0 240 164"
            className="hidden md:block w-full max-w-[240px] h-auto mt-2"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            focusable="false"
          >
            <line
              x1="14"
              y1="148"
              x2="226"
              y2="148"
              stroke="#08132B"
              strokeOpacity="0.35"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
            <circle cx="122" cy="84" r="52" fill="#D5E8EC" fillOpacity="0.7" />

            <path
              d="M128 32 L188 28 L192 108 L132 112 Z"
              fill="#FAF4E8"
              stroke="#08132B"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path
              d="M140 50 L143.5 53.5 L150 46.5"
              stroke="#B83B0A"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <line x1="155" y1="50" x2="179" y2="48.5" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="141" y1="68" x2="180" y2="65.5" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="142" y1="86" x2="172" y2="84" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />

            <g className="auth-shackle-lift">
              <path
                d="M107 72 V54 C107 38 143 38 143 54 V60"
                stroke="#08132B"
                strokeWidth="7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M107 72 V54 C107 38 143 38 143 54 V60"
                stroke="#FAF4E8"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>

            <rect
              x="92"
              y="72"
              width="66"
              height="60"
              rx="8"
              fill="#154E5C"
              stroke="#08132B"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <circle cx="125" cy="98" r="8" fill="#FAF4E8" stroke="#08132B" strokeWidth="2.2" />
            <path
              d="M122 104 L120 118 H130 L128 104 Z"
              fill="#FAF4E8"
              stroke="#08132B"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />

            <g className="auth-key-enter">
              <path
                d="M34 86 Q60 66 90 78"
                stroke="#B83B0A"
                strokeWidth="2"
                strokeDasharray="4 4"
                strokeLinecap="round"
              />
              <circle cx="52" cy="112" r="14" fill="#B83B0A" stroke="#08132B" strokeWidth="2.2" />
              <circle cx="50" cy="112" r="5" fill="#FAF4E8" stroke="#08132B" strokeWidth="2" />
              <path
                d="M65 108 L108 98"
                stroke="#08132B"
                strokeWidth="6.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M65 108 L108 98"
                stroke="#B83B0A"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M94 102 L96 111 M103 100 L105 108"
                stroke="#08132B"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </svg>
        )}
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
              {mode === 'login' ? 'Log in' : mode === 'signup' ? 'Make account' : 'Reset password'}
            </h2>
            <p className="font-body text-body-sm rich-card-body mt-1">
              {mode === 'login'
                ? 'Type your email and password to open your projects.'
                : mode === 'signup'
                  ? 'Make an account to save your projects and briefs.'
                  : "Type your email and we'll send you a reset link."}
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
                Your name
              </label>
              <input
                id="signup-name"
                type="text"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: undefined }));
                }}
                placeholder="e.g. Maya Lin"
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
              placeholder="you@example.com"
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
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="auth-password" className="font-label text-label-sm text-white">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="font-body text-[12px] text-[#D5E8EC] hover:text-white underline cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-orange rounded-xs"
                >
                  {showPassword ? 'Hide password' : 'Show password'}
                </button>
              </div>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                  }}
                  placeholder="Type your password"
                  aria-invalid={Boolean(errors.password)}
                  className="w-full bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rounded-xs px-3.5 py-2.5 font-body text-body-md focus:outline-none focus:ring-2 focus:ring-warm-orange"
                />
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
              className="sketch-btn rich-btn-orange flex-1 py-2.5 px-5 border-2 font-label text-label-md transition-transform duration-state-change ease-state-change hover:-translate-y-0.5 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
            >
              {isSubmitting
                ? mode === 'login'
                  ? 'Logging in...'
                  : mode === 'signup'
                    ? 'Making account...'
                    : 'Sending link...'
                : mode === 'login'
                  ? 'Log in'
                  : mode === 'signup'
                    ? 'Make account'
                    : 'Send link'}
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={toggleMode}
              className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rich-offset-navy py-2.5 px-5 font-label text-label-md hover:bg-[#EFE3CC] transition-colors cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
            >
              {mode === 'login' ? 'Sign up' : 'Log in'}
            </button>
          </div>

          {mode === 'login' && (
            <div className="border-t border-white/25 pt-4 flex flex-col gap-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleDemoLogin}
                className="sketch-btn w-full bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rich-offset-navy py-2.5 px-5 font-label text-label-md hover:bg-[#EFE3CC] transition-colors cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
              >
                Try demo account
              </button>
              <p className="font-body text-[12px] text-[#D5E8EC] text-center">
                Demo account. Your changes may reset later.
              </p>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
