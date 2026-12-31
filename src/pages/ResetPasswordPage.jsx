import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export default function ResetPasswordPage() {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { updatePassword } = useApp();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setError('');
    setSuccess('');

    if (!newPassword.trim()) {
      setError('Type a new password first.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Those two passwords don't match. Check and try again.");
      return;
    }

    setIsSubmitting(true);
    try {
      const { error: updateError } = await updatePassword(newPassword);
      if (updateError) {
        setError(updateError.message || "We couldn't save your new password. Try again.");
        return;
      }
      setSuccess('All set! Your new password is saved. You can log in now.');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err?.message || 'Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl">
      <div className="lg:col-span-6 flex flex-col items-start gap-gutter-lg">
        <h1 className="font-display text-display-lg-mobile md:text-display-lg rich-ink">
          Pick a new
          <br />
          <span className="italic rich-accent-orange-text">password</span>.
        </h1>
        <p className="font-body text-body-lg rich-ink-muted max-w-md">
          Type your new password twice to get back into ClearBrief.
        </p>
      </div>

      <div className="lg:col-span-6 flex justify-center lg:justify-end">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="sketch-card rich-card-teal rich-offset-navy border-2 p-8 w-full max-w-md flex flex-col gap-5"
        >
          <div>
            <h2 className="font-headline text-headline-md text-white">New password</h2>
            <p className="font-body text-body-sm rich-card-body mt-1">
              Choose a password you'll remember.
            </p>
          </div>

          {error && (
            <p
              role="alert"
              className="font-body text-body-sm text-[#FFDAD6] bg-[#93000A]/40 border border-[#FFDAD6]/50 rounded-xs px-3 py-2"
            >
              {error}
            </p>
          )}

          {success && (
            <p
              role="status"
              className="font-body text-body-sm text-[#08132B] bg-[#FAF4E8] border-2 border-[#08132B] rounded-xs px-3 py-2"
            >
              {success}
            </p>
          )}

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="new-password" className="font-label text-label-sm text-white">
                New password
              </label>
              <button
                type="button"
                onClick={() => setShowNewPassword((prev) => !prev)}
                className="font-body text-[12px] text-[#D5E8EC] hover:text-white underline cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-orange rounded-xs"
              >
                {showNewPassword ? 'Hide password' : 'Show password'}
              </button>
            </div>
            <div className="relative">
              <input
                id="new-password"
                type={showNewPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Type your new password"
                className="w-full bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rounded-xs px-3.5 py-2.5 font-body text-body-md focus:outline-none focus:ring-2 focus:ring-warm-orange"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="confirm-password" className="font-label text-label-sm text-white">
                Type it again
              </label>
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                className="font-body text-[12px] text-[#D5E8EC] hover:text-white underline cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-orange rounded-xs"
              >
                {showConfirmPassword ? 'Hide password' : 'Show password'}
              </button>
            </div>
            <div className="relative">
              <input
                id="confirm-password"
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Type the same password again"
                className="w-full bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rounded-xs px-3.5 py-2.5 font-body text-body-md focus:outline-none focus:ring-2 focus:ring-warm-orange"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="sketch-btn rich-btn-orange flex-1 py-2.5 px-5 border-2 font-label text-label-md transition-transform duration-state-change ease-state-change hover:-translate-y-0.5 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
            >
              {isSubmitting ? 'Saving...' : 'Save password'}
            </button>
            <Link
              to="/login"
              className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rich-offset-navy py-2.5 px-5 font-label text-label-md hover:bg-[#EFE3CC] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
            >
              Log in
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
