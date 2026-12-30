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
      setError('Please enter a new password.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      const { error: updateError } = await updatePassword(newPassword);
      if (updateError) {
        setError(updateError.message || 'Unable to update password. Please try again.');
        return;
      }
      setSuccess('Your password has been updated. You can now log in with your new password.');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err?.message || 'An unexpected error occurred.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl">
      <div className="lg:col-span-6 flex flex-col items-start gap-gutter-lg">
        <h1 className="font-display text-display-lg-mobile md:text-display-lg rich-ink">
          Set a new
          <br />
          <span className="italic rich-accent-orange-text">clear</span> password.
        </h1>
        <p className="font-body text-body-lg rich-ink-muted max-w-md">
          Enter and confirm your new password to regain access to your ClearBrief workspace.
        </p>
      </div>

      <div className="lg:col-span-6 flex justify-center lg:justify-end">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="sketch-card rich-card-teal rich-offset-navy border-2 p-8 w-full max-w-md flex flex-col gap-5"
        >
          <div>
            <h2 className="font-headline text-headline-md text-white">Reset password</h2>
            <p className="font-body text-body-sm rich-card-body mt-1">
              Choose a new password for your account.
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
            <label htmlFor="new-password" className="font-label text-label-sm text-white">
              New password
            </label>
            <div className="relative">
              <input
                id="new-password"
                type={showNewPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (error) setError('');
                }}
                className="w-full bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rounded-xs px-3.5 pr-11 py-2.5 font-body text-body-md focus:outline-none focus:ring-2 focus:ring-warm-orange"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((prev) => !prev)}
                aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#08132B] hover:text-[#B83B0A] p-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-orange rounded-xs"
              >
                <span className="material-symbols-outlined text-[20px]">
                  {showNewPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="confirm-password" className="font-label text-label-sm text-white">
              Confirm password
            </label>
            <div className="relative">
              <input
                id="confirm-password"
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (error) setError('');
                }}
                className="w-full bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rounded-xs px-3.5 pr-11 py-2.5 font-body text-body-md focus:outline-none focus:ring-2 focus:ring-warm-orange"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#08132B] hover:text-[#B83B0A] p-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-orange rounded-xs"
              >
                <span className="material-symbols-outlined text-[20px]">
                  {showConfirmPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="sketch-btn rich-btn-orange flex-1 py-2.5 px-5 border-2 font-label text-label-md transition-transform duration-state-change ease-state-change hover:-translate-y-0.5 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:translate-y-0"
            >
              {isSubmitting ? 'Updating...' : 'Update password'}
            </button>
            <Link
              to="/login"
              className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rich-offset-navy py-2.5 px-5 font-label text-label-md hover:bg-[#EFE3CC] transition-colors cursor-pointer"
            >
              Back to Log in
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
