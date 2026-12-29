import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

function StatusRoofCard({ title, items, quote, icon, badgeColor, offsetClass }) {
  return (
    <div className="flex flex-col">
      <svg
        viewBox="0 0 260 44"
        className="w-full h-11 -mb-0.5 block"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M2 42 L130 4 L258 42 Z"
          fill="#154E5C"
          stroke="#08132B"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      </svg>

      <div className="relative -mt-7 mb-1.5 flex justify-center pointer-events-none">
        <span
          className={`material-symbols-outlined text-[16px] text-[#08132B] px-1 py-0.5 rounded-xs border border-[#08132B] ${badgeColor}`}
        >
          {icon}
        </span>
      </div>

      <div
        className={`sketch-card-roof-body rich-card-teal ${offsetClass} border-2 p-4 pt-3 flex-1 flex flex-col justify-between gap-3`}
      >
        <div className="flex flex-col gap-2">
          <h3 className="font-headline text-title-md text-white flex items-center gap-1.5">
            {title}
          </h3>
          <ul className="flex flex-col gap-1.5 font-body text-body-sm rich-card-body">
            {items.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>

        <p className="font-mono text-[11px] leading-snug text-[#D5E8EC] border-t border-white/20 pt-2">
          {quote}
        </p>
      </div>
    </div>
  );
}

export default function ReviewBriefPage() {
  const { brief, updateBriefText, toggleChecklistItem, approveBrief, showToast } = useApp();
  const navigate = useNavigate();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(brief.briefText);
      showToast('Brief copied to clipboard');
    } catch {
      showToast('Brief copied');
    }
  };

  const handleApprove = () => {
    approveBrief();
    navigate('/projects');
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
            onClick={handleApprove}
            className="sketch-btn rich-btn-orange px-6 py-2 border-2 font-label text-label-md transition-transform duration-state-change ease-state-change hover:-translate-y-0.5 cursor-pointer"
          >
            Approve
          </button>
        </div>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Left: Original Message */}
        <section className="lg:col-span-4 sketch-card bg-[#FAF4E8] border-2 border-[#08132B] rich-offset-navy p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-[#08132B]/20 pb-2">
            <h2 className="font-headline text-title-lg rich-ink">Original Message</h2>
            <span className="font-mono text-mono-sm rich-accent-orange-text">Source</span>
          </div>

          <div className="font-body text-body-sm rich-ink leading-relaxed space-y-3">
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
        </section>

        {/* Right: 3 Triangle Cards + Editable Brief + Checklist & Questions */}
        <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
          {/* 3 Status Roof Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
            <StatusRoofCard
              title="Confirmed"
              items={brief.confirmed}
              quote={brief.confirmedQuote}
              icon="check"
              badgeColor="bg-[#4ADE80]"
              offsetClass="rich-offset-navy"
            />
            <StatusRoofCard
              title="Unclear"
              items={brief.unclear}
              quote={brief.unclearQuote}
              icon="warning"
              badgeColor="bg-[#FACC15]"
              offsetClass="rich-offset-orange"
            />
            <StatusRoofCard
              title="Missing"
              items={brief.missing}
              quote={brief.missingQuote}
              icon="remove"
              badgeColor="bg-[#FCA5A5]"
              offsetClass="rich-offset-navy"
            />
          </div>

          {/* Editable Project Brief */}
          <section className="sketch-card rich-card-teal rich-offset-navy border-2 p-6 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-lg text-white">Editable Project Brief</h2>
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
              <h2 className="font-headline text-title-lg rich-ink border-b border-[#08132B]/20 pb-2">
                Checklist
              </h2>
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
              <h2 className="font-headline text-title-lg rich-ink border-b border-[#08132B]/20 pb-2">
                Client Questions
              </h2>
              <ol className="flex flex-col gap-2 font-body text-body-sm rich-ink list-decimal list-inside">
                {brief.questions.map((q, idx) => (
                  <li key={idx}>{q}</li>
                ))}
              </ol>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
