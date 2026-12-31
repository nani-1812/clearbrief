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
  const [stepsVisible, setStepsVisible] = useState(false);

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

        <div className="home-hero-illustration lg:col-span-6 flex justify-center">
          <svg
            viewBox="0 0 420 260"
            className="w-full max-w-md h-auto"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-label="Illustration of two characters exchanging a messy note that becomes a clear checklist"
          >
            <line x1="20" y1="230" x2="400" y2="230" stroke="#08132B" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="5 5" />

            <circle cx="95" cy="145" r="46" fill="#D5E8EC" fillOpacity="0.7" />
            <text x="54" y="84" fill="#B83B0A" fontFamily="Libre Baskerville, serif" fontSize="22" fontStyle="italic">?</text>
            <circle cx="95" cy="100" r="22" fill="#FAF4E8" stroke="#08132B" strokeWidth="2.2" />
            <circle cx="87" cy="99" r="5" stroke="#08132B" strokeWidth="1.8" />
            <circle cx="103" cy="99" r="5" stroke="#08132B" strokeWidth="1.8" />
            <line x1="92" y1="99" x2="98" y2="99" stroke="#08132B" strokeWidth="1.8" />
            <circle cx="87" cy="99" r="1.3" fill="#08132B" />
            <circle cx="103" cy="99" r="1.3" fill="#08132B" />
            <path d="M89 111 Q95 107 101 111" stroke="#08132B" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M72 132 C72 124 118 124 118 132 L122 182 C110 186 80 186 68 182 Z" fill="#154E5C" stroke="#08132B" strokeWidth="2.2" />
            <line x1="84" y1="184" x2="82" y2="226" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="106" y1="184" x2="108" y2="226" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M74 226 H86 M104 226 H116" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M118 145 Q148 146 168 134" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />

            <path d="M150 62 Q210 42 268 68" stroke="#B83B0A" strokeWidth="2" strokeDasharray="5 4" strokeLinecap="round" />
            <path d="M262 62 L270 69 L260 72" stroke="#B83B0A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

            <path d="M168 92 L244 88 L248 186 L166 190 Z" fill="#FAF4E8" stroke="#08132B" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M230 89 L244 88 L245 102 Z" fill="#154E5C" stroke="#08132B" strokeWidth="1.5" />
            <path d="M180 112 Q196 106 208 112 T232 110" stroke="#08132B" strokeOpacity="0.6" strokeWidth="2" strokeLinecap="round" />
            <path d="M208 122 V136 M203 131 L208 137 L213 131" stroke="#B83B0A" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M177 148 L181 152 L187 144" stroke="#B83B0A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="194" y1="149" x2="234" y2="148" stroke="#08132B" strokeWidth="2" strokeLinecap="round" />
            <path d="M177 163 L181 167 L187 159" stroke="#B83B0A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="194" y1="164" x2="230" y2="163" stroke="#08132B" strokeWidth="2" strokeLinecap="round" />
            <path d="M177 178 L181 182 L187 174" stroke="#B83B0A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="194" y1="179" x2="224" y2="178" stroke="#08132B" strokeWidth="2" strokeLinecap="round" />

            <circle cx="322" cy="145" r="46" fill="#F9D8C9" fillOpacity="0.7" />
            <path d="M356 66 L360 76 L370 80 L360 84 L356 94 L352 84 L342 80 L352 76 Z" fill="#154E5C" stroke="#08132B" strokeWidth="1.4" />
            <circle cx="322" cy="98" r="22" fill="#FAF4E8" stroke="#08132B" strokeWidth="2.2" />
            <path d="M302 91 C304 75 340 75 342 91" fill="#08132B" />
            <circle cx="314" cy="98" r="2" fill="#08132B" />
            <circle cx="330" cy="98" r="2" fill="#08132B" />
            <path d="M314 108 Q322 115 330 108" stroke="#08132B" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M298 130 C298 122 346 122 346 130 L348 182 C334 186 310 186 296 182 Z" fill="#E9A88D" stroke="#08132B" strokeWidth="2.2" />
            <path d="M306 126 Q322 136 338 126" stroke="#B83B0A" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="312" y1="184" x2="310" y2="226" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="334" y1="184" x2="336" y2="226" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M302 226 H314 M332 226 H344" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M298 144 Q270 144 248 134" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M346 150 L364 166" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="358" y1="170" x2="372" y2="156" stroke="#B83B0A" strokeWidth="3" strokeLinecap="round" />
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
