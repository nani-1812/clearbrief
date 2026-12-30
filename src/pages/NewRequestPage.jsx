import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { SAMPLE_MESSAGE } from '../data/mockData';
import { compareRequest, extractRequest, MAX_MESSAGE_LENGTH } from '../api/extractApi';

function normalizeText(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function itemKey(item) {
  return `${item.category}|${normalizeText(item.text)}|${normalizeText(item.quote)}`;
}

export default function NewRequestPage() {
  const location = useLocation();
  const updateState = location.state?.updateProjectId ? location.state : null;
  const isUpdateMode = Boolean(updateState);

  const [projectName, setProjectName] = useState(updateState?.projectName || '');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState('');
  const [compareResult, setCompareResult] = useState(null);
  const [choices, setChoices] = useState({});
  const { saveExtractResult } = useApp();
  const navigate = useNavigate();

  useEffect(() => {
    if (updateState) {
      setProjectName(updateState.projectName || '');
      setMessage('');
      setCompareResult(null);
      setChoices({});
      setError(null);
      setNotice('');
    }
  }, [updateState?.updateProjectId]);

  const handleUseSample = () => {
    setProjectName('Northside Bakery Website Refresh');
    setMessage(SAMPLE_MESSAGE);
    setError(null);
  };

  const applyFinalUpdate = (result, resolvedChoices) => {
    const savedItems = Array.isArray(updateState?.savedItems) ? updateState.savedItems : [];
    const conflictedKeys = new Set(result.conflicts.map((c) => itemKey(c.old_item)));

    const unmentionedOld = savedItems.filter((item) => !conflictedKeys.has(itemKey(item)));
    const resolvedConflictItems = result.conflicts.map((c, idx) =>
      resolvedChoices[idx] === 'new' ? c.new_item : c.old_item
    );
    const finalItems = [...unmentionedOld, ...resolvedConflictItems, ...result.added_items];
    const combinedMessage = `${updateState.originalMessage || ''}\n\n--- Update ---\n\n${message.trim()}`;

    saveExtractResult(
      projectName,
      {
        original_message: combinedMessage,
        items: finalItems,
        rejected: [],
      },
      {
        preserveActiveProject: true,
        projectId: updateState.updateProjectId,
        currentVersion: updateState.currentVersion,
      }
    );
    navigate('/review-brief');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setNotice('');

    if (!message.trim()) {
      setError(
        isUpdateMode
          ? 'Please paste the client’s new message before comparing.'
          : 'Please paste a client message before extracting.'
      );
      return;
    }

    if (message.length > MAX_MESSAGE_LENGTH) {
      setError(
        `Message is too long (${message.length} characters). Maximum allowed is ${MAX_MESSAGE_LENGTH}.`
      );
      return;
    }

    if (isUpdateMode) {
      if (normalizeText(message) === normalizeText(updateState.originalMessage)) {
        setNotice('No changes found');
        return;
      }

      setIsLoading(true);
      try {
        const savedItems = Array.isArray(updateState.savedItems) ? updateState.savedItems : [];
        const result = await compareRequest(savedItems, message);
        if (result.added_items.length === 0 && result.conflicts.length === 0) {
          setNotice('No changes found');
          return;
        }
        if (result.conflicts.length === 0) {
          applyFinalUpdate(result, {});
          return;
        }
        setCompareResult(result);
        setChoices({});
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Something went wrong while comparing.');
      } finally {
        setIsLoading(false);
      }
      return;
    }

    setIsLoading(true);
    try {
      const result = await extractRequest(message);
      saveExtractResult(projectName, result);
      navigate('/review-brief');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while extracting.');
    } finally {
      setIsLoading(false);
    }
  };

  const allConflictsAnswered =
    compareResult &&
    compareResult.conflicts.every((_, idx) => choices[idx] === 'old' || choices[idx] === 'new');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl">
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
          {isUpdateMode
            ? 'Compare the client’s new message with the saved requirements before updating the project.'
            : 'Drop in raw client emails, Slack threads, or call notes. ClearBrief extracts confirmed facts, flags ambiguities, and links every point to its quote.'}
        </p>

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
          <path d="M142 52 L176 48 L178 88 L142 92 Z" fill="#FAF4E8" stroke="#08132B" strokeWidth="2" strokeLinejoin="round" />
          <line x1="149" y1="62" x2="169" y2="60" stroke="#B83B0A" strokeWidth="2" strokeLinecap="round" />
          <line x1="149" y1="71" x2="171" y2="69" stroke="#08132B" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="149" y1="80" x2="165" y2="78" stroke="#08132B" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </div>

      <div className="lg:col-span-7">
        {compareResult ? (
          <div className="sketch-card rich-card-teal rich-offset-navy border-2 p-7 flex flex-col gap-5">
            <div>
              <h2 className="font-headline text-headline-md text-white">Resolve conflicts</h2>
              <p className="font-body text-body-sm rich-card-body mt-1">
                Choose whether to keep the saved item or use the new item for every conflict before continuing.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  const next = {};
                  compareResult.conflicts.forEach((_, idx) => {
                    next[idx] = 'old';
                  });
                  setChoices(next);
                }}
                className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rich-offset-navy px-4 py-1.5 font-label text-label-sm hover:bg-[#EFE3CC] transition-colors cursor-pointer"
              >
                Keep all old
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = {};
                  compareResult.conflicts.forEach((_, idx) => {
                    next[idx] = 'new';
                  });
                  setChoices(next);
                }}
                className="sketch-btn rich-btn-orange px-4 py-1.5 border-2 font-label text-label-sm cursor-pointer"
              >
                Use all new
              </button>
            </div>

            <div className="flex flex-col gap-4">
              {compareResult.conflicts.map((conflict, idx) => (
                <div
                  key={idx}
                  className="bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rounded-xs p-4 flex flex-col gap-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div
                      className={`border-2 rounded-xs p-3 ${
                        choices[idx] === 'old' ? 'border-[#B83B0A] bg-[#FFEDE7]' : 'border-[#08132B]/30 bg-white'
                      }`}
                    >
                      <p className="font-label text-label-sm mb-1">Old item</p>
                      <p className="font-body text-body-sm">{conflict.old_item.text}</p>
                      {conflict.old_item.quote && (
                        <p className="font-mono text-[11px] text-[#384668] mt-1">
                          &ldquo;{conflict.old_item.quote}&rdquo;
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={() => setChoices((prev) => ({ ...prev, [idx]: 'old' }))}
                        className="mt-2 sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] px-3 py-1 font-label text-label-sm cursor-pointer"
                      >
                        Keep old
                      </button>
                    </div>

                    <div
                      className={`border-2 rounded-xs p-3 ${
                        choices[idx] === 'new' ? 'border-[#B83B0A] bg-[#FFEDE7]' : 'border-[#08132B]/30 bg-white'
                      }`}
                    >
                      <p className="font-label text-label-sm mb-1">New item</p>
                      <p className="font-body text-body-sm">{conflict.new_item.text}</p>
                      {conflict.new_item.quote && (
                        <p className="font-mono text-[11px] text-[#384668] mt-1">
                          &ldquo;{conflict.new_item.quote}&rdquo;
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={() => setChoices((prev) => ({ ...prev, [idx]: 'new' }))}
                        className="mt-2 sketch-btn rich-btn-orange border-2 px-3 py-1 font-label text-label-sm cursor-pointer"
                      >
                        Use new
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('/projects')}
                className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rich-offset-navy px-5 py-2 font-label text-label-md hover:bg-[#EFE3CC] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!allConflictsAnswered}
                onClick={() => applyFinalUpdate(compareResult, choices)}
                className="sketch-btn rich-btn-orange px-6 py-2 border-2 font-label text-label-md cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                Continue
              </button>
            </div>
          </div>
        ) : (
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
                readOnly={isUpdateMode}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="e.g., Northside Bakery Website Refresh"
                className="w-full bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rounded-xs px-3.5 py-2.5 font-body text-body-md focus:outline-none focus:ring-2 focus:ring-warm-orange read-only:opacity-80"
              />
            </div>

            {isUpdateMode && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="saved-message" className="font-label text-label-sm text-white">
                  Saved client message
                </label>
                <textarea
                  id="saved-message"
                  rows={4}
                  readOnly
                  value={updateState.originalMessage || ''}
                  className="w-full bg-[#EFE3CC] text-[#08132B] border-2 border-[#08132B] rounded-xs p-3.5 font-body text-body-sm resize-y"
                />
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="client-message" className="font-label text-label-sm text-white">
                  {isUpdateMode ? "Paste the client's new message" : "Paste your client's message"}
                </label>
                {!isUpdateMode && (
                  <button
                    type="button"
                    onClick={handleUseSample}
                    className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] px-3 py-1 font-label text-label-sm hover:bg-[#EFE3CC] transition-colors cursor-pointer"
                  >
                    Use sample message
                  </button>
                )}
              </div>
              <textarea
                id="client-message"
                rows={isUpdateMode ? 5 : 8}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (error) setError(null);
                  if (notice) setNotice('');
                }}
                disabled={isLoading}
                placeholder={
                  isUpdateMode
                    ? "Paste the client's new message here..."
                    : "Paste the client's email, Slack thread, or meeting notes here..."
                }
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

            {notice && (
              <div
                role="status"
                className="bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rounded-xs px-4 py-3 font-body text-body-sm"
              >
                {notice}
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
              <p className="font-body text-body-sm rich-card-body">
                {isLoading
                  ? isUpdateMode
                    ? 'Comparing new message with saved items...'
                    : 'Extracting requirements from the backend...'
                  : isUpdateMode
                    ? 'Saved project stays unchanged until you click Approve.'
                    : 'AI will separate confirmed facts, unclear points, and missing details.'}
              </p>
              <div className="flex items-center gap-3 self-end sm:self-auto">
                {isUpdateMode && (
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => navigate('/projects')}
                    className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rich-offset-navy px-5 py-2.5 font-label text-label-md hover:bg-[#EFE3CC] transition-colors cursor-pointer disabled:opacity-60"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="sketch-btn rich-btn-orange px-7 py-2.5 border-2 font-label text-label-md transition-transform duration-state-change ease-state-change hover:-translate-y-0.5 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                >
                  {isLoading
                    ? isUpdateMode
                      ? 'Comparing...'
                      : 'Extracting...'
                    : isUpdateMode
                      ? 'Compare'
                      : 'Extract'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
