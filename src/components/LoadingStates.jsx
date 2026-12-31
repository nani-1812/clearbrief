import React, { useEffect, useRef, useState } from 'react';

const READING_STATUS_LINES = [
  'Reading the message',
  'Finding what is clear',
  'Checking the quotes',
  'Spotting what is missing',
];

const CHIP_SEQUENCE = [
  'confirmed',
  'confirmed',
  'unclear',
  'confirmed',
  'missing',
  'unclear',
];

const SLOT_COLORS = {
  confirmed: { label: 'Confirmed', bg: '#4ADE80' },
  unclear: { label: 'Unclear', bg: '#FACC15' },
  missing: { label: 'Missing', bg: '#FCA5A5' },
};

const PAPER_LINE_WIDTHS = ['82%', '94%', '74%', '88%', '68%', '90%', '62%'];

const COMPARE_PATTERN = [false, true, false, true, false, true];
const COMPARE_LINE_WIDTHS = ['86%', '72%', '94%', '66%', '80%', '58%'];

export function useDelayedLoading(isActive, delay = 300) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!isActive) {
      setVisible(false);
      return;
    }

    const timer = setTimeout(() => {
      setVisible(true);
    }, delay);

    return () => {
      clearTimeout(timer);
    };
  }, [isActive, delay]);

  return visible;
}

export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event) => {
      setReduced(event.matches);
    };
    if (typeof media.addEventListener === 'function') {
      media.addEventListener('change', handleChange);
      return () => media.removeEventListener('change', handleChange);
    }
    media.addListener(handleChange);
    return () => media.removeListener(handleChange);
  }, []);

  return reduced;
}

