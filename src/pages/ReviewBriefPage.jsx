import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { generateBrief } from '../api/briefApi';
import {
  ReviewProjectLoader,
  SaveActionButton,
  useDelayedLoading,
} from '../components/LoadingStates';
import {
  formatCategoryLabel,
  formatItemDisplayText,
  isAnsweredItem,
  isConfirmedFact,
  suggestAnswer,
} from '../lib/briefGenerator';
import { computeProjectStatus, getBadgeForStatus } from '../lib/projectService';

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function findQuoteRange(message, quote) {
  if (!message || !quote || !quote.trim()) return null;
  const trimmed = quote.trim();

  const exactIndex = message.indexOf(trimmed);
  if (exactIndex !== -1) {
    return { start: exactIndex, end: exactIndex + trimmed.length };
  }

  const lowerIndex = message.toLowerCase().indexOf(trimmed.toLowerCase());
  if (lowerIndex !== -1) {
    return { start: lowerIndex, end: lowerIndex + trimmed.length };
  }

  const words = trimmed.split(/\s+/).map((word) =>
    escapeRegExp(word).replace(/['\u2019]/g, "['\\u2019]")
  );
  const pattern = new RegExp(words.join('\\s+'), 'i');
  const match = pattern.exec(message);
  if (match) {
    return { start: match.index, end: match.index + match[0].length };
  }

  return null;
}

function renderHighlightedMessage(message, quote, highlightColor) {
  const range = highlightColor ? findQuoteRange(message, quote) : null;
  if (!range) return message;

  return (
    <>
      {message.slice(0, range.start)}
      <mark
        style={{ backgroundColor: highlightColor }}
        className="text-[#08132B] px-1 rounded-xs transition-colors duration-150"
      >
        {message.slice(range.start, range.end)}
      </mark>
      {message.slice(range.end)}
    </>
  );
}

function AutoResizeTextarea({ value, onChange, className, rows = 1, ...props }) {
  const ref = useRef(null);

  const resize = () => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  };

  useEffect(() => {
    resize();
  }, [value]);

  useEffect(() => {
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  return (
    <textarea
      ref={ref}
      rows={rows}
      value={value}
      onChange={onChange}
      className={`${className} overflow-hidden resize-none`}
      {...props}
    />
  );
}

function SampleContentBadge({ dark = false }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-xs border font-mono text-[11px] uppercase tracking-wide whitespace-nowrap ${dark
        ? 'bg-[#FAF4E8] text-[#08132B] border-[#08132B]'
        : 'bg-[#F9D8C9] text-[#5A1B00] border-[#08132B]'
        }`}
    >
      Example text
    </span>
  );
}

function EmptyColumnState({ title }) {
  const isUnclear = title === 'Unclear';
  const fill = isUnclear ? '#FACC15' : '#FCA5A5';
  const heading = isUnclear ? 'Nothing unclear.' : 'Nothing missing.';
  const support = isUnclear
    ? 'Every point is settled.'
    : 'The brief covers everything we checked.';

  return (
    <div className="flex-1 min-h-[190px] flex flex-col items-center justify-center text-center gap-3 py-6 px-3">
      <svg
        width="44"
        height="44"
        viewBox="0 0 44 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <circle
          cx="22"
          cy="22"
          r="17"
          fill={fill}
          stroke="#08132B"
          strokeWidth="2.4"
        />
        <path
          d="M14.5 22.5 L19.8 27.6 L30 16.5"
          stroke="#08132B"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <p className="font-body text-[20px] leading-snug font-bold text-white">
        {heading}
      </p>
      <p className="font-body text-body-sm text-[#D5E8EC] max-w-[240px]">
        {support}
      </p>
    </div>
  );
}

function StatusRoofCard({
  title,
  emptyText,
  items,
  sampleItems,
  structuredItems,
  answeredItems,
  headerBgClass,
  highlightColor,
  shadowColor,
  isActive,
  isShrunk,
  onOpen,
  onClose,
  onHoverItem,
  onResolveItem,
  onUndoItem,
  onUpdateAnswer,
  resolvedKeys,
}) {
  const hasStructured = Array.isArray(structuredItems);
  const answeredList = Array.isArray(answeredItems) ? answeredItems : [];
  const fallbackItems = Array.isArray(sampleItems)
    ? sampleItems
    : items.map((text, idx) => ({ text, quote: '', sampleKey: `${title}-${idx}` }));
  const count = hasStructured ? structuredItems.length : fallbackItems.length;
  const canResolveCard = title === 'Unclear' || title === 'Missing';
  const showAnsweredSection = title === 'Confirmed' && answeredList.length > 0;
  const [resolvingKey, setResolvingKey] = useState(null);
  const [resolvingDraft, setResolvingDraft] = useState('');
  const [resolvingError, setResolvingError] = useState('');
  const [editingAnswerKey, setEditingAnswerKey] = useState(null);
  const [editingAnswerDraft, setEditingAnswerDraft] = useState('');
  const [editingAnswerError, setEditingAnswerError] = useState('');

  const startResolving = (entryKey, item) => {
    setResolvingKey(entryKey);
    setResolvingDraft(suggestAnswer(item));
    setResolvingError('');
  };

  const cancelResolving = () => {
    setResolvingKey(null);
    setResolvingDraft('');
    setResolvingError('');
  };

  const saveResolving = (entryKey) => {
    const trimmed = resolvingDraft.trim();
    if (!trimmed) {
      setResolvingError('Please type an answer.');
      return;
    }
    setResolvingKey(null);
    setResolvingDraft('');
    setResolvingError('');
    if (onResolveItem) {
      onResolveItem(entryKey, trimmed);
    }
  };

  const startEditingAnswer = (entryKey, currentValue) => {
    setEditingAnswerKey(entryKey);
    setEditingAnswerDraft(currentValue);
    setEditingAnswerError('');
  };

  const saveEditingAnswer = (entryKey) => {
    const trimmed = editingAnswerDraft.trim();
    if (!trimmed) {
      setEditingAnswerError('Please type an answer.');
      return;
    }
    setEditingAnswerKey(null);
    setEditingAnswerDraft('');
    setEditingAnswerError('');
    if (onUpdateAnswer) {
      onUpdateAnswer(entryKey, trimmed);
    }
  };

  const cancelEditingAnswer = () => {
    setEditingAnswerKey(null);
    setEditingAnswerDraft('');
    setEditingAnswerError('');
  };

  return (
    <div
      onMouseEnter={onOpen}
      onMouseLeave={() => {
        onHoverItem(null, null);
        onClose();
      }}
      onFocus={onOpen}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          onHoverItem(null, null);
          onClose();
        }
      }}
      style={{
        boxShadow: `4px 4px 0px ${shadowColor}`,
        '--col-shadow-color': shadowColor,
      }}
      className={`review-column-card relative sketch-card rich-card-teal border-2 overflow-hidden flex flex-col min-w-0 min-h-[260px] print-avoid-break print:transform-none ${isActive ? 'is-active' : isShrunk ? 'is-shrunk' : ''
        }`}
    >
      <div className={`${headerBgClass} border-b-2 border-[#08132B] px-4 py-2.5`}>
        <h3 className="font-headline text-title-md text-[#08132B]">
          {title} ({count})
        </h3>
        {showAnsweredSection && (
          <p className="font-body text-[12px] font-bold text-[#08132B] mt-0.5">
            + {answeredList.length} answered by you
          </p>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="flex-1 flex flex-col gap-2">
          {hasStructured ? (
            structuredItems.length === 0 && !showAnsweredSection ? (
              canResolveCard ? (
                <EmptyColumnState title={title} />
              ) : (
                <p className="font-body text-body-sm text-[#D5E8EC]">
                  {emptyText}
                </p>
              )
            ) : (
              <ol className="flex flex-col gap-2.5 font-body text-body-sm rich-card-body">
                {structuredItems.map((entry, idx) => {
                  const item = entry.item;
                  const originalIndex = entry.index;
                  const isUndoable = Boolean(resolvedKeys && resolvedKeys[originalIndex]);
                  const hasQuote = Boolean(item.quote && item.quote.trim());
                  const itemId = `${title.toLowerCase()}-${originalIndex}`;
                  const descId = hasQuote ? `quote-desc-${itemId}` : undefined;
                  return (
                    <li
                      key={`${item.category}-${originalIndex}`}
                      tabIndex={0}
                      aria-describedby={descId}
                      onMouseEnter={() => onHoverItem(item.quote || null, highlightColor)}
                      onMouseLeave={() => onHoverItem(null, null)}
                      onFocus={() => onHoverItem(item.quote || null, highlightColor)}
                      onBlur={() => onHoverItem(null, null)}
                      className="border-t border-white/20 first:border-t-0 pt-2 first:pt-0 flex flex-col gap-1 rounded-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
                    >
                      {hasQuote && (
                        <span id={descId} className="sr-only">
                          From the original message: {item.quote}
                        </span>
                      )}
                      {item.status === 'missing' ? (
                        <>
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-white font-bold leading-snug break-words min-w-0">
                              {idx + 1}. {formatCategoryLabel(item.category)}
                            </p>
                            {canResolveCard && onResolveItem && resolvingKey !== originalIndex && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  startResolving(originalIndex, item);
                                }}
                                className="print:hidden shrink-0 bg-[#FAF4E8] text-[#08132B] border border-[#08132B] rounded-xs px-2 py-0.5 font-label text-[11px] hover:bg-[#EFE3CC] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
                              >
                                Mark resolved
                              </button>
                            )}
                          </div>
                          {canResolveCard && resolvingKey === originalIndex && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="print:hidden mt-1.5 flex flex-col gap-2"
                            >
                              <p className="font-body text-[12px] text-[#D5E8EC]">
                                Suggested answer. Edit it or replace it.
                              </p>
                              <AutoResizeTextarea
                                rows={1}
                                autoFocus
                                value={resolvingDraft}
                                aria-label={`Type your answer for ${formatCategoryLabel(item.category)}`}
                                placeholder="Type your answer"
                                onChange={(e) => {
                                  setResolvingDraft(e.target.value);
                                  if (resolvingError) setResolvingError('');
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    saveResolving(originalIndex);
                                  } else if (e.key === 'Escape') {
                                    e.preventDefault();
                                    cancelResolving();
                                  }
                                }}
                                className="w-full bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rounded-xs px-2.5 py-1.5 font-body text-body-sm leading-snug focus:outline-none focus:ring-2 focus:ring-[#B83B0A]"
                              />
                              {resolvingError && (
                                <p role="alert" className="font-body text-[12px] text-[#FFDAD6]">
                                  {resolvingError}
                                </p>
                              )}
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => saveResolving(originalIndex)}
                                  className="sketch-btn rich-btn-orange border-2 px-3 py-1 font-label text-[11px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
                                >
                                  Save answer
                                </button>
                                <button
                                  type="button"
                                  onClick={cancelResolving}
                                  className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] px-3 py-1 font-label text-[11px] hover:bg-[#EFE3CC] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          )}
                          {hasQuote && (
                            <p className="hidden print:block font-mono text-[11px] leading-snug text-[#D5E8EC] break-words">
                              Client wrote: &ldquo;{item.quote}&rdquo;
                            </p>
                          )}
                        </>
                      ) : (
                        <>
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-mono text-[11px] font-bold text-white">
                                {idx + 1}.
                              </span>
                              <span className="font-mono text-[11px] text-[#D5E8EC]">
                                {formatCategoryLabel(item.category)}
                              </span>
                              {!isConfirmedFact(item) && (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded-xs border border-[#08132B] bg-[#FAF4E8] font-mono text-[10px] font-bold text-[#08132B]">
                                  Not decided yet
                                </span>
                              )}
                            </div>
                            {canResolveCard && onResolveItem && resolvingKey !== originalIndex && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  startResolving(originalIndex, item);
                                }}
                                className="print:hidden shrink-0 bg-[#FAF4E8] text-[#08132B] border border-[#08132B] rounded-xs px-2 py-0.5 font-label text-[11px] hover:bg-[#EFE3CC] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
                              >
                                Mark resolved
                              </button>
                            )}
                            {!canResolveCard && isUndoable && onUndoItem && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUndoItem(originalIndex);
                                }}
                                className="print:hidden shrink-0 bg-[#FAF4E8] text-[#08132B] border border-[#08132B] rounded-xs px-2 py-0.5 font-label text-[11px] hover:bg-[#EFE3CC] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
                              >
                                Undo
                              </button>
                            )}
                          </div>
                          <p className="text-white leading-snug break-words">
                            {formatItemDisplayText(item)}
                          </p>
                          {canResolveCard && resolvingKey === originalIndex && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="print:hidden mt-1.5 flex flex-col gap-2"
                            >
                              <p className="font-body text-[12px] text-[#D5E8EC]">
                                Suggested answer. Edit it or replace it.
                              </p>
                              <AutoResizeTextarea
                                rows={1}
                                autoFocus
                                value={resolvingDraft}
                                aria-label={`Type your answer for ${formatItemDisplayText(item)}`}
                                placeholder="Type your answer"
                                onChange={(e) => {
                                  setResolvingDraft(e.target.value);
                                  if (resolvingError) setResolvingError('');
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    saveResolving(originalIndex);
                                  } else if (e.key === 'Escape') {
                                    e.preventDefault();
                                    cancelResolving();
                                  }
                                }}
                                className="w-full bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rounded-xs px-2.5 py-1.5 font-body text-body-sm leading-snug focus:outline-none focus:ring-2 focus:ring-[#B83B0A]"
                              />
                              {resolvingError && (
                                <p role="alert" className="font-body text-[12px] text-[#FFDAD6]">
                                  {resolvingError}
                                </p>
                              )}
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => saveResolving(originalIndex)}
                                  className="sketch-btn rich-btn-orange border-2 px-3 py-1 font-label text-[11px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
                                >
                                  Save answer
                                </button>
                                <button
                                  type="button"
                                  onClick={cancelResolving}
                                  className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] px-3 py-1 font-label text-[11px] hover:bg-[#EFE3CC] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          )}
                          {hasQuote && (
                            <p className="hidden print:block font-mono text-[11px] leading-snug text-[#D5E8EC] break-words">
                              Client wrote: &ldquo;{item.quote}&rdquo;
                            </p>
                          )}
                        </>
                      )}
                      {item.warning && item.warning.trim() && (
                        <p className="bg-[#FFDAD6] text-[#93000A] border border-[#08132B] rounded-xs px-2 py-1 text-[11px] leading-snug break-words">
                          Heads up: {item.warning}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ol>
            )
          ) : fallbackItems.length === 0 ? (
            canResolveCard ? (
              <EmptyColumnState title={title} />
            ) : (
              <p className="font-body text-body-sm text-[#D5E8EC]">
                {emptyText}
              </p>
            )
          ) : (
            <ol className="flex flex-col gap-2.5 font-body text-body-sm rich-card-body">
              {fallbackItems.map((item, idx) => {
                const itemKey = item.sampleKey || `${title}-${idx}`;
                const isUndoable = Boolean(resolvedKeys && resolvedKeys[itemKey]);
                const hasQuote = Boolean(item.quote && item.quote.trim());
                const descId = hasQuote ? `quote-desc-${itemKey}` : undefined;
                return (
                  <li
                    key={itemKey}
                    tabIndex={0}
                    aria-describedby={descId}
                    onMouseEnter={() => onHoverItem(item.quote || null, highlightColor)}
                    onMouseLeave={() => onHoverItem(null, null)}
                    onFocus={() => onHoverItem(item.quote || null, highlightColor)}
                    onBlur={() => onHoverItem(null, null)}
                    className="border-t border-white/20 first:border-t-0 pt-2 first:pt-0 flex flex-col gap-1 rounded-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
                  >
                    {hasQuote && (
                      <span id={descId} className="sr-only">
                        From the original message: {item.quote}
                      </span>
                    )}
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-white leading-snug break-words min-w-0">
                        {idx + 1}. {item.text}
                      </p>
                      {canResolveCard && onResolveItem && resolvingKey !== itemKey && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            startResolving(itemKey, item);
                          }}
                          className="print:hidden shrink-0 bg-[#FAF4E8] text-[#08132B] border border-[#08132B] rounded-xs px-2 py-0.5 font-label text-[11px] hover:bg-[#EFE3CC] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
                        >
                          Mark resolved
                        </button>
                      )}
                      {!canResolveCard && isUndoable && onUndoItem && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onUndoItem(itemKey);
                          }}
                          className="print:hidden shrink-0 bg-[#FAF4E8] text-[#08132B] border border-[#08132B] rounded-xs px-2 py-0.5 font-label text-[11px] hover:bg-[#EFE3CC] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
                        >
                          Undo
                        </button>
                      )}
                    </div>
                    {canResolveCard && resolvingKey === itemKey && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="print:hidden mt-1.5 flex flex-col gap-2"
                      >
                        <p className="font-body text-[12px] text-[#D5E8EC]">
                          Suggested answer. Edit it or replace it.
                        </p>
                        <AutoResizeTextarea
                          rows={1}
                          autoFocus
                          value={resolvingDraft}
                          aria-label={`Type your answer for ${item.text}`}
                          placeholder="Type your answer"
                          onChange={(e) => {
                            setResolvingDraft(e.target.value);
                            if (resolvingError) setResolvingError('');
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              saveResolving(itemKey);
                            } else if (e.key === 'Escape') {
                              e.preventDefault();
                              cancelResolving();
                            }
                          }}
                          className="w-full bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rounded-xs px-2.5 py-1.5 font-body text-body-sm leading-snug focus:outline-none focus:ring-2 focus:ring-[#B83B0A]"
                        />
                        {resolvingError && (
                          <p role="alert" className="font-body text-[12px] text-[#FFDAD6]">
                            {resolvingError}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => saveResolving(itemKey)}
                            className="sketch-btn rich-btn-orange border-2 px-3 py-1 font-label text-[11px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
                          >
                            Save answer
                          </button>
                          <button
                            type="button"
                            onClick={cancelResolving}
                            className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] px-3 py-1 font-label text-[11px] hover:bg-[#EFE3CC] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                    {hasQuote && (
                      <p className="hidden print:block font-mono text-[11px] leading-snug text-[#D5E8EC] break-words">
                        Client wrote: &ldquo;{item.quote}&rdquo;
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
          {showAnsweredSection && (
            <ol
              start={count + 1}
              className={`flex flex-col gap-2.5 font-body text-body-sm rich-card-body ${
                count > 0 ? 'mt-2.5 pt-2 border-t border-white/20' : ''
              }`}
            >
              {answeredList.map((entry, idx) => {
                const item = entry.item ?? entry;
                const entryKey = entry.index ?? entry.sampleKey ?? `ans-${idx}`;
                const answerValue = item.answer ?? item.text ?? '';
                const backup = resolvedKeys && resolvedKeys[entryKey];
                const questionTitle =
                  item.originalTitle ||
                  backup?.originalTitle ||
                  (typeof item.question === 'string' && item.question.trim() ? item.question.trim() : '') ||
                  (item.category ? formatCategoryLabel(item.category) : 'Resolved item');
                const isEditingAnswer = editingAnswerKey === entryKey;
                return (
                  <li
                    key={`answered-${entryKey}`}
                    className="border-t border-white/20 first:border-t-0 pt-2 first:pt-0 flex flex-col gap-1"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 flex-1 min-w-0">
                        <span className="font-body text-body-sm text-white leading-snug break-words">
                          {count + idx + 1}. {questionTitle}
                        </span>
                        <span className="inline-flex items-center bg-[#B83B0A] text-[#FAF4E8] font-body text-[11px] font-medium leading-none px-1.5 py-0.5 rounded-xs whitespace-nowrap shrink-0">
                          Answered by you
                        </span>
                      </div>
                      {onUndoItem && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isEditingAnswer) cancelEditingAnswer();
                            onUndoItem(entryKey);
                          }}
                          className="print:hidden shrink-0 bg-[#FAF4E8] text-[#08132B] border border-[#08132B] rounded-xs px-2 py-0.5 font-label text-[11px] hover:bg-[#EFE3CC] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
                        >
                          Undo
                        </button>
                      )}
                    </div>

                    {isEditingAnswer ? (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="print:hidden flex flex-col gap-2"
                      >
                        <AutoResizeTextarea
                          rows={1}
                          autoFocus
                          value={editingAnswerDraft}
                          aria-label={`Edit your answer for ${questionTitle}`}
                          placeholder="Type your answer"
                          onChange={(e) => {
                            setEditingAnswerDraft(e.target.value);
                            if (editingAnswerError) setEditingAnswerError('');
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              saveEditingAnswer(entryKey);
                            } else if (e.key === 'Escape') {
                              e.preventDefault();
                              cancelEditingAnswer();
                            }
                          }}
                          className="w-full bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rounded-xs px-2.5 py-1.5 font-body text-body-sm leading-snug focus:outline-none focus:ring-2 focus:ring-[#B83B0A]"
                        />
                        {editingAnswerError && (
                          <p role="alert" className="font-body text-[12px] text-[#FFDAD6]">
                            {editingAnswerError}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => saveEditingAnswer(entryKey)}
                            className="sketch-btn rich-btn-orange border-2 px-3 py-1 font-label text-[11px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
                          >
                            Save answer
                          </button>
                          <button
                            type="button"
                            onClick={cancelEditingAnswer}
                            className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] px-3 py-1 font-label text-[11px] hover:bg-[#EFE3CC] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          startEditingAnswer(entryKey, answerValue);
                        }}
                        title="Click to edit your answer"
                        className="w-full text-left font-body text-body-sm text-white leading-snug break-words cursor-text hover:underline rounded-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A] print:hidden"
                      >
                        {answerValue}
                      </button>
                    )}

                    <p className="hidden print:block font-body text-body-sm text-white leading-snug break-words">
                      {answerValue}
                    </p>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}

function ReadinessCard({ confirmedCount, answeredCount = 0, unclearCount, missingCount }) {
  const stillOpenCount = unclearCount + missingCount;
  const resolvedCount = confirmedCount + answeredCount;
  const totalCount = resolvedCount + stillOpenCount;
  const percent = totalCount > 0 ? Math.round((resolvedCount / totalCount) * 100) : 0;

  let statusText = 'No items yet.';
  if (totalCount > 0) {
    statusText =
      stillOpenCount === 0
        ? 'All clear and ready to start!'
        : `Ready to start: ${resolvedCount}/${totalCount} items clear`;
  }

  let barColor = '#FCA5A5';
  if (totalCount > 0 && stillOpenCount === 0) {
    barColor = '#4ADE80';
  } else if (percent >= 50) {
    barColor = '#FACC15';
  }

  return (
    <section
      aria-label="Readiness score"
      className="w-full sketch-card bg-[#FAF4E8] border-2 border-[#08132B] rich-offset-navy px-5 py-4 flex flex-col gap-2.5 print-avoid-break"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-headline text-title-md rich-ink">{statusText}</p>
        <span
          style={{ backgroundColor: barColor }}
          className="inline-flex items-center px-2.5 py-0.5 rounded-xs border-2 border-[#08132B] font-mono text-[12px] font-bold text-[#08132B]"
        >
          {percent}%
        </span>
      </div>
      <div
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Project readiness"
        className="w-full h-3.5 bg-white border-2 border-[#08132B] rounded-xs overflow-hidden"
      >
        <div
          style={{ width: `${percent}%`, backgroundColor: barColor }}
          className="h-full transition-all duration-300 ease-out"
        />
      </div>
      <p className="font-mono text-[12px] rich-ink-muted">
        {confirmedCount} from client · {answeredCount} answered by you · {stillOpenCount} still open
      </p>
    </section>
  );
}

function ActionButtons({
  isBriefLoading,
  savePhase,
  savingIntent,
  showSaveInk,
  isCopiedBrief,
  unresolvedCount,
  onCopyBrief,
  onPrintBrief,
  onSaveDraft,
  onApprove,
}) {
  const remainingLabel =
    unresolvedCount === 1
      ? '1 item left to resolve.'
      : `${unresolvedCount} items left to resolve.`;
  const isSaveBusy = savePhase === 'saving' || savePhase === 'saved';

  return (
    <div className="flex flex-wrap items-center gap-3 print:hidden">
      <button
        type="button"
        disabled={isBriefLoading}
        onClick={onCopyBrief}
        title="Copy your brief to paste anywhere"
        className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rich-offset-navy h-10 inline-flex items-center justify-center px-4 font-label text-label-md hover:bg-[#EFE3CC] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
      >
        {isCopiedBrief ? 'Copied!' : 'Copy text'}
      </button>
      <button
        type="button"
        disabled={isBriefLoading}
        onClick={onPrintBrief}
        title="Print this brief or save it as a PDF"
        className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rich-offset-navy h-10 inline-flex items-center justify-center px-4 font-label text-label-md hover:bg-[#EFE3CC] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
      >
        Print / PDF
      </button>
      <SaveActionButton
        label="Save as draft"
        title="Save your progress and finish later"
        variant="secondary"
        disabled={isSaveBusy || isBriefLoading}
        savePhase={savePhase}
        isTargetButton={savingIntent === 'draft'}
        showInk={showSaveInk}
        onClick={onSaveDraft}
      />
      <SaveActionButton
        label="Looks good, save it"
        title={
          unresolvedCount > 0
            ? 'Resolve all Unclear and Missing items before saving as final'
            : 'Save this brief to My projects'
        }
        variant="primary"
        disabled={isSaveBusy || isBriefLoading || unresolvedCount > 0}
        savePhase={savePhase}
        isTargetButton={savingIntent === 'save'}
        showInk={showSaveInk}
        onClick={onApprove}
      />
      {!isBriefLoading && unresolvedCount > 0 && (
        <span className="font-body text-body-sm font-bold rich-accent-orange-text whitespace-nowrap">
          {remainingLabel}
        </span>
      )}
    </div>
  );
}

export default function ReviewBriefPage() {
  const {
    user,
    brief,
    extractResult,
    hasGeneratedBrief,
    hasUnreviewedUpdate,
    openProject,
    updateExtractItems,
    applyGeneratedBrief,
    updateBriefText,
    toggleChecklistItem,
    updateChecklistItemText,
    addChecklistItem,
    deleteChecklistItem,
    updateQuestion,
    addQuestion,
    deleteQuestion,
    saveQuestions,
    approveBrief,
    saveDraftBrief,
    showToast,
  } = useApp();
  const location = useLocation();
  const openProjectId = location.state?.openProjectId || null;
  const openProjectTitle = location.state?.openProjectTitle || '';
  const [isProjectLoading, setIsProjectLoading] = useState(Boolean(openProjectId && user?.id));
  const [projectLoadError, setProjectLoadError] = useState('');
  const [isBriefLoading, setIsBriefLoading] = useState(false);
  const [briefError, setBriefError] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [savePhase, setSavePhase] = useState('idle');
  const [savingIntent, setSavingIntent] = useState('save');
  const [saveError, setSaveError] = useState('');
  const [selectedQuestions, setSelectedQuestions] = useState([]);
  const [editingIndex, setEditingIndex] = useState(null);
  const [editingText, setEditingText] = useState('');
  const [newChecklistText, setNewChecklistText] = useState('');
  const [newQuestionText, setNewQuestionText] = useState('');
  const [copyMessage, setCopyMessage] = useState('');
  const [copyIsError, setCopyIsError] = useState(false);
  const [copiedTarget, setCopiedTarget] = useState(null);
  const [resolvedBackups, setResolvedBackups] = useState({});
  const [sampleResolvedMap, setSampleResolvedMap] = useState({});
  const [activeColumn, setActiveColumn] = useState(null);
  const [hoveredQuote, setHoveredQuote] = useState(null);
  const [hoveredColor, setHoveredColor] = useState(null);
  const columnsRef = useRef(null);
  const copyTimerRef = useRef(null);
  const saveTimersRef = useRef([]);
  const saveInkShownRef = useRef(false);
  const navigate = useNavigate();

  const showProjectLoader = useDelayedLoading(isProjectLoading, 300);
  const showSaveInk = useDelayedLoading(savePhase === 'saving', 300);

  useEffect(() => {
    if (showSaveInk) {
      saveInkShownRef.current = true;
    }
  }, [showSaveInk]);

  useEffect(() => {
    return () => {
      saveTimersRef.current.forEach((id) => clearTimeout(id));
      saveTimersRef.current = [];
    };
  }, []);

  useEffect(() => {
    if (!openProjectId || !user?.id) {
      setIsProjectLoading(false);
      return;
    }

    let cancelled = false;
    setIsProjectLoading(true);
    setProjectLoadError('');

    openProject(openProjectId).then(({ error }) => {
      if (cancelled) return;
      if (error) {
        setProjectLoadError(error.message || "We couldn't open that project. Try again.");
      }
      setIsProjectLoading(false);
      navigate('/review-brief', { replace: true, state: null });
    });

    return () => {
      cancelled = true;
    };
  }, [openProjectId, user?.id]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (columnsRef.current && !columnsRef.current.contains(event.target)) {
        setActiveColumn(null);
        setHoveredQuote(null);
        setHoveredColor(null);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setHoveredQuote(null);
        setHoveredColor(null);
      }
    };
    document.addEventListener('click', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('click', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setSelectedQuestions([]);
    setEditingIndex(null);
    setEditingText('');
    setNewChecklistText('');
    setNewQuestionText('');
    setCopyMessage('');
    setCopyIsError(false);
    setResolvedBackups({});
    setSampleResolvedMap({});
  }, [extractResult?.original_message]);

  useEffect(() => {
    if (!extractResult) {
      setIsBriefLoading(false);
      setBriefError('');
      return;
    }

    if (hasGeneratedBrief && retryCount === 0) {
      setIsBriefLoading(false);
      setBriefError('');
      return;
    }

    let cancelled = false;
    setIsBriefLoading(true);
    setBriefError('');

    generateBrief(brief.projectName, extractResult.items)
      .then((generated) => {
        if (!cancelled) {
          applyGeneratedBrief(generated);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setBriefError(
            err instanceof Error
              ? err.message
              : "We couldn't build your brief right now. Try again."
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsBriefLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [extractResult, hasGeneratedBrief, retryCount]);

  const markCopied = (target) => {
    setCopiedTarget(target);
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = setTimeout(() => {
      setCopiedTarget(null);
    }, 2000);
  };

  const toggleQuestionSelection = (idx) => {
    setSelectedQuestions((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx]
    );
    if (copyMessage) {
      setCopyMessage('');
      setCopyIsError(false);
    }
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

  const handleAddChecklistItem = (e) => {
    e.preventDefault();
    const clean = newChecklistText.trim();
    if (!clean) return;
    addChecklistItem(clean);
    setNewChecklistText('');
  };

  const handleAddQuestion = async (e) => {
    e.preventDefault();
    const clean = newQuestionText.trim();
    if (!clean) return;
    const nextQuestions = addQuestion(clean);
    setNewQuestionText('');
    if (nextQuestions) {
      await saveQuestions(nextQuestions);
    }
  };

  const handleDeleteQuestion = async (indexToDelete) => {
    setSelectedQuestions((prev) =>
      prev
        .filter((idx) => idx !== indexToDelete)
        .map((idx) => (idx > indexToDelete ? idx - 1 : idx))
    );
    if (editingIndex === indexToDelete) {
      setEditingIndex(null);
      setEditingText('');
    } else if (editingIndex !== null && editingIndex > indexToDelete) {
      setEditingIndex((prev) => prev - 1);
    }
    const nextQuestions = deleteQuestion(indexToDelete);
    await saveQuestions(nextQuestions);
  };

  const handleCopyQuestions = async () => {
    const orderedSelected = selectedQuestions
      .filter((idx) => idx >= 0 && idx < brief.questions.length)
      .sort((a, b) => a - b);

    if (orderedSelected.length === 0) {
      setCopyMessage('Tick at least one question first.');
      setCopyIsError(true);
      return;
    }

    const formatted = orderedSelected
      .map((idx, position) => {
        const text =
          editingIndex === idx ? editingText.trim() || brief.questions[idx] : brief.questions[idx];
        return `${position + 1}. ${text}`;
      })
      .join('\n');

    if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
      setCopyMessage("We couldn't copy automatically. Select the text and copy it yourself.");
      setCopyIsError(true);
      showToast("We couldn't copy automatically. Copy it yourself instead.");
      return;
    }

    try {
      await navigator.clipboard.writeText(formatted);
      setCopyMessage('Copied! Paste it anywhere.');
      setCopyIsError(false);
      markCopied('questions');
      showToast('Copied! Paste it anywhere.');
    } catch {
      setCopyMessage("We couldn't copy automatically. Select the text and copy it yourself.");
      setCopyIsError(true);
      showToast("We couldn't copy automatically. Copy it yourself instead.");
    }
  };

  const handleCopyClientMessage = async () => {
    if (brief.questions.length === 0) {
      setCopyMessage('No questions left to send.');
      setCopyIsError(true);
      return;
    }

    const validSelected = selectedQuestions
      .filter((idx) => idx >= 0 && idx < brief.questions.length)
      .sort((a, b) => a - b);

    const indicesToCopy =
      validSelected.length > 0 ? validSelected : brief.questions.map((_, idx) => idx);

    const numbered = indicesToCopy
      .map((idx, position) => {
        const text =
          editingIndex === idx ? editingText.trim() || brief.questions[idx] : brief.questions[idx];
        return `${position + 1}. ${text}`;
      })
      .join('\n');

    const cleanProjectName = (brief.projectName || '').trim();
    const intro = cleanProjectName
      ? `Hi! Thanks for the details on ${cleanProjectName}. Just a few quick questions before we start:`
      : 'Hi! Thanks for the details. Just a few quick questions before we start:';
    const messageText = `${intro}\n\n${numbered}\n\nThanks!`;

    if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
      setCopyMessage("We couldn't copy automatically. Select the text and copy it yourself.");
      setCopyIsError(true);
      showToast("We couldn't copy automatically. Copy it yourself instead.");
      return;
    }

    try {
      await navigator.clipboard.writeText(messageText);
      setCopyMessage('Ready to paste in email or WhatsApp!');
      setCopyIsError(false);
      markCopied('message');
      showToast('Ready to paste in email or WhatsApp!');
    } catch {
      setCopyMessage("We couldn't copy automatically. Select the text and copy it yourself.");
      setCopyIsError(true);
      showToast("We couldn't copy automatically. Copy it yourself instead.");
    }
  };

  const handlePrintBrief = () => {
    setActiveColumn(null);
    setHoveredQuote(null);
    setHoveredColor(null);
    window.print();
  };

  const handleCopyBrief = async () => {
    if (!brief.briefText || !brief.briefText.trim()) {
      showToast('Nothing to copy yet.');
      return;
    }
    if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
      showToast("We couldn't copy automatically. Copy it yourself instead.");
      return;
    }
    try {
      await navigator.clipboard.writeText(brief.briefText);
      markCopied('brief');
      showToast('Copied! Paste it anywhere.');
    } catch {
      showToast("We couldn't copy automatically. Copy it yourself instead.");
    }
  };

  const indexedItems = extractResult
    ? extractResult.items.map((item, index) => ({ item, index }))
    : null;

  const confirmedItems = indexedItems
    ? indexedItems.filter(({ item }) => isConfirmedFact(item))
    : null;
  const answeredItems = indexedItems
    ? indexedItems.filter(({ item }) => isAnsweredItem(item))
    : null;
  const unclearItems = indexedItems
    ? indexedItems.filter(
      ({ item }) => !isConfirmedFact(item) && !isAnsweredItem(item) && item.status !== 'missing'
    )
    : null;
  const missingItems = indexedItems
    ? indexedItems.filter(({ item }) => item.status === 'missing')
    : null;
  const rejectedItems = extractResult ? extractResult.rejected : [];

  const baseSampleConfirmed = (brief.confirmedItems || brief.confirmed.map((text) => ({ text, quote: '' }))).map(
    (item, idx) => ({ ...item, sampleKey: `Confirmed-${idx}` })
  );
  const baseSampleUnclear = (brief.unclearItems || brief.unclear.map((text) => ({ text, quote: '' }))).map(
    (item, idx) => ({ ...item, sampleKey: `Unclear-${idx}` })
  );
  const baseSampleMissing = (brief.missingItems || brief.missing.map((text) => ({ text, quote: '' }))).map(
    (item, idx) => ({ ...item, sampleKey: `Missing-${idx}` })
  );

  const sampleConfirmedList = [...baseSampleConfirmed];
  const sampleAnsweredList = [...baseSampleUnclear, ...baseSampleMissing]
    .filter((item) => typeof sampleResolvedMap[item.sampleKey] === 'string' && sampleResolvedMap[item.sampleKey].trim())
    .map((item) => ({
      ...item,
      status: 'answered',
      originalTitle: item.text,
      answer: sampleResolvedMap[item.sampleKey].trim(),
      quote: '',
    }));
  const sampleUnclearList = baseSampleUnclear.filter((item) => !sampleResolvedMap[item.sampleKey]);
  const sampleMissingList = baseSampleMissing.filter((item) => !sampleResolvedMap[item.sampleKey]);

  const doneChecklistCount = brief.checklist.filter((item) => item.done).length;
  const totalChecklistCount = brief.checklist.length;

  const readyConfirmedCount = extractResult ? confirmedItems.length : sampleConfirmedList.length;
  const readyAnsweredCount = extractResult ? answeredItems.length : sampleAnsweredList.length;
  const readyUnclearCount = extractResult ? unclearItems.length : sampleUnclearList.length;
  const readyMissingCount = extractResult ? missingItems.length : sampleMissingList.length;
  const unresolvedCount = readyUnclearCount + readyMissingCount;

  const liveStatus = computeProjectStatus({
    hasExtraction: Boolean(extractResult),
    unresolvedCount,
    hasUnreviewedUpdate,
    intent: unresolvedCount === 0 ? 'save' : 'draft',
  });
  const liveBadge = getBadgeForStatus(liveStatus);

  const handleResolveItem = (keyOrIndex, answerText) => {
    const trimmed = String(answerText || '').trim();
    if (!trimmed) return;

    if (extractResult) {
      const target = extractResult.items[keyOrIndex];
      if (!target) return;
      const originalTitle =
        target.status === 'missing'
          ? formatCategoryLabel(target.category)
          : formatItemDisplayText(target);
      setResolvedBackups((prev) => ({
        ...prev,
        [keyOrIndex]: {
          status: target.status,
          text: target.text,
          answer: target.answer ?? null,
          warning: target.warning ?? null,
          question: target.question ?? null,
          originalTitle,
        },
      }));
      const nextItems = extractResult.items.map((item, idx) =>
        idx === keyOrIndex
          ? {
              ...item,
              status: 'answered',
              answer: trimmed,
              text: trimmed,
              quote: '',
              warning: null,
              question: originalTitle,
            }
          : item
      );
      updateExtractItems(nextItems);
      return;
    }

    setSampleResolvedMap((prev) => ({ ...prev, [keyOrIndex]: trimmed }));
  };

  const handleUpdateAnswer = (keyOrIndex, nextValue) => {
    const trimmed = String(nextValue || '').trim();
    if (!trimmed) return;

    if (extractResult) {
      const nextItems = extractResult.items.map((item, idx) =>
        idx === keyOrIndex
          ? {
              ...item,
              status: 'answered',
              answer: trimmed,
              text: trimmed,
              quote: '',
              warning: null,
            }
          : item
      );
      updateExtractItems(nextItems);
      return;
    }

    setSampleResolvedMap((prev) => ({ ...prev, [keyOrIndex]: trimmed }));
  };

  const handleUndoItem = (keyOrIndex) => {
    if (extractResult) {
      const backup = resolvedBackups[keyOrIndex];
      const nextItems = extractResult.items.map((item, idx) => {
        if (idx !== keyOrIndex) return item;
        if (backup) {
          return {
            ...item,
            status: backup.status,
            text: backup.text,
            answer: backup.answer ?? null,
            warning: backup.warning,
            question: backup.question ?? null,
          };
        }
        if (item.status === 'answered') {
          return {
            ...item,
            status: 'missing',
            text: 'To be confirmed',
            answer: null,
            quote: '',
            warning: null,
          };
        }
        return item;
      });
      updateExtractItems(nextItems);
      setResolvedBackups((prev) => {
        const next = { ...prev };
        delete next[keyOrIndex];
        return next;
      });
      return;
    }

    setSampleResolvedMap((prev) => {
      const next = { ...prev };
      delete next[keyOrIndex];
      return next;
    });
  };

  const finishSaveError = (message) => {
    setSaveError(message);
    if (saveInkShownRef.current) {
      setSavePhase('error');
      const timer = setTimeout(() => {
        saveInkShownRef.current = false;
        setSavePhase('idle');
      }, 250);
      saveTimersRef.current.push(timer);
      return;
    }
    setSavePhase('idle');
  };

  const finishSaveSuccess = (targetPath) => {
    saveInkShownRef.current = false;
    setSavePhase('saved');
    const timer = setTimeout(() => {
      setSavePhase('idle');
      navigate(targetPath);
    }, 800);
    saveTimersRef.current.push(timer);
  };

  const handleSaveDraft = async () => {
    if (savePhase === 'saving' || savePhase === 'saved' || isBriefLoading) return;
    saveInkShownRef.current = false;
    setSavingIntent('draft');
    setSavePhase('saving');
    setSaveError('');
    const { error } = await saveDraftBrief({ unresolvedCount });
    if (error) {
      finishSaveError(error.message || "We couldn't save your draft. Try again.");
      return;
    }
    finishSaveSuccess('/projects');
  };

  const handleApprove = async () => {
    if (savePhase === 'saving' || savePhase === 'saved' || isBriefLoading || unresolvedCount > 0) return;
    saveInkShownRef.current = false;
    setSavingIntent('save');
    setSavePhase('saving');
    setSaveError('');
    const { data, hasChanges, error } = await approveBrief({ intent: 'save', unresolvedCount });
    if (error) {
      finishSaveError(error.message || "We couldn't save your project. Try again.");
      return;
    }
    finishSaveSuccess(hasChanges && data?.id ? `/changes/${data.id}` : '/projects');
  };

  const handleHoverItem = (quote, color) => {
    setHoveredQuote(quote || null);
    setHoveredColor(quote ? color : null);
  };

  if (isProjectLoading) {
    return (
      <div className="flex flex-col gap-8 w-full min-w-0">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-display text-display-lg-mobile md:text-headline-lg rich-ink">
              Check your <span className="italic rich-accent-orange-text">brief</span>
            </h1>
            <p className="font-body text-body-md rich-ink-muted mt-1 break-words">
              Project: {openProjectTitle || brief.projectName}
            </p>
          </div>
        </div>
        {showProjectLoader ? (
          <ReviewProjectLoader />
        ) : (
          <div className="min-h-[420px]" aria-hidden="true" />
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8 w-full min-w-0">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-display-lg-mobile md:text-headline-lg rich-ink">
              Check your <span className="italic rich-accent-orange-text">brief</span>
            </h1>
            <span
              className={`inline-flex items-center gap-1 border border-[#08132B] px-2.5 py-0.5 rounded-xs font-label text-label-sm whitespace-nowrap ${liveStatus === 'changes'
                ? 'bg-[#B83B0A] text-white'
                : 'bg-[#FAF4E8] text-[#08132B]'
                }`}
            >
              {liveBadge.badgeLabel}
            </span>
          </div>
          <p className="font-body text-body-md rich-ink-muted mt-1 break-words">
            Project: {brief.projectName}
          </p>
        </div>

        <ActionButtons
          isBriefLoading={isBriefLoading}
          savePhase={savePhase}
          savingIntent={savingIntent}
          showSaveInk={showSaveInk}
          isCopiedBrief={copiedTarget === 'brief'}
          unresolvedCount={unresolvedCount}
          onCopyBrief={handleCopyBrief}
          onPrintBrief={handlePrintBrief}
          onSaveDraft={handleSaveDraft}
          onApprove={handleApprove}
        />
      </div>

      {projectLoadError && (
        <div
          role="alert"
          className="sketch-card bg-[#FFDAD6] border-2 border-[#08132B] rich-offset-navy p-4 flex flex-wrap items-center justify-between gap-3 print:hidden"
        >
          <p className="font-body text-body-sm text-[#93000A] break-words">{projectLoadError}</p>
          <button
            type="button"
            onClick={() => navigate('/projects')}
            className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] px-4 py-1.5 font-label text-label-sm hover:bg-[#EFE3CC] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
          >
            Back to My projects
          </button>
        </div>
      )}

      <ReadinessCard
        confirmedCount={readyConfirmedCount}
        answeredCount={readyAnsweredCount}
        unclearCount={readyUnclearCount}
        missingCount={readyMissingCount}
      />

      {saveError && (
        <div
          role="alert"
          className="sketch-card bg-[#FFDAD6] border-2 border-[#08132B] rich-offset-navy p-4 print:hidden"
        >
          <p className="font-body text-body-sm text-[#93000A] break-words">{saveError}</p>
        </div>
      )}

      <div className="w-full flex flex-col gap-gutter-lg min-w-0">
        <section className="w-full sketch-card bg-[#FAF4E8] border-2 border-[#08132B] rich-offset-navy p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-[#08132B]/20 pb-2">
            <h2 className="font-headline text-title-lg rich-ink">What your client wrote</h2>
            <span className="font-mono text-mono-sm rich-accent-orange-text">See where this came from</span>
          </div>

          {extractResult ? (
            <div className="font-body text-body-sm rich-ink leading-relaxed whitespace-pre-wrap break-words">
              {renderHighlightedMessage(extractResult.original_message, hoveredQuote, hoveredColor)}
            </div>
          ) : (
            <div className="font-body text-body-sm rich-ink leading-relaxed space-y-3">
              <div className="pb-1">
                <SampleContentBadge />
              </div>
              <p className="whitespace-pre-wrap break-words">
                {renderHighlightedMessage(brief.rawMessage, hoveredQuote, hoveredColor)}
              </p>
            </div>
          )}
        </section>

        <div className="w-full flex flex-col gap-gutter-lg min-w-0">
          <div ref={columnsRef} className="review-columns-row overflow-visible">
            <StatusRoofCard
              title="Confirmed"
              emptyText="No confirmed items."
              items={brief.confirmed}
              sampleItems={sampleConfirmedList}
              structuredItems={confirmedItems}
              answeredItems={extractResult ? answeredItems : sampleAnsweredList}
              headerBgClass="bg-[#4ADE80]"
              highlightColor="#4ADE80"
              shadowColor="#4ADE80"
              isActive={activeColumn === 'confirmed'}
              isShrunk={Boolean(activeColumn && activeColumn !== 'confirmed')}
              onOpen={() => setActiveColumn('confirmed')}
              onClose={() => setActiveColumn((prev) => (prev === 'confirmed' ? null : prev))}
              onHoverItem={handleHoverItem}
              onUndoItem={handleUndoItem}
              onUpdateAnswer={handleUpdateAnswer}
              resolvedKeys={extractResult ? resolvedBackups : sampleResolvedMap}
            />
            <StatusRoofCard
              title="Unclear"
              emptyText="No unclear items."
              items={brief.unclear}
              sampleItems={sampleUnclearList}
              structuredItems={unclearItems}
              headerBgClass="bg-[#FACC15]"
              highlightColor="#FACC15"
              shadowColor="#FACC15"
              isActive={activeColumn === 'unclear'}
              isShrunk={Boolean(activeColumn && activeColumn !== 'unclear')}
              onOpen={() => setActiveColumn('unclear')}
              onClose={() => setActiveColumn((prev) => (prev === 'unclear' ? null : prev))}
              onHoverItem={handleHoverItem}
              onResolveItem={handleResolveItem}
            />
            <StatusRoofCard
              title="Missing"
              emptyText="No missing items."
              items={brief.missing}
              sampleItems={sampleMissingList}
              structuredItems={missingItems}
              headerBgClass="bg-[#FCA5A5]"
              highlightColor="#FCA5A5"
              shadowColor="#FCA5A5"
              isActive={activeColumn === 'missing'}
              isShrunk={Boolean(activeColumn && activeColumn !== 'missing')}
              onOpen={() => setActiveColumn('missing')}
              onClose={() => setActiveColumn((prev) => (prev === 'missing' ? null : prev))}
              onHoverItem={handleHoverItem}
              onResolveItem={handleResolveItem}
            />
          </div>

          {rejectedItems.length > 0 && (
            <section className="sketch-card bg-[#FFDAD6] border-2 border-[#08132B] rich-offset-navy p-5 flex flex-col gap-2">
              <h2 className="font-headline text-title-md text-[#93000A]">
                Skipped (not in client message) ({rejectedItems.length})
              </h2>
              <ul className="flex flex-col gap-2 font-body text-body-sm text-[#08132B]">
                {rejectedItems.map((item, idx) => (
                  <li key={idx} className="border-t border-[#08132B]/20 first:border-t-0 pt-2 first:pt-0">
                    <p className="font-bold break-words">{item.text}</p>
                    {item.quote && (
                      <p className="font-mono text-[11px] text-[#5A1B00] break-words">
                        Quote: &ldquo;{item.quote}&rdquo;
                      </p>
                    )}
                    <p className="text-[#93000A] break-words">Why: {item.reason}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {briefError && (
            <section
              role="alert"
              className="sketch-card bg-[#FFDAD6] border-2 border-[#08132B] rich-offset-navy p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden"
            >
              <p className="font-body text-body-sm text-[#93000A] break-words">{briefError}</p>
              <button
                type="button"
                onClick={() => setRetryCount((count) => count + 1)}
                className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] px-4 py-1.5 font-label text-label-sm hover:bg-[#EFE3CC] transition-colors cursor-pointer whitespace-nowrap"
              >
                Try again
              </button>
            </section>
          )}

          <section className="sketch-card rich-card-teal rich-offset-navy border-2 p-6 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="font-headline text-title-lg text-white">Your brief (tap to edit)</h2>
                {!extractResult && <SampleContentBadge dark />}
              </div>
              <span className="font-mono text-mono-sm text-[#D5E8EC] print:hidden">
                {isBriefLoading ? 'Writing your brief...' : 'Tap any text to change it'}
              </span>
            </div>
            {isBriefLoading ? (
              <p className="bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rounded-xs p-4 font-body text-body-sm">
                Writing your brief... this takes a second.
              </p>
            ) : (
              <>
                <AutoResizeTextarea
                  aria-label="Your brief (tap to edit)"
                  rows={4}
                  value={brief.briefText}
                  onChange={(e) => updateBriefText(e.target.value)}
                  placeholder={briefError ? 'Tap Try again above to write your brief.' : 'Write your brief here...'}
                  className="w-full bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rounded-xs p-4 font-body text-body-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-warm-orange print:hidden"
                />
                <div className="hidden print:block w-full bg-white text-[#08132B] border border-[#08132B] rounded-xs p-4 font-body text-body-sm leading-relaxed whitespace-pre-wrap break-words">
                  {brief.briefText || 'No brief text yet.'}
                </div>
              </>
            )}
          </section>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            <section className="sketch-card bg-[#FAF4E8] border-2 border-[#08132B] rich-offset-navy p-5 flex flex-col gap-3 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#08132B]/20 pb-2">
                <div className="flex items-center gap-2">
                  <h2 className="font-headline text-title-lg rich-ink">To do</h2>
                  {!extractResult && <SampleContentBadge />}
                </div>
                {!isBriefLoading && totalChecklistCount > 0 && (
                  <span className="font-mono text-[12px] rich-ink-muted whitespace-nowrap">
                    {doneChecklistCount} of {totalChecklistCount} done
                  </span>
                )}
              </div>
              {isBriefLoading ? (
                <p className="font-body text-body-sm rich-ink-muted">
                  Making your to-do list...
                </p>
              ) : brief.checklist.length === 0 ? (
                <p className="font-body text-body-sm rich-ink-muted">
                  Nothing on your list yet.
                </p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {brief.checklist.map((item) => (
                    <li key={item.id} className="flex items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={item.done}
                        onChange={() => toggleChecklistItem(item.id)}
                        aria-label={`Mark done: ${item.text}`}
                        className="mt-2 h-4 w-4 accent-[#B83B0A] cursor-pointer shrink-0"
                      />
                      <AutoResizeTextarea
                        rows={1}
                        value={item.text}
                        onChange={(e) => updateChecklistItemText(item.id, e.target.value)}
                        aria-label={`Edit to-do item ${item.id}`}
                        placeholder="Write a to-do step..."
                        className={`w-full bg-white text-[#08132B] border border-[#08132B] rounded-xs px-2.5 py-1.5 font-body text-body-sm leading-snug focus:outline-none focus:ring-2 focus:ring-warm-orange print:hidden ${item.done ? 'line-through opacity-70' : ''
                          }`}
                      />
                      <span
                        className={`hidden print:block w-full font-body text-body-sm leading-snug text-[#08132B] pt-1 ${item.done ? 'line-through opacity-70' : ''
                          }`}
                      >
                        {item.text}
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteChecklistItem(item.id)}
                        aria-label={`Remove to-do item: ${item.text}`}
                        title="Remove this item"
                        className="mt-1.5 text-[12px] font-label text-[#93000A] hover:underline px-1.5 py-0.5 cursor-pointer shrink-0 print:hidden"
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {!isBriefLoading && (
                <form
                  onSubmit={handleAddChecklistItem}
                  className="flex items-center gap-2 pt-2 border-t border-[#08132B]/15 print:hidden"
                >
                  <input
                    type="text"
                    value={newChecklistText}
                    onChange={(e) => setNewChecklistText(e.target.value)}
                    aria-label="Add a to-do item"
                    placeholder="Add a to-do item..."
                    className="flex-1 min-w-0 bg-white text-[#08132B] border border-[#08132B] rounded-xs px-2.5 py-1.5 font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-warm-orange"
                  />
                  <button
                    type="submit"
                    disabled={!newChecklistText.trim()}
                    className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] px-3 py-1.5 font-label text-label-sm hover:bg-[#EFE3CC] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    + Add
                  </button>
                </form>
              )}
            </section>

            <section className="sketch-card bg-[#FAF4E8] border-2 border-[#08132B] rich-offset-navy p-5 flex flex-col gap-3 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#08132B]/20 pb-2">
                <div className="flex items-center gap-2">
                  <h2 className="font-headline text-title-lg rich-ink">Questions to ask your client</h2>
                  {!extractResult && <SampleContentBadge />}
                </div>
                <div className="flex flex-wrap items-center gap-2 print:hidden">
                  <button
                    type="button"
                    disabled={isBriefLoading || brief.questions.length === 0}
                    onClick={handleCopyClientMessage}
                    title="Copy a ready-to-send email or WhatsApp message (uses ticked questions, or all if none are ticked)"
                    className="sketch-btn rich-btn-orange border-2 px-3 py-1 font-label text-label-sm transition-transform duration-state-change ease-state-change hover:-translate-y-0.5 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                  >
                    {copiedTarget === 'message' ? 'Copied!' : 'Copy message'}
                  </button>
                  <button
                    type="button"
                    disabled={isBriefLoading}
                    onClick={handleCopyQuestions}
                    title="Copy the questions you ticked"
                    className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] px-3 py-1 font-label text-label-sm hover:bg-[#EFE3CC] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {copiedTarget === 'questions' ? 'Copied!' : 'Copy questions'}
                  </button>
                </div>
              </div>
              {copyMessage && (
                <p
                  role="status"
                  className={`font-body text-body-sm print:hidden ${copyIsError ? 'text-[#93000A]' : 'text-[#15803D]'
                    }`}
                >
                  {copyMessage}
                </p>
              )}
              {isBriefLoading ? (
                <p className="font-body text-body-sm rich-ink-muted">
                  Writing your questions...
                </p>
              ) : brief.questions.length === 0 ? (
                <p className="font-body text-body-sm rich-ink-muted">
                  No questions left! Everything looks clear.
                </p>
              ) : (
                <ul className="flex flex-col gap-2.5 font-body text-body-sm rich-ink">
                  {brief.questions.map((q, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={selectedQuestions.includes(idx)}
                        onChange={() => toggleQuestionSelection(idx)}
                        aria-label={`Select question ${idx + 1}`}
                        className="mt-1 h-4 w-4 accent-[#B83B0A] cursor-pointer shrink-0 print:hidden"
                      />
                      <span className="font-mono text-[12px] font-bold pt-0.5 w-5 shrink-0">
                        {idx + 1}.
                      </span>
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
                          className="flex-1 min-w-0 bg-white text-[#08132B] border-2 border-[#08132B] rounded-xs px-2 py-1 font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-warm-orange"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => startEditingQuestion(idx, q)}
                          className="flex-1 min-w-0 text-left break-words cursor-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A] rounded-xs"
                        >
                          {q}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteQuestion(idx)}
                        aria-label={`Remove question ${idx + 1}`}
                        title="Remove this question"
                        className="text-[12px] font-label text-[#93000A] hover:underline px-1.5 py-0.5 cursor-pointer shrink-0 print:hidden"
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {!isBriefLoading && (
                <form
                  onSubmit={handleAddQuestion}
                  className="flex items-center gap-2 pt-2 border-t border-[#08132B]/15 print:hidden"
                >
                  <input
                    type="text"
                    value={newQuestionText}
                    onChange={(e) => setNewQuestionText(e.target.value)}
                    aria-label="Add a question for your client"
                    placeholder="Add a question..."
                    className="flex-1 min-w-0 bg-white text-[#08132B] border border-[#08132B] rounded-xs px-2.5 py-1.5 font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-warm-orange"
                  />
                  <button
                    type="submit"
                    disabled={!newQuestionText.trim()}
                    className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] px-3 py-1.5 font-label text-label-sm hover:bg-[#EFE3CC] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    + Add
                  </button>
                </form>
              )}
            </section>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2 print:hidden">
            <ActionButtons
              isBriefLoading={isBriefLoading}
              savePhase={savePhase}
              savingIntent={savingIntent}
              showSaveInk={showSaveInk}
              isCopiedBrief={copiedTarget === 'brief'}
              unresolvedCount={unresolvedCount}
              onCopyBrief={handleCopyBrief}
              onPrintBrief={handlePrintBrief}
              onSaveDraft={handleSaveDraft}
              onApprove={handleApprove}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
