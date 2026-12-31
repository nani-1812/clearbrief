import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

function StepRoofCard({
  stepNumber,
  title,
  description,
  icon,
  offsetClass = 'rich-offset-navy',
  isVisible = true,
  delayMs = 0,
}) {
  return (
    <div
      style={{ transitionDelay: `${delayMs}ms` }}
      className={`home-step-reveal ${isVisible ? 'is-visible' : ''} flex flex-col flex-1 min-w-0`}
    >
      <svg
        viewBox="0 0 320 56"
        className="w-full h-14 -mb-0.5 block"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M2 54 L160 4 L318 54 Z"
          fill="#154E5C"
          stroke="#08132B"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      </svg>

      <div className="relative -mt-9 mb-2 flex justify-center pointer-events-none">
        <span className="material-symbols-outlined text-[23px] text-[#FAF4E8] bg-[#08132B] px-2 py-1 rounded-xs border border-[#FAF4E8]/40 inline-flex items-center justify-center">
          {icon}
        </span>
      </div>

      <div
        className={`sketch-card-roof-body rich-card-teal ${offsetClass} border-2 p-gutter-lg pt-gutter-md flex-1 flex flex-col gap-gutter-sm`}
      >
        <div className="flex items-center gap-gutter-sm">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-xs bg-[#FAF4E8] text-[#08132B] font-mono text-mono-sm font-bold border border-[#08132B]">
            {stepNumber}
          </span>
          <h2 className="font-headline text-title-lg text-white">{title}</h2>
        </div>
        <p className="font-body text-body-sm rich-card-body">{description}</p>
      </div>
    </div>
  );
}

function StepConnector() {
  return (
    <div className="hidden md:flex items-center justify-center px-1 pt-12 shrink-0" aria-hidden="true">
      <svg width="34" height="16" viewBox="0 0 34 16" fill="none">
        <line
          x1="1"
          y1="8"
          x2="24"
          y2="8"
          stroke="#B83B0A"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray="1 5"
        />
        <path
          d="M21 3 L28 8 L21 13"
          stroke="#B83B0A"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export default function HomePage() {
  const stepsSectionRef = useRef(null);
  const heroVisualRef = useRef(null);
  const [stepsVisible, setStepsVisible] = useState(false);
  const [heroInView, setHeroInView] = useState(true);

  useEffect(() => {
    const el = heroVisualRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setHeroInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        setHeroInView(entries.some((entry) => entry.isIntersecting));
      },
      { threshold: 0.05 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const el = stepsSectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setStepsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setStepsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="flex flex-col gap-section w-full min-w-0">
      <section className="grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl">
        <div className="lg:col-span-6 flex flex-col items-start gap-gutter-lg min-w-0">
          <h1 className="home-hero-headline font-display text-display-lg-mobile md:text-display-lg rich-ink">
            Messy message?
            <br />
            We make it{' '}
            <span className="home-simple-underline italic rich-accent-orange-text">simple</span>.
          </h1>
          <p className="font-body text-body-lg md:text-[20px] md:leading-[30px] rich-ink-muted max-w-lg">
            Paste client emails, chats, or notes. Get a clear brief you can act on.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              to="/new-request"
              className="sketch-btn rich-btn-orange home-primary-btn inline-flex items-center justify-center px-8 py-3 border-2 font-label text-label-lg cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-orange"
            >
              Make my first brief
            </Link>
            {/* TODO: Replace #see-it-in-action with a dedicated example brief route if one is added later. */}
            <a
              href="#see-it-in-action"
              className="sketch-btn bg-transparent text-[#08132B] border-2 border-[#08132B] inline-flex items-center justify-center px-6 py-3 font-label text-label-lg hover:bg-[#08132B]/5 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-orange"
            >
              See an example brief
            </a>
          </div>
        </div>

        <div
          ref={heroVisualRef}
          className={`home-hero-illustration lg:col-span-6 flex justify-center w-full min-w-0 ${
            heroInView ? '' : 'hero-scene-paused'
          }`}
        >
          <span className="sr-only">
            Illustration showing a tangle of messy client notes straightened by a rust line and sorted into Confirmed green, Unclear yellow, and Missing red trays
          </span>
          <svg
            viewBox="0 0 420 260"
            className="hero-scene w-full max-w-md h-auto block"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            focusable="false"
          >
            <circle cx="94" cy="128" r="64" fill="#D5E8EC" fillOpacity="0.55" />

            <line
              x1="184"
              y1="224"
              x2="408"
              y2="224"
              stroke="#08132B"
              strokeOpacity="0.35"
              strokeWidth="1.5"
              strokeDasharray="5 5"
            />
            <line
              x1="22"
              y1="224"
              x2="168"
              y2="224"
              stroke="#08132B"
              strokeOpacity="0.22"
              strokeWidth="1.5"
              strokeDasharray="4 6"
            />

            <g className="hs-flat-card">
              <rect
                x="28"
                y="46"
                width="132"
                height="136"
                rx="8"
                fill="#FAF4E8"
                stroke="#08132B"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <path
                d="M142 46 L160 46 L160 64 Z"
                fill="#154E5C"
                stroke="#08132B"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            </g>

            <g className="hs-slip-1">
              <path
                d="M36 72 L64 66 L70 96 L40 100 Z"
                fill="#FAF4E8"
                stroke="#08132B"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path d="M46 78 L58 76 M47 86 L61 84" stroke="#08132B" strokeOpacity="0.45" strokeWidth="1.6" strokeLinecap="round" />
            </g>
            <g className="hs-slip-2">
              <path
                d="M114 128 L148 122 L152 154 L118 160 Z"
                fill="#FAF4E8"
                stroke="#08132B"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path d="M124 136 L140 133 M126 144 L142 141" stroke="#08132B" strokeOpacity="0.45" strokeWidth="1.6" strokeLinecap="round" />
            </g>

            <g className="hs-tangle-drift">
              <g className="hs-wavy hs-wavy-1">
                <path
                  d="M34 64 C50 52 62 76 78 62 C94 48 108 74 124 62 C132 56 138 62 144 62"
                  stroke="#08132B"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <circle cx="144" cy="62" r="2.6" fill="#08132B" />
              </g>
              <g className="hs-wavy hs-wavy-2">
                <path
                  d="M34 86 C48 98 66 72 82 88 C98 102 114 74 130 88 C136 92 140 84 144 84"
                  stroke="#08132B"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <circle cx="144" cy="84" r="2.6" fill="#08132B" />
              </g>
              <g className="hs-wavy hs-wavy-3">
                <path
                  d="M34 106 C54 92 68 118 86 104 C104 90 116 116 132 104 C138 100 141 106 144 106"
                  stroke="#08132B"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <circle cx="144" cy="106" r="2.6" fill="#08132B" />
              </g>
              <g className="hs-wavy hs-wavy-4">
                <path
                  d="M34 126 C52 138 66 114 84 128 C100 140 116 114 132 128 C138 132 141 128 144 128"
                  stroke="#08132B"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <circle cx="144" cy="128" r="2.6" fill="#08132B" />
              </g>
              <g className="hs-wavy hs-wavy-5">
                <path
                  d="M34 148 C48 134 66 160 84 146 C100 132 118 160 134 148 C139 144 142 150 144 150"
                  stroke="#08132B"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <circle cx="144" cy="150" r="2.6" fill="#08132B" />
              </g>
              <g className="hs-wavy hs-wavy-6">
                <path
                  d="M34 168 C52 180 68 156 86 170 C104 182 118 158 134 170 C139 172 142 170 144 170"
                  stroke="#08132B"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <circle cx="144" cy="170" r="2.6" fill="#08132B" />
              </g>
            </g>

            <g className="hs-straight-lines">
              <g className="hs-line hs-line-1">
                <line x1="40" y1="62" x2="144" y2="62" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />
                <circle cx="144" cy="62" r="2.6" fill="#08132B" />
              </g>
              <g className="hs-line hs-line-2">
                <line x1="40" y1="84" x2="144" y2="84" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />
                <circle cx="144" cy="84" r="2.6" fill="#08132B" />
              </g>
              <g className="hs-line hs-line-3">
                <line x1="40" y1="106" x2="144" y2="106" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />
                <circle cx="144" cy="106" r="2.6" fill="#08132B" />
              </g>
              <g className="hs-line hs-line-4">
                <line x1="40" y1="128" x2="144" y2="128" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />
                <circle cx="144" cy="128" r="2.6" fill="#08132B" />
              </g>
              <g className="hs-line hs-line-5">
                <line x1="40" y1="150" x2="144" y2="150" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />
                <circle cx="144" cy="150" r="2.6" fill="#08132B" />
              </g>
              <g className="hs-line hs-line-6">
                <line x1="40" y1="170" x2="144" y2="170" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />
                <circle cx="144" cy="170" r="2.6" fill="#08132B" />
              </g>
            </g>

            <g className="hs-clarity-line">
              <line
                x1="22"
                y1="56"
                x2="166"
                y2="56"
                stroke="#B83B0A"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle cx="22" cy="56" r="3" fill="#B83B0A" />
              <circle cx="166" cy="56" r="3" fill="#B83B0A" />
            </g>

            <g className="hs-trays">
              <g className="hs-tray">
                <path
                  d="M198 140 H254 V208 C254 215 248 220 241 220 H211 C204 220 198 215 198 208 Z"
                  fill="#FAF4E8"
                  stroke="#08132B"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                <rect
                  x="194"
                  y="132"
                  width="64"
                  height="14"
                  rx="6"
                  fill="#4ADE80"
                  stroke="#08132B"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
              </g>

              <g className="hs-tray">
                <path
                  d="M270 140 H326 V208 C326 215 320 220 313 220 H283 C276 220 270 215 270 208 Z"
                  fill="#FAF4E8"
                  stroke="#08132B"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                <rect
                  x="266"
                  y="132"
                  width="64"
                  height="14"
                  rx="6"
                  fill="#FACC15"
                  stroke="#08132B"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
              </g>

              <g className="hs-tray">
                <path
                  d="M342 140 H398 V208 C398 215 392 220 385 220 H355 C348 220 342 215 342 208 Z"
                  fill="#FAF4E8"
                  stroke="#08132B"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                <rect
                  x="338"
                  y="132"
                  width="64"
                  height="14"
                  rx="6"
                  fill="#FCA5A5"
                  stroke="#08132B"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
              </g>
            </g>

            <g className="hs-drop hs-drop-1">
              <line x1="208" y1="206" x2="244" y2="206" stroke="#154E5C" strokeWidth="3.2" strokeLinecap="round" />
            </g>
            <g className="hs-drop hs-drop-2">
              <line x1="208" y1="194" x2="244" y2="194" stroke="#154E5C" strokeWidth="3.2" strokeLinecap="round" />
            </g>
            <g className="hs-drop hs-drop-3">
              <line x1="280" y1="206" x2="316" y2="206" stroke="#08132B" strokeWidth="3.2" strokeLinecap="round" />
            </g>
            <g className="hs-drop hs-drop-4">
              <line x1="208" y1="182" x2="244" y2="182" stroke="#154E5C" strokeWidth="3.2" strokeLinecap="round" />
            </g>
            <g className="hs-drop hs-drop-5">
              <line x1="352" y1="206" x2="388" y2="206" stroke="#B83B0A" strokeWidth="3.2" strokeLinecap="round" />
            </g>
            <g className="hs-drop hs-drop-6">
              <line x1="280" y1="194" x2="316" y2="194" stroke="#08132B" strokeWidth="3.2" strokeLinecap="round" />
            </g>

            <path
              d="M217 161 L223.5 167.5 L235 155"
              pathLength="1"
              stroke="#08132B"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="hs-icon hs-icon-check"
            />
            <g className="hs-icon hs-icon-question">
              <path
                d="M292 158 C292 152.5 304 152.5 304 158.5 C304 162.5 298 163 298 168"
                pathLength="1"
                stroke="#08132B"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="298" cy="174" r="1.7" fill="#08132B" />
            </g>
            <g className="hs-icon hs-icon-cross">
              <path
                d="M362 156 L378 172"
                pathLength="1"
                stroke="#08132B"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <path
                d="M378 156 L362 172"
                pathLength="1"
                stroke="#08132B"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </g>
          </svg>
        </div>
      </section>

      <div className="flex flex-col gap-gutter-xl">
        <section
          ref={stepsSectionRef}
          aria-label="How ClearBrief works"
          className="flex flex-col md:flex-row items-stretch gap-gutter-md"
        >
          <StepRoofCard
            stepNumber="1"
            title="Paste"
            description="Paste emails, chats, or notes exactly as your client sent them."
            icon="assignment"
            offsetClass="rich-offset-navy"
            isVisible={stepsVisible}
            delayMs={0}
          />

          <StepConnector />

          <StepRoofCard
            stepNumber="2"
            title="Review"
            description="See what's clear, what's missing, and the client's exact words behind each point."
            icon="find_in_page"
            offsetClass="rich-offset-orange"
            isVisible={stepsVisible}
            delayMs={120}
          />

          <StepConnector />

          <StepRoofCard
            stepNumber="3"
            title="Keep"
            description="Keep your finished brief in My projects so nothing gets lost later."
            icon="check_box"
            offsetClass="rich-offset-navy"
            isVisible={stepsVisible}
            delayMs={240}
          />
        </section>

        <div className="flex justify-center">
          <Link
            to="/new-request"
            className="sketch-btn rich-btn-orange home-primary-btn inline-flex items-center justify-center px-8 py-3 border-2 font-label text-label-lg cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-orange"
          >
            Make my first brief
          </Link>
        </div>
      </div>

      <section id="see-it-in-action" className="flex flex-col gap-gutter-lg scroll-mt-8">
        <div className="text-center">
          <h2 className="font-display text-headline-md md:text-headline-lg rich-ink">
            See it in <span className="italic rich-accent-orange-text">action</span>
          </h2>
          <p className="font-body text-body-md rich-ink-muted mt-2">
            A quick look at how a messy email becomes a brief you can actually follow.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
          <div className="sketch-card bg-[#FAF4E8] border-2 border-[#08132B]/40 p-6 flex flex-col gap-3 min-w-0">
            <div className="flex items-center justify-between border-b border-[#08132B]/15 pb-2">
              <h3 className="font-headline text-title-md rich-ink">Messy client message</h3>
              <span className="font-mono text-[12px] rich-ink-muted">Before</span>
            </div>
            <p className="font-body text-body-sm rich-ink leading-relaxed">
              &ldquo;Hey! Quick update on the bakery site — we definitely want 5 pages (Home, Menu, Catering, Story, Contact) and a catering form. Launch needs to happen before May 15. Not sure yet if we want online ordering or just a PDF menu, and I still need to ask our photographer for the new pastry photos.&rdquo;
            </p>
          </div>

          <div className="sketch-card bg-white border-2 border-[#154E5C] rich-offset-navy p-6 flex flex-col gap-3 min-w-0">
            <div className="flex items-center justify-between border-b border-[#154E5C]/20 pb-2">
              <h3 className="font-headline text-title-md text-[#154E5C]">Clean brief</h3>
              <span className="font-mono text-[12px] text-[#154E5C] font-bold">After</span>
            </div>
            <ul className="flex flex-col gap-2.5 font-body text-body-sm rich-ink">
              <li className="flex flex-col gap-1">
                <span className="inline-flex w-fit items-center px-2 py-0.5 rounded-xs border border-[#08132B] bg-[#4ADE80] text-[#08132B] font-label text-[11px] font-bold">
                  Confirmed
                </span>
                <span>5 pages + catering form. Deadline: May 15.</span>
              </li>
              <li className="flex flex-col gap-1">
                <span className="inline-flex w-fit items-center px-2 py-0.5 rounded-xs border border-[#08132B] bg-[#FACC15] text-[#08132B] font-label text-[11px] font-bold">
                  Unclear
                </span>
                <span>Online ordering or PDF menu?</span>
              </li>
              <li className="flex flex-col gap-1">
                <span className="inline-flex w-fit items-center px-2 py-0.5 rounded-xs border border-[#08132B] bg-[#FCA5A5] text-[#08132B] font-label text-[11px] font-bold">
                  Missing
                </span>
                <span>New pastry photos from photographer.</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* TODO: Confirm Gemini API data-retention/training terms before replacing this notice with a model-training promise. */}
      <footer className="border-t border-[#08132B]/15 pt-6 text-center">
        <p className="font-body text-body-sm rich-ink-muted">
          ClearBrief helps you turn client messages into clear briefs. Please avoid pasting private info like passwords.
        </p>
      </footer>
    </div>
  );
}
