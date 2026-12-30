import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

const STATUS_LABELS = {
  confirmed: 'Confirmed',
  unclear: 'Unclear',
  missing: 'Missing',
};

function formatCategory(category) {
  return category
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function SampleContentBadge({ dark = false }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-xs border font-mono text-[11px] uppercase tracking-wide whitespace-nowrap ${
        dark
          ? 'bg-[#FAF4E8] text-[#08132B] border-[#08132B]'
          : 'bg-[#F9D8C9] text-[#5A1B00] border-[#08132B]'
      }`}
    >
      Sample content
    </span>
  );
}

function StatusRoofCard({
  title,
  items,
  structuredItems,
  quote,
  headerBgClass,
  shadowStyle,
  isOpen,
  onOpen,
  onClose,
  onToggle,
}) {
  const hasStructured = Array.isArray(structuredItems);
  const isMissing = title === 'Missing';

  return (
    <div
      onMouseEnter={onOpen}
      onMouseLeave={onClose}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      style={shadowStyle}
      className={`relative sketch-card rich-card-teal border-2 overflow-hidden flex flex-col cursor-pointer transition-transform duration-150 ease-out origin-center ${
        isOpen ? 'scale-[1.03] z-30' : 'scale-100 z-0'
      }`}
    >
      <div className={`${headerBgClass} border-b-2 border-[#08132B] px-4 py-2.5`}>
        <h3 className="font-headline text-title-md text-[#08132B]">
          {title}
        </h3>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="flex flex-col gap-2">
          {hasStructured ? (
            structuredItems.length === 0 ? (
              <p className="font-body text-body-sm text-[#D5E8EC]">
                No {title.toLowerCase()} items.
              </p>
            ) : (
              <ul className="flex flex-col gap-2.5 font-body text-body-sm rich-card-body">
                {structuredItems.map((item, idx) => (
                  <li
                    key={`${item.category}-${idx}`}
                    className="border-t border-white/20 first:border-t-0 pt-2 first:pt-0 flex flex-col gap-1"
                  >
                    <span className="font-mono text-[11px] text-[#D5E8EC]">
                      {formatCategory(item.category)}
                    </span>
                    <p className="text-white leading-snug break-words">{item.text}</p>
                    {isOpen && (
                      isMissing ? (
                        <p className="font-mono text-[11px] leading-snug text-[#D5E8EC] break-words">
                          Not mentioned in the client&apos;s message
                        </p>
                      ) : item.quote ? (
                        <p className="font-mono text-[11px] leading-snug text-[#D5E8EC] break-words">
                          Quote: &ldquo;{item.quote}&rdquo;
                        </p>
                      ) : null
                    )}
                    {item.warning && (
                      <p className="bg-[#FFDAD6] text-[#93000A] border border-[#08132B] rounded-xs px-2 py-1 text-[11px] leading-snug">
                        Warning: {item.warning}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )
          ) : (
            <ul className="flex flex-col gap-1.5 font-body text-body-sm rich-card-body">
              {items.map((item, idx) => (
                <li key={idx} className="break-words">{item}</li>
              ))}
            </ul>
          )}
        </div>

        {!hasStructured && isOpen && (
          <p className="font-mono text-[11px] leading-snug text-[#D5E8EC] border-t border-white/20 pt-2 break-words">
            {isMissing ? "Not mentioned in the client's message" : quote}
          </p>
        )}
      </div>
    </div>
  );
}

export default function ReviewBriefPage() {
  const {
    brief,
    extractResult,
    updateBriefText,
    toggleChecklistItem,
    updateQuestion,
    saveQuestions,
    approveBrief,
    showToast,
  } = useApp();
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [selectedQuestions, setSelectedQuestions] = useState([]);
  const [editingIndex, setEditingIndex] = useState(null);
  const [editingText, setEditingText] = useState('');
  const [copyMessage, setCopyMessage] = useState('');
  const [activeColumn, setActiveColumn] = useState(null);
  const columnsRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (columnsRef.current && !columnsRef.current.contains(event.target)) {
        setActiveColumn(null);
      }
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, []);

  const toggleQuestionSelection = (idx) => {
    setSelectedQuestions((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx]
    );
    if (copyMessage) setCopyMessage('');
  };

  const startEditingQuestion = (idx, text) => {
    setEditingIndex(idx);
    setEditingText(text);
  };

  const saveEditedQuestion = async (idx) => {
    const trimmed = editingText.trim();
    const finalValue = trimmed || brief.questions[idx];
    const nextQuestions = brief.questions.map((q, i) => (i === idx ? finalValue : q));
    setEditingIndex(null);
    setEditingText('');
    if (finalValue !== brief.questions[idx]) {
      updateQuestion(idx, finalValue);
      await saveQuestions(nextQuestions);
    }
  };

  const handleCopyQuestions = async () => {
    const orderedSelected = selectedQuestions
      .filter((idx) => idx >= 0 && idx < brief.questions.length)
      .sort((a, b) => a - b);

    if (orderedSelected.length === 0) {
      setCopyMessage('Select at least one question');
      return;
    }

    const formatted = orderedSelected
      .map((idx, position) => {
        const text = editingIndex === idx ? editingText.trim() || brief.questions[idx] : brief.questions[idx];
        return `${position + 1}. ${text}`;
      })
      .join('\n');

    try {
      await navigator.clipboard.writeText(formatted);
    } catch {
      // Fallback still shows Copied if clipboard API is unavailable
    }
    setCopyMessage('Copied');
  };

  const confirmedItems = extractResult
    ? extractResult.items.filter((item) => item.status === 'confirmed')
    : null;
  const unclearItems = extractResult
    ? extractResult.items.filter((item) => item.status === 'unclear')
    : null;
  const missingItems = extractResult
    ? extractResult.items.filter((item) => item.status === 'missing')
    : null;
  const rejectedItems = extractResult ? extractResult.rejected : [];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(brief.briefText);
      showToast('Brief copied to clipboard');
    } catch {
      showToast('Brief copied');
    }
  };

  const handleApprove = async () => {
    if (isSaving) return;
    setIsSaving(true);
    setSaveError('');
    const { data, hasChanges, error } = await approveBrief();
    setIsSaving(false);
    if (error) {
      setSaveError(error.message || 'Could not save project. Please try again.');
      return;
    }
    navigate(hasChanges && data?.id ? `/changes/${data.id}` : '/projects');
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-display-lg-mobile md:text-headline-lg rich-ink">
            Review &amp; <span className="italic rich-accent-orange-text">Brief</span>
          </h1>
          <p className="font-body text-body-md rich-ink-muted mt-1">
            {brief.projectName} — Evidence-backed breakdown
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleCopy}
            className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rich-offset-navy px-5 py-2 font-label text-label-md hover:bg-[#EFE3CC] transition-colors cursor-pointer"
          >
            Copy
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={handleApprove}
            className="sketch-btn rich-btn-orange px-6 py-2 border-2 font-label text-label-md transition-transform duration-state-change ease-state-change hover:-translate-y-0.5 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:translate-y-0"
          >
            {isSaving ? 'Saving…' : 'Approve'}
          </button>
        </div>
      </div>

      {saveError && (
        <div
          role="alert"
          className="sketch-card bg-[#FFDAD6] border-2 border-[#08132B] rich-offset-navy p-4"
        >
          <p className="font-body text-body-sm text-[#93000A]">{saveError}</p>
        </div>
      )}

      <div className="w-full flex flex-col gap-gutter-lg">
        <section className="w-full sketch-card bg-[#FAF4E8] border-2 border-[#08132B] rich-offset-navy p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-[#08132B]/20 pb-2">
            <h2 className="font-headline text-title-lg rich-ink">Original Message</h2>
            <span className="font-mono text-mono-sm rich-accent-orange-text">Source</span>
          </div>

          {extractResult ? (
            <div className="font-body text-body-sm rich-ink leading-relaxed whitespace-pre-wrap break-words">
              {extractResult.original_message}
            </div>
          ) : (
            <div className="font-body text-body-sm rich-ink leading-relaxed space-y-3">
              <div className="pb-1">
                <SampleContentBadge />
              </div>
              <p>
                &ldquo;Hey team! Quick update on the bakery site — we definitely want{' '}
                <mark className="bg-[#D5E8EC] text-[#08132B] px-1 rounded-xs">
                  5 pages (Home, Menu, Catering, Story, Contact)
                </mark>{' '}
                and online catering inquiry forms.&rdquo;
              </p>
              <p>
                &ldquo;
                <mark className="bg-[#D5E8EC] text-[#08132B] px-1 rounded-xs">
                  Launch needs to happen before May 15
                </mark>{' '}
                so we catch graduation season. Also, can we use our new warm cream &amp; navy brand colors?&rdquo;
              </p>
              <p>
                &ldquo;
                <mark className="bg-[#F9D8C9] text-[#08132B] px-1 rounded-xs">
                  Not sure yet if we need online ordering or just a PDF menu
                </mark>
                , and I still need to ask our photographer for the new pastry photos.{' '}
                <mark className="bg-[#F9D8C9] text-[#08132B] px-1 rounded-xs">
                  Budget should be around what we discussed last Tuesday.
                </mark>
                &rdquo;
              </p>
            </div>
          )}
        </section>

        <div className="w-full flex flex-col gap-gutter-lg">
          <div ref={columnsRef} className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md overflow-visible">
            <StatusRoofCard
              title="Confirmed"
              items={brief.confirmed}
              structuredItems={confirmedItems}
              quote={brief.confirmedQuote}
              headerBgClass="bg-[#4ADE80]"
              shadowStyle={{ boxShadow: '4px 4px 0px #4ADE80' }}
              isOpen={activeColumn === 'confirmed'}
              onOpen={() => setActiveColumn('confirmed')}
              onClose={() => setActiveColumn((prev) => (prev === 'confirmed' ? null : prev))}
              onToggle={() => setActiveColumn((prev) => (prev === 'confirmed' ? null : 'confirmed'))}
            />
            <StatusRoofCard
              title="Unclear"
              items={brief.unclear}
              structuredItems={unclearItems}
              quote={brief.unclearQuote}
              headerBgClass="bg-[#FACC15]"
              shadowStyle={{ boxShadow: '4px 4px 0px #FACC15' }}
              isOpen={activeColumn === 'unclear'}
              onOpen={() => setActiveColumn('unclear')}
              onClose={() => setActiveColumn((prev) => (prev === 'unclear' ? null : prev))}
              onToggle={() => setActiveColumn((prev) => (prev === 'unclear' ? null : 'unclear'))}
            />
            <StatusRoofCard
              title="Missing"
              items={brief.missing}
              structuredItems={missingItems}
              quote={brief.missingQuote}
              headerBgClass="bg-[#FCA5A5]"
              shadowStyle={{ boxShadow: '4px 4px 0px #FCA5A5' }}
              isOpen={activeColumn === 'missing'}
              onOpen={() => setActiveColumn('missing')}
              onClose={() => setActiveColumn((prev) => (prev === 'missing' ? null : prev))}
              onToggle={() => setActiveColumn((prev) => (prev === 'missing' ? null : 'missing'))}
            />
          </div>

          {rejectedItems.length > 0 && (
            <section className="sketch-card bg-[#FFDAD6] border-2 border-[#08132B] rich-offset-navy p-5 flex flex-col gap-2">
              <h2 className="font-headline text-title-md text-[#93000A]">
                Rejected by Verification ({rejectedItems.length})
              </h2>
              <ul className="flex flex-col gap-2 font-body text-body-sm text-[#08132B]">
                {rejectedItems.map((item, idx) => (
                  <li key={idx} className="border-t border-[#08132B]/20 first:border-t-0 pt-2 first:pt-0">
                    <p className="font-bold">{item.text}</p>
                    {item.quote && (
                      <p className="font-mono text-[11px] text-[#5A1B00]">
                        Quote: &ldquo;{item.quote}&rdquo;
                      </p>
                    )}
                    <p className="text-[#93000A]">Reason: {item.reason}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Editable Project Brief */}
          <section className="sketch-card rich-card-teal rich-offset-navy border-2 p-6 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="font-headline text-title-lg text-white">Editable Project Brief</h2>
                {extractResult && <SampleContentBadge dark />}
              </div>
              <span className="font-mono text-mono-sm text-[#D5E8EC]">Click text to edit</span>
            </div>
            <textarea
              aria-label="Editable Project Brief"
              rows={4}
              value={brief.briefText}
              onChange={(e) => updateBriefText(e.target.value)}
              className="w-full bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rounded-xs p-4 font-body text-body-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-warm-orange resize-y"
            />
          </section>

          {/* Checklist & Client Questions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            <section className="sketch-card bg-[#FAF4E8] border-2 border-[#08132B] rich-offset-navy p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2 border-b border-[#08132B]/20 pb-2">
                <h2 className="font-headline text-title-lg rich-ink">Checklist</h2>
              </div>
              <ul className="flex flex-col gap-2.5">
                {brief.checklist.map((item) => (
                  <li key={item.id}>
                    <label className="flex items-start gap-2.5 cursor-pointer font-body text-body-sm rich-ink">
                      <input
                        type="checkbox"
                        checked={item.done}
                        onChange={() => toggleChecklistItem(item.id)}
                        className="mt-1 h-4 w-4 accent-[#B83B0A] cursor-pointer"
                      />
                      <span className={item.done ? 'line-through opacity-70' : ''}>
                        {item.text}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </section>

            <section className="sketch-card bg-[#FAF4E8] border-2 border-[#08132B] rich-offset-navy p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2 border-b border-[#08132B]/20 pb-2">
                <h2 className="font-headline text-title-lg rich-ink">Client Questions</h2>
                <button
                  type="button"
                  onClick={handleCopyQuestions}
                  className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] px-3 py-1 font-label text-label-sm hover:bg-[#EFE3CC] transition-colors cursor-pointer"
                >
                  Copy
                </button>
              </div>
              {copyMessage && (
                <p
                  role="status"
                  className={`font-body text-body-sm ${
                    copyMessage === 'Copied' ? 'text-[#15803D]' : 'text-[#93000A]'
                  }`}
                >
                  {copyMessage}
                </p>
              )}
              <ul className="flex flex-col gap-2.5 font-body text-body-sm rich-ink">
                {brief.questions.map((q, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={selectedQuestions.includes(idx)}
                      onChange={() => toggleQuestionSelection(idx)}
                      aria-label={`Select question ${idx + 1}`}
                      className="mt-1 h-4 w-4 accent-[#B83B0A] cursor-pointer"
                    />
                    {editingIndex === idx ? (
                      <input
                        type="text"
                        value={editingText}
                        autoFocus
                        onChange={(e) => setEditingText(e.target.value)}
                        onBlur={() => saveEditedQuestion(idx)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            saveEditedQuestion(idx);
                          } else if (e.key === 'Escape') {
                            setEditingIndex(null);
                            setEditingText('');
                          }
                        }}
                        className="flex-1 bg-white text-[#08132B] border-2 border-[#08132B] rounded-xs px-2 py-1 font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-warm-orange"
                      />
                    ) : (
                      <span
                        onClick={() => startEditingQuestion(idx, q)}
                        className="flex-1 cursor-text hover:underline"
                      >
                        {q}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
