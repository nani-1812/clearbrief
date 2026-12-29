import React from 'react';
import { Link } from 'react-router-dom';

function StepRoofCard({ stepNumber, title, description, icon, offsetClass = 'rich-offset-navy' }) {
  return (
    <div className="flex flex-col flex-1">
      {/* Triangle Roof */}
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

      {/* Roof Icon */}
      <div className="relative -mt-8 mb-2 flex justify-center pointer-events-none">
        <span className="material-symbols-outlined text-[18px] text-[#FAF4E8] bg-[#08132B] px-1.5 py-0.5 rounded-xs border border-[#FAF4E8]/40">
          {icon}
        </span>
      </div>

      {/* Card Body */}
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

export default function HomePage() {
  return (
    <div className="flex flex-col gap-section">
      {/* Hero Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl">
        <div className="lg:col-span-6 flex flex-col items-start gap-gutter-lg">
          <h1 className="font-display text-display-lg-mobile md:text-display-lg rich-ink">
            Unclear request?
            <br />
            We make it <span className="italic rich-accent-orange-text">clear</span>.
          </h1>
          <p className="font-body text-body-lg rich-ink-muted max-w-lg">
            Turn scattered client emails, chat threads, and vague notes into structured, evidence-backed project briefs your team can act on.
          </p>
          <Link
            to="/new-request"
            className="sketch-btn rich-btn-orange inline-flex items-center justify-center px-8 py-3 border-2 font-label text-label-lg transition-transform duration-state-change ease-state-change hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-orange"
          >
            Start
          </Link>
        </div>

        {/* Two Doodle Characters Exchanging a Document */}
        <div className="lg:col-span-6 flex justify-center">
          <svg
            viewBox="0 0 420 260"
            className="w-full max-w-md h-auto"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-label="Illustration of two characters exchanging a messy note that becomes a clear checklist"
          >
            <line x1="20" y1="230" x2="400" y2="230" stroke="#08132B" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="5 5" />

            {/* Left character (confused) */}
            <circle cx="95" cy="145" r="46" fill="#D5E8EC" fillOpacity="0.7" />
            <text x="54" y="84" fill="#B83B0A" fontFamily="Libre Baskerville, serif" fontSize="22" fontStyle="italic">?</text>
            <circle cx="95" cy="100" r="22" fill="#FAF4E8" stroke="#08132B" strokeWidth="2.2" />
            {/* Glasses */}
            <circle cx="87" cy="99" r="5" stroke="#08132B" strokeWidth="1.8" />
            <circle cx="103" cy="99" r="5" stroke="#08132B" strokeWidth="1.8" />
            <line x1="92" y1="99" x2="98" y2="99" stroke="#08132B" strokeWidth="1.8" />
            <circle cx="87" cy="99" r="1.3" fill="#08132B" />
            <circle cx="103" cy="99" r="1.3" fill="#08132B" />
            <path d="M89 111 Q95 107 101 111" stroke="#08132B" strokeWidth="1.8" strokeLinecap="round" />
            {/* Body */}
            <path d="M72 132 C72 124 118 124 118 132 L122 182 C110 186 80 186 68 182 Z" fill="#154E5C" stroke="#08132B" strokeWidth="2.2" />
            {/* Legs */}
            <line x1="84" y1="184" x2="82" y2="226" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="106" y1="184" x2="108" y2="226" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M74 226 H86 M104 226 H116" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />
            {/* Arm holding doc */}
            <path d="M118 145 Q148 146 168 134" stroke="#08132B" strokeWidth="2.2" strokeLinecap="round" />

            {/* Dashed arrow */}
            <path d="M150 62 Q210 42 268 68" stroke="#B83B0A" strokeWidth="2" strokeDasharray="5 4" strokeLinecap="round" />
            <path d="M262 62 L270 69 L260 72" stroke="#B83B0A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

            {/* Document in middle */}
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

            {/* Right character (happy) */}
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

      {/* 3-Step Triangle-Roof Cards */}
      <section className="flex flex-col md:flex-row items-stretch gap-gutter-md">
        <StepRoofCard
          stepNumber="1"
          title="Paste"
          description="Drop in messy client emails, Slack threads, or meeting notes just as they arrived."
          icon="assignment"
          offsetClass="rich-offset-navy"
        />

        <div className="hidden md:flex items-center justify-center px-1 pt-12">
          <svg width="14" height="14" viewBox="0 0 12 12" fill="none" aria-hidden="true">
            <path d="M2 1 L10 6 L2 11 Z" fill="#B83B0A" stroke="#08132B" strokeWidth="1.5" strokeLinejoin="round" />
          </svg>
        </div>

        <StepRoofCard
          stepNumber="2"
          title="Review"
          description="Check AI-extracted requirements and open questions linked directly to client quotes."
          icon="find_in_page"
          offsetClass="rich-offset-orange"
        />

        <div className="hidden md:flex items-center justify-center px-1 pt-12">
          <svg width="14" height="14" viewBox="0 0 12 12" fill="none" aria-hidden="true">
            <path d="M2 1 L10 6 L2 11 Z" fill="#B83B0A" stroke="#08132B" strokeWidth="1.5" strokeLinejoin="round" />
          </svg>
        </div>

        <StepRoofCard
          stepNumber="3"
          title="Confirm"
          description="Lock in the evidence-backed brief and save it to your team's project workspace."
          icon="check_box"
          offsetClass="rich-offset-navy"
        />
      </section>
    </div>
  );
}
