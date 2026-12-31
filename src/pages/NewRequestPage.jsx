import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { SAMPLE_MESSAGE } from '../data/mockData';
import { compareRequest, extractRequest, MAX_MESSAGE_LENGTH } from '../api/extractApi';
import {
  CompareLoadingState,
  ReadingMessageLoader,
  useDelayedLoading,
} from '../components/LoadingStates';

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
  const [touched, setTouched] = useState({ projectName: false, message: false });
  const [sampleFadeKey, setSampleFadeKey] = useState(0);
  const [compareResult, setCompareResult] = useState(null);
  const [choices, setChoices] = useState({});
  const [cardMinHeight, setCardMinHeight] = useState(420);
  const messageRef = useRef(null);
  const formCardRef = useRef(null);
  const showLoadingVisual = useDelayedLoading(isLoading, 300);
  const { saveExtractResult, showToast } = useApp();
  const navigate = useNavigate();

  useEffect(() => {
    if (updateState) {
      setProjectName(updateState.projectName || '');
      setMessage('');
      setCompareResult(null);
      setChoices({});
      setError(null);
      setNotice('');
      setTouched({ projectName: false, message: false });
    }
  }, [updateState?.updateProjectId]);

  useEffect(() => {
    const el = messageRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 384)}px`;
  }, [message, sampleFadeKey]);

  const handleUseSample = () => {
    setProjectName('Northside Bakery Website Refresh');
    setMessage(SAMPLE_MESSAGE);
    setError(null);
    setNotice('');
    setTouched({ projectName: false, message: false });
    setSampleFadeKey((prev) => prev + 1);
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
    showToast('Update ready to review!');
    navigate('/review-brief');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isLoading) return;
    setError(null);
    setNotice('');

    if (!projectName.trim()) {
      setTouched((prev) => ({ ...prev, projectName: true }));
      return;
    }

    if (!message.trim()) {
      setTouched((prev) => ({ ...prev, message: true }));
      setError(
        isUpdateMode
          ? "Paste your client's new message first."
          : 'Paste your client message first.'
      );
      return;
    }

    if (message.length > MAX_MESSAGE_LENGTH) {
      setError(
        `That message is too long (${message.length} letters). Keep it under ${MAX_MESSAGE_LENGTH} and try again.`
      );
      return;
    }

    if (isUpdateMode) {
      if (normalizeText(message) === normalizeText(updateState.originalMessage)) {
        setNotice('Looks the same — no changes found.');
        return;
      }

      if (formCardRef.current) {
        setCardMinHeight(Math.max(formCardRef.current.offsetHeight, 360));
      }
      setIsLoading(true);
      try {
        const savedItems = Array.isArray(updateState.savedItems) ? updateState.savedItems : [];
        const result = await compareRequest(savedItems, message);
        if (result.added_items.length === 0 && result.conflicts.length === 0) {
          setNotice('Looks the same — no changes found.');
          return;
        }
        if (result.conflicts.length === 0) {
          applyFinalUpdate(result, {});
          return;
        }
        setCompareResult(result);
        setChoices({});
      } catch (err) {
        setError(err instanceof Error ? err.message : "We couldn't check that message. Try again.");
      } finally {
        setIsLoading(false);
      }
      return;
    }

    if (formCardRef.current) {
      setCardMinHeight(Math.max(formCardRef.current.offsetHeight, 420));
    }
    setIsLoading(true);
    try {
      const result = await extractRequest(message);
      saveExtractResult(projectName, result);
      navigate('/review-brief');
    } catch (err) {
      setError(err instanceof Error ? err.message : "We couldn't read that. Try pasting the message again.");
    } finally {
      setIsLoading(false);
    }
  };

  const hasProjectName = Boolean(projectName.trim());
  const hasMessage = Boolean(message.trim());
  const canSubmit = hasProjectName && hasMessage && !isLoading;

  const nameError = !isUpdateMode && touched.projectName && !hasProjectName
    ? 'Add a project name first.'
    : '';
  const messageError = touched.message && !hasMessage
    ? isUpdateMode
      ? "Paste your client's new message first."
      : 'Paste your client message first.'
    : '';

  let counterClass = 'text-[#D5E8EC]';
  if (message.length >= MAX_MESSAGE_LENGTH) {
    counterClass = 'bg-[#B83B0A] text-white border border-[#08132B] px-1.5 py-0.5 rounded-xs font-bold';
  } else if (message.length >= 4500) {
    counterClass = 'bg-[#FAF4E8] text-[#B83B0A] border border-[#B83B0A] px-1.5 py-0.5 rounded-xs font-bold';
  }

  const allConflictsAnswered =
    compareResult &&
    compareResult.conflicts.every((_, idx) => choices[idx] === 'old' || choices[idx] === 'new');

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 items-center gap-gutter-xl w-full min-w-0">
      <div className="md:col-span-5 flex flex-col items-start gap-gutter-lg min-w-0">
        <div className="new-req-heading flex flex-col gap-gutter-md">
          <h1 className="font-display text-display-lg-mobile md:text-display-lg rich-ink">
            {isUpdateMode ? (
              <>
                Add a new
                <br />
                client <span className="italic rich-accent-orange-text">update</span>.
              </>
            ) : (
              <>
                Paste a
                <br />
                <span className="italic rich-accent-orange-text">messy</span> message.
              </>
            )}
          </h1>
          <p className="font-body text-body-lg rich-ink-muted max-w-sm">
            {isUpdateMode
              ? "We'll compare your client's new message with what you saved earlier."
              : 'Drop in emails, chats, or call notes. We pull out what is clear, what needs a check, and the exact words from your client.'}
          </p>
        </div>

        <svg
          viewBox="0 0 220 150"
          className="new-req-illustration w-52 h-auto mt-2"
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

      <div className="md:col-span-7 min-w-0">
        {showLoadingVisual ? (
          isUpdateMode ? (
            <CompareLoadingState minHeight={Math.max(cardMinHeight - 52, 280)} />
          ) : (
            <ReadingMessageLoader minHeight={cardMinHeight} />
          )
        ) : compareResult ? (
          <div className="new-req-card sketch-card rich-card-teal rich-offset-navy border-2 p-7 flex flex-col gap-5">
            <div>
              <h2 className="font-headline text-headline-md text-white">Pick what to keep</h2>
              <p className="font-body text-body-sm rich-card-body mt-1">
                Some things changed. Pick the old version or the new version for each one.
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
                className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rich-offset-navy px-4 py-1.5 font-label text-label-sm hover:bg-[#EFE3CC] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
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
                className="sketch-btn rich-btn-orange px-4 py-1.5 border-2 font-label text-label-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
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
                      <p className="font-label text-label-sm mb-1">Before</p>
                      <p className="font-body text-body-sm">{conflict.old_item.text}</p>
                      {conflict.old_item.quote && (
                        <p className="font-mono text-[11px] text-[#384668] mt-1">
                          &ldquo;{conflict.old_item.quote}&rdquo;
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={() => setChoices((prev) => ({ ...prev, [idx]: 'old' }))}
                        className="mt-2 sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] px-3 py-1 font-label text-label-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
                      >
                        Keep old
                      </button>
                    </div>

                    <div
                      className={`border-2 rounded-xs p-3 ${
                        choices[idx] === 'new' ? 'border-[#B83B0A] bg-[#FFEDE7]' : 'border-[#08132B]/30 bg-white'
                      }`}
                    >
                      <p className="font-label text-label-sm mb-1">Now</p>
                      <p className="font-body text-body-sm">{conflict.new_item.text}</p>
                      {conflict.new_item.quote && (
                        <p className="font-mono text-[11px] text-[#384668] mt-1">
                          &ldquo;{conflict.new_item.quote}&rdquo;
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={() => setChoices((prev) => ({ ...prev, [idx]: 'new' }))}
                        className="mt-2 sketch-btn rich-btn-orange border-2 px-3 py-1 font-label text-label-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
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
                className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rich-offset-navy px-5 py-2 font-label text-label-md hover:bg-[#EFE3CC] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!allConflictsAnswered}
                onClick={() => applyFinalUpdate(compareResult, choices)}
                className="sketch-btn rich-btn-orange px-6 py-2 border-2 font-label text-label-md cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
              >
                Continue
              </button>
            </div>
          </div>
        ) : (
          <form
            ref={formCardRef}
            onSubmit={handleSubmit}
            noValidate
            className="new-req-card sketch-card rich-card-teal rich-offset-navy border-2 p-7 flex flex-col gap-5"
          >
            <div className="flex flex-col gap-1.5">
              <label htmlFor="project-name" className="font-label text-label-sm text-white">
                Project name
              </label>
              <input
                key={`name-${sampleFadeKey}`}
                id="project-name"
                type="text"
                value={projectName}
                readOnly={isUpdateMode}
                disabled={isLoading}
                onChange={(e) => {
                  setProjectName(e.target.value);
                  if (error) setError(null);
                }}
                onBlur={() => {
                  if (!isUpdateMode) {
                    setTouched((prev) => ({ ...prev, projectName: true }));
                  }
                }}
                aria-invalid={Boolean(nameError)}
                aria-describedby={nameError ? 'project-name-error' : undefined}
                placeholder="e.g. Bakery website"
                className={`${sampleFadeKey > 0 ? 'new-req-sample-fade' : ''} w-full bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rounded-xs px-3.5 py-2.5 font-body text-body-md transition-shadow duration-150 focus:outline-none focus:ring-2 focus:ring-[#B83B0A] read-only:opacity-80 disabled:opacity-70`}
              />
              {nameError && (
                <p id="project-name-error" role="alert" className="font-body text-body-sm text-[#FFDAD6]">
                  {nameError}
                </p>
              )}
            </div>

            {isUpdateMode && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="saved-message" className="font-label text-label-sm text-white">
                  What your client wrote before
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
                  {isUpdateMode ? 'New message from your client' : 'What your client wrote'}
                </label>
                {!isUpdateMode && (
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={handleUseSample}
                    className="sketch-btn bg-transparent text-white border-2 border-white/80 px-3 py-1 font-label text-label-sm hover:bg-white/15 transition-colors duration-150 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
                  >
                    Try an example
                  </button>
                )}
              </div>
              <textarea
                key={`msg-${sampleFadeKey}`}
                ref={messageRef}
                id="client-message"
                rows={isUpdateMode ? 5 : 6}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (error) setError(null);
                  if (notice) setNotice('');
                }}
                onBlur={() => setTouched((prev) => ({ ...prev, message: true }))}
                disabled={isLoading}
                aria-invalid={Boolean(messageError)}
                aria-describedby={messageError ? 'client-message-error' : undefined}
                placeholder={
                  isUpdateMode
                    ? 'Paste the new email or chat from your client here...'
                    : 'Example: Hi! We need a 5-page bakery website before May 15...'
                }
                className={`${sampleFadeKey > 0 ? 'new-req-sample-fade' : ''} w-full bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rounded-xs p-3.5 font-body text-body-md transition-shadow duration-150 focus:outline-none focus:ring-2 focus:ring-[#B83B0A] min-h-[140px] max-h-96 overflow-y-auto resize-none disabled:opacity-70`}
              />
              {messageError && (
                <p id="client-message-error" role="alert" className="font-body text-body-sm text-[#FFDAD6]">
                  {messageError}
                </p>
              )}
              <div className="flex items-center justify-between gap-3">
                <p className="font-body text-[12px] text-[#D5E8EC]">
                  We send this to Google Gemini to read it. Skip private info like passwords.
                </p>
                <span className={`font-mono text-[12px] whitespace-nowrap transition-colors duration-150 ${counterClass}`}>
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
                {!hasProjectName || !hasMessage
                  ? isUpdateMode
                    ? 'Paste the new message to continue.'
                    : 'Add a project name and paste the message to continue.'
                  : isUpdateMode
                    ? "Your saved project won't change until you save it."
                    : "We'll sort this into Confirmed, Unclear, and Missing."}
              </p>
              <div className="flex items-center gap-3 self-end sm:self-auto">
                {isUpdateMode && (
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => navigate('/projects')}
                    className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rich-offset-navy px-5 py-2.5 font-label text-label-md hover:bg-[#EFE3CC] transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  disabled={!canSubmit}
                  className="sketch-btn rich-btn-orange inline-flex items-center justify-center gap-2 px-7 py-2.5 border-2 font-label text-label-md transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
                >
                  {isUpdateMode ? 'Check changes' : 'Read message'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