export function ReadingMessageLoader({ minHeight = 420 }) {
  const reducedMotion = usePrefersReducedMotion();
  const [statusIndex, setStatusIndex] = useState(0);
  const [activeLines, setActiveLines] = useState({});
  const [chips, setChips] = useState([]);
  const lineTimersRef = useRef([]);
  const chipTimersRef = useRef([]);
  const seqRef = useRef(0);
  const chipIdRef = useRef(0);

  useEffect(() => {
    const statusTimer = setInterval(() => {
      setStatusIndex((prev) => (prev + 1) % READING_STATUS_LINES.length);
    }, 1500);
    return () => clearInterval(statusTimer);
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      setActiveLines({});
      setChips([]);
      return;
    }

    const lineCount = PAPER_LINE_WIDTHS.length;
    const stepMs = Math.round(900 / lineCount);
    let step = 0;

    const tick = () => {
      const cyclePos = step % (lineCount * 2);
      const lineIdx = cyclePos < lineCount ? cyclePos : lineCount * 2 - 1 - cyclePos;
      step += 1;

      setActiveLines((prev) => ({ ...prev, [lineIdx]: true }));
      const lineTimer = setTimeout(() => {
        setActiveLines((prev) => {
          const next = { ...prev };
          delete next[lineIdx];
          return next;
        });
      }, 300);
      lineTimersRef.current.push(lineTimer);

      const slot = CHIP_SEQUENCE[seqRef.current % CHIP_SEQUENCE.length];
      seqRef.current += 1;
      const chipId = chipIdRef.current + 1;
      chipIdRef.current = chipId;

      setChips((prev) => [...prev.slice(-8), { id: chipId, slot }]);
      const chipTimer = setTimeout(() => {
        setChips((prev) => prev.filter((c) => c.id !== chipId));
      }, 520);
      chipTimersRef.current.push(chipTimer);
    };

    tick();
    const scanTimer = setInterval(tick, stepMs);

    return () => {
      clearInterval(scanTimer);
      lineTimersRef.current.forEach((id) => clearTimeout(id));
      chipTimersRef.current.forEach((id) => clearTimeout(id));
      lineTimersRef.current = [];
      chipTimersRef.current = [];
    };
  }, [reducedMotion]);

  return (
    <div
      role="status"
      aria-live="polite"
      style={{ minHeight: `${minHeight}px` }}
      className="relative sketch-card rich-card-teal rich-offset-navy border-2 p-7 flex flex-col items-center justify-center gap-6 overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="cb-loading-backdrop absolute inset-0 pointer-events-none"
      />

      <div className="relative z-10 w-full max-w-xs flex flex-col items-center">
        <div className="relative w-full bg-[#FAF4E8] border-2 border-[#08132B] rounded-xs px-5 py-6 overflow-hidden">
          {!reducedMotion && (
            <div
              aria-hidden="true"
              className="cb-scan-line pointer-events-none absolute left-2 right-2 top-4 h-[2px] bg-[#B83B0A] z-20"
            />
          )}

          <div className="relative z-10 flex flex-col gap-4">
            {PAPER_LINE_WIDTHS.map((width, idx) => (
              <div
                key={idx}
                style={{ width }}
                className="relative h-[3px] rounded-xs bg-[#08132B]"
              >
                <div
                  aria-hidden="true"
                  className="absolute inset-0 rounded-xs bg-[#B83B0A] transition-opacity duration-150"
                  style={{ opacity: activeLines[idx] ? 1 : 0 }}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="relative w-full h-9 mt-1" aria-hidden="true">
          <div className="grid grid-cols-3 gap-2.5 h-full">
            {['confirmed', 'unclear', 'missing'].map((slot) => (
              <div key={slot} className="relative flex justify-center">
                {chips
                  .filter((chip) => chip.slot === slot)
                  .map((chip) => (
                    <span
                      key={chip.id}
                      style={{ backgroundColor: SLOT_COLORS[slot].bg }}
                      className="cb-chip-drop absolute top-0 w-3.5 h-3.5 rounded-[2px] border border-[#08132B]"
                    />
                  ))}
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5 w-full" aria-hidden="true">
          {['confirmed', 'unclear', 'missing'].map((slot) => (
            <div
              key={slot}
              style={{ backgroundColor: SLOT_COLORS[slot].bg }}
              className="border-2 border-[#08132B] rounded-xs px-1.5 py-1.5 text-center font-label text-[11px] font-bold text-[#08132B] whitespace-nowrap"
            >
              {SLOT_COLORS[slot].label}
            </div>
          ))}
        </div>
      </div>

      <p className="relative z-10 font-body text-body-sm text-white text-center">
        {READING_STATUS_LINES[statusIndex]}
      </p>
    </div>
  );
}

export function ProjectsListLoader() {
  const reducedMotion = usePrefersReducedMotion();

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="relative flex flex-col gap-4"
    >
      <div className="relative rounded-xs overflow-hidden">
        <div
          aria-hidden="true"
          className="cb-loading-backdrop absolute inset-0 z-10 pointer-events-none"
        />
        <div className="relative z-20 grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              aria-hidden="true"
              className="sketch-card rich-card-teal rich-offset-navy border-2 p-6 min-h-[212px] flex flex-col justify-between gap-5"
            >
              <div className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="relative h-6 w-2/3 bg-[#FAF4E8]/25 border border-[#FAF4E8]/40 rounded-xs overflow-hidden flex items-center px-1.5">
                    <svg
                      viewBox="0 0 100 4"
                      preserveAspectRatio="none"
                      className="w-full h-[3px]"
                    >
                      <line
                        x1="0"
                        y1="2"
                        x2="100"
                        y2="2"
                        pathLength="1"
                        stroke="#FAF4E8"
                        strokeWidth="3"
                        strokeLinecap="round"
                        className={reducedMotion ? '' : 'cb-title-draw'}
                        style={reducedMotion ? undefined : { animationDelay: `${idx * 150}ms` }}
                      />
                    </svg>
                  </div>
                  <div className="h-5 w-16 bg-[#FAF4E8] border border-[#08132B] rounded-xs shrink-0" />
                </div>
                <div className="h-4 w-1/2 bg-[#FAF4E8]/35 rounded-xs" />
                <div className="h-4 w-4/5 bg-[#FAF4E8]/25 rounded-xs" />
              </div>
              <div className="flex items-center gap-3 pt-2">
                <div className="h-10 flex-1 bg-[#FAF4E8] border-2 border-[#08132B] rounded-xs" />
                <div className="h-10 flex-1 bg-[#FAF4E8] border-2 border-[#08132B] rounded-xs" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <p className="font-body text-body-sm rich-ink-muted text-center">
        Loading your projects…
      </p>
    </div>
  );
}

export function ReviewProjectLoader() {
  const reducedMotion = usePrefersReducedMotion();

  const columns = [
    { key: 'confirmed', color: '#4ADE80', headerDelay: 0 },
    { key: 'unclear', color: '#FACC15', headerDelay: 350 },
    { key: 'missing', color: '#FCA5A5', headerDelay: 700 },
  ];

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="relative flex flex-col gap-gutter-lg w-full min-w-0"
    >
      <div
        aria-hidden="true"
        className="cb-loading-backdrop absolute inset-0 z-10 pointer-events-none rounded-xs"
      />

      <div className="relative z-20 flex flex-col gap-gutter-lg w-full min-w-0">
        <p className="font-body text-body-sm rich-ink-muted">
          Opening your project…
        </p>

        <section
          aria-hidden="true"
          className="w-full sketch-card bg-[#FAF4E8] border-2 border-[#08132B] rich-offset-navy p-6 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between border-b border-[#08132B]/20 pb-2">
            <span className="font-headline text-title-lg rich-ink">What your client wrote</span>
            <span className="font-mono text-mono-sm rich-accent-orange-text">See where this came from</span>
          </div>
          <div className="flex flex-col gap-3">
            {['92%', '84%', '66%'].map((width, idx) => (
              <svg
                key={idx}
                viewBox="0 0 100 10"
                preserveAspectRatio="none"
                style={{ width }}
                className="h-3"
              >
                <rect
                  x="1"
                  y="1"
                  width="98"
                  height="8"
                  rx="2"
                  pathLength="1"
                  fill="rgba(8, 19, 43, 0.08)"
                  stroke="#08132B"
                  strokeWidth="1.8"
                  className={reducedMotion ? '' : 'cb-stroke-draw'}
                  style={reducedMotion ? undefined : { animationDelay: `${idx * 100}ms` }}
                />
              </svg>
            ))}
          </div>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md" aria-hidden="true">
          {columns.map((col) => (
            <div
              key={col.key}
              className="sketch-card rich-card-teal border-2 overflow-hidden flex flex-col min-w-0 min-h-[260px]"
              style={{ boxShadow: `4px 4px 0px ${col.color}` }}
            >
              <div
                style={{ backgroundColor: col.color }}
                className="border-b-2 border-[#08132B] px-4 py-2.5"
              >
                <svg viewBox="0 0 100 22" preserveAspectRatio="none" className="w-full h-5">
                  <rect
                    x="1"
                    y="1"
                    width="98"
                    height="20"
                    rx="3"
                    pathLength="1"
                    fill="none"
                    stroke="#08132B"
                    strokeWidth="2.2"
                    className={reducedMotion ? '' : 'cb-stroke-draw'}
                    style={reducedMotion ? undefined : { animationDelay: `${col.headerDelay}ms` }}
                  />
                </svg>
              </div>
              <div className="p-4 flex flex-col gap-3">
                {[0, 1, 2].map((blockIdx) => (
                  <svg
                    key={blockIdx}
                    viewBox="0 0 100 40"
                    preserveAspectRatio="none"
                    className="w-full h-11"
                  >
                    <rect
                      x="1"
                      y="1"
                      width="98"
                      height="38"
                      rx="3"
                      pathLength="1"
                      fill="rgba(250, 244, 232, 0.14)"
                      stroke="#08132B"
                      strokeWidth="2"
                      className={reducedMotion ? '' : 'cb-stroke-draw'}
                      style={
                        reducedMotion
                          ? undefined
                          : { animationDelay: `${col.headerDelay + 250 + blockIdx * 100}ms` }
                      }
                    />
                  </svg>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function CompareLoadingState({ minHeight = 300 }) {
  const reducedMotion = usePrefersReducedMotion();
  const [activeSide, setActiveSide] = useState(null);
  const [activeLine, setActiveLine] = useState(-1);
  const timersRef = useRef([]);

  useEffect(() => {
    if (reducedMotion) {
      setActiveSide(null);
      setActiveLine(-1);
      return;
    }

    const lineCount = COMPARE_LINE_WIDTHS.length;
    const totalSteps = lineCount * 2;
    let step = 0;

    const runStep = () => {
      const pos = step % totalSteps;
      const side = pos < lineCount ? 'left' : 'right';
      const lineIdx = pos % lineCount;
      step += 1;

      setActiveSide(side);
      setActiveLine(lineIdx);

      const clearTimer = setTimeout(() => {
        setActiveSide(null);
        setActiveLine(-1);
      }, 300);
      timersRef.current.push(clearTimer);
    };

    runStep();
    const interval = setInterval(runStep, 450);

    return () => {
      clearInterval(interval);
      timersRef.current.forEach((id) => clearTimeout(id));
      timersRef.current = [];
    };
  }, [reducedMotion]);

  const renderPanel = (side, title) => (
    <div
      style={{ minHeight: `${minHeight}px` }}
      className="sketch-card bg-[#FAF4E8] border-2 border-[#08132B] rich-offset-navy p-5 flex flex-col gap-4 min-w-0"
      aria-hidden="true"
    >
      <div className="border-b border-[#08132B]/20 pb-2">
        <span className="font-headline text-title-md rich-ink">{title}</span>
      </div>
      <div className="flex flex-col gap-3.5 pt-1">
        {COMPARE_LINE_WIDTHS.map((width, idx) => {
          const isChanged = COMPARE_PATTERN[idx];
          const isActive = activeSide === side && activeLine === idx;
          return (
            <div
              key={idx}
              style={{ width }}
              className="relative h-3 rounded-xs bg-[#08132B]/20 overflow-hidden"
            >
              <div
                className="cb-compare-highlight absolute inset-0 rounded-xs"
                style={{
                  backgroundColor: isChanged ? '#B83B0A' : '#154E5C',
                  opacity: isActive ? 1 : 0,
                }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="relative flex flex-col gap-4 w-full min-w-0"
    >
      <div
        aria-hidden="true"
        className="cb-loading-backdrop absolute inset-0 z-10 pointer-events-none rounded-xs"
      />
      <div className="relative z-20 grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
        {renderPanel('left', 'Previous brief')}
        {renderPanel('right', 'New client message')}
      </div>
      <p className="relative z-20 font-body text-body-sm rich-ink-muted text-center">
        Comparing your client&apos;s messages…
      </p>
    </div>
  );
}

export function SaveActionButton({
  label,
  title,
  variant = 'secondary',
  disabled = false,
  savePhase = 'idle',
  isTargetButton = false,
  showInk = false,
  onClick,
}) {
  const isPrimary = variant === 'primary';
  const isSaving = isTargetButton && savePhase === 'saving';
  const isSaved = isTargetButton && savePhase === 'saved';
  const isReversing = isTargetButton && savePhase === 'error';

  const inkStateClass = isSaving && showInk
    ? 'is-filling'
    : isSaved
      ? 'is-filled'
      : isReversing
        ? 'is-reversing'
        : '';

  const baseClass = isPrimary
    ? 'sketch-btn rich-btn-orange h-10 inline-flex items-center justify-center px-5 border-2 font-label text-label-md transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed disabled:hover:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]'
    : 'sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rich-offset-navy h-10 inline-flex items-center justify-center px-5 font-label text-label-md hover:bg-[#EFE3CC] transition-colors cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]';

  return (
    <button
      type="button"
      disabled={disabled || isSaving || isSaved}
      onClick={onClick}
      title={title}
      className={`relative overflow-hidden whitespace-nowrap ${baseClass}`}
    >
      <span
        role={isSaving || isSaved ? 'status' : undefined}
        aria-live={isSaving || isSaved ? 'polite' : undefined}
        className="relative z-10 inline-flex items-center gap-1.5"
      >
        {isSaved && (
          <span
            aria-hidden="true"
            className="w-4 h-4 inline-flex items-center justify-center rounded-[2px] border border-[#08132B] bg-[#FAF4E8] shrink-0"
          >
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
              <path
                d="M3 8.5L6.5 12L13 4.5"
                pathLength="1"
                stroke="#08132B"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="cb-tick-draw"
              />
            </svg>
          </span>
        )}
        {isSaved ? 'Saved' : isSaving ? 'Saving…' : label}
      </span>

      {(showInk || isSaved || isReversing) && isTargetButton && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute left-0 right-0 bottom-0 h-[3px] ${
            isPrimary ? 'bg-[#FAF4E8]' : 'bg-transparent'
          }`}
        >
          <span className={`cb-ink-line block w-full h-full bg-[#B83B0A] ${inkStateClass}`} />
        </span>
      )}
    </button>
  );
}
