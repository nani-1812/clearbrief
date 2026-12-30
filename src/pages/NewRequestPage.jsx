import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { SAMPLE_MESSAGE } from '../data/mockData';
import { extractRequest, MAX_MESSAGE_LENGTH } from '../api/extractApi';

export default function NewRequestPage() {
  const location = useLocation();
  const updateState = location.state?.updateProjectId ? location.state : null;
  const isUpdateMode = Boolean(updateState);

  const [projectName, setProjectName] = useState(updateState?.projectName || '');
  const [message, setMessage] = useState(updateState?.originalMessage || '');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const { saveExtractResult } = useApp();
  const navigate = useNavigate();

  useEffect(() => {
    if (updateState) {
      setProjectName(updateState.projectName || '');
      setMessage(updateState.originalMessage || '');
    }
  }, [updateState?.updateProjectId]);

  const handleUseSample = () => {
    setProjectName('Northside Bakery Website Refresh');
    setMessage(SAMPLE_MESSAGE);
    setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!message.trim()) {
      setError('Please paste a client message before extracting.');
      return;
    }

    if (message.length > MAX_MESSAGE_LENGTH) {
      setError(
        `Message is too long (${message.length} characters). Maximum allowed is ${MAX_MESSAGE_LENGTH}.`
      );
      return;
    }

    setIsLoading(true);
    try {
      const result = await extractRequest(message);
      saveExtractResult(
        projectName,
        result,
        isUpdateMode
          ? {
              preserveActiveProject: true,
              projectId: updateState.updateProjectId,
              currentVersion: updateState.currentVersion,
            }
          : {}
      );
      navigate('/review-brief');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while extracting.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl">
      {/* Left column: Headline + doodle */}
      <div className="lg:col-span-5 flex flex-col items-start gap-gutter-lg">
        <h1 className="font-display text-display-lg-mobile md:text-display-lg rich-ink">
          {isUpdateMode ? (
            <>
              Update your
              <br />
              <span className="italic rich-accent-orange-text">clear</span> request.
            </>
          ) : (
            <>
              Paste a
              <br />
              <span className="italic rich-accent-orange-text">messy</span> request.
            </>
          )}
        </h1>
        <p className="font-body text-body-lg rich-ink-muted max-w-sm">
          Drop in raw client emails, Slack threads, or call notes. ClearBrief extracts confirmed facts, flags ambiguities, and links every point to its quote.
        </p>

        {/* Doodle character holding a messy note */}
        <svg
          viewBox="0 0 220 150"
          className="w-52 h-auto mt-2"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <line x1="15" y1="138" x2="205" y2="138" stroke="#08132B" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="4 4" />
          <circle cx="95" cy="84" r="44" fill="#D5E8EC" fillOpacity="0.7" />
          <circle cx="95" cy="48" r="20" fill="#FAF4E8" stroke="#08132B" strokeWidth="2.2" />
          <circle cx="88" cy="47" r="4.5" stroke="#08132B" strokeWidth="1.8" />
          <circle cx="102" cy="47" r="4.5" stroke="#08132B" strokeWidth="1.8" />
          <line x1="92.5" y1="47" x2="97.5" y2="47" stroke="#08132B" strokeWidth="1.8" />
          <path d="M89 58 Q95 55 101 58" stroke="#08132B" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M74 74 C74 67 116 67 116 74 L118 114 C106 118 84 118 72 114 Z" fill="#154E5C" stroke="#08132B" strokeWidth="2.2" />
          <line x1="86" y1="116" x2="84" y2="136" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="104" y1="116" x2="106" y2="136" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M116 84 Q134 84 144 74" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />
          {/* Note */}
          <path d="M142 52 L176 48 L178 88 L142 92 Z" fill="#FAF4E8" stroke="#08132B" strokeWidth="2" strokeLinejoin="round" />
          <line x1="149" y1="62" x2="169" y2="60" stroke="#B83B0A" strokeWidth="2" strokeLinecap="round" />
          <line x1="149" y1="71" x2="171" y2="69" stroke="#08132B" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="149" y1="80" x2="165" y2="78" stroke="#08132B" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </div>

      {/* Right column: Bent-pencil form card */}
      <div className="lg:col-span-7">
        <form
          onSubmit={handleSubmit}
          className="sketch-card rich-card-teal rich-offset-navy border-2 p-7 flex flex-col gap-5"
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor="project-name" className="font-label text-label-sm text-white">
              Project name
            </label>
            <input
              id="project-name"
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="e.g., Northside Bakery Website Refresh"
              className="w-full bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rounded-xs px-3.5 py-2.5 font-body text-body-md focus:outline-none focus:ring-2 focus:ring-warm-orange"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="client-message" className="font-label text-label-sm text-white">
                Paste your client&apos;s message
              </label>
              <button
                type="button"
                onClick={handleUseSample}
                className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] px-3 py-1 font-label text-label-sm hover:bg-[#EFE3CC] transition-colors cursor-pointer"
              >
                Use sample message
              </button>
            </div>
            <textarea
              id="client-message"
              rows={8}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                if (error) setError(null);
              }}
              disabled={isLoading}
              placeholder="Paste the client's email, Slack thread, or meeting notes here..."
              className="w-full bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rounded-xs p-3.5 font-body text-body-md focus:outline-none focus:ring-2 focus:ring-warm-orange resize-y disabled:opacity-70"
            />
            <div className="flex items-center justify-between gap-3">
              <p className="font-body text-[12px] text-[#D5E8EC]">
                Your text is sent to Google Gemini. Don&apos;t paste private information.
              </p>
              <span
                className={`font-mono text-[12px] whitespace-nowrap ${
                  message.length > MAX_MESSAGE_LENGTH ? 'text-[#FFDAD6] font-bold' : 'text-[#D5E8EC]'
                }`}
              >
                {message.length} / {MAX_MESSAGE_LENGTH}
              </span>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="bg-[#FFDAD6] text-[#93000A] border-2 border-[#08132B] rounded-xs px-4 py-3 font-body text-body-sm"
            >
              {error}
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
            <p className="font-body text-body-sm rich-card-body">
              {isLoading
                ? 'Extracting requirements from the backend...'
                : 'AI will separate confirmed facts, unclear points, and missing details.'}
            </p>
            <button
              type="submit"
              disabled={isLoading}
              className="sketch-btn rich-btn-orange px-7 py-2.5 border-2 font-label text-label-md transition-transform duration-state-change ease-state-change hover:-translate-y-0.5 cursor-pointer self-end sm:self-auto disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0"
            >
              {isLoading ? 'Extracting...' : 'Extract'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
