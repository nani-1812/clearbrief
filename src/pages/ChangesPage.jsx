import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';

function ChangeStatusPill({ status }) {
  const config = {
    pending: { label: 'Pending review', icon: '▲', textClass: 'text-[#B83B0A]' },
    accepted: { label: 'Accepted', icon: '✓', textClass: 'text-[#15803D]' },
    kept: { label: 'Kept old', icon: '↺', textClass: 'text-[#08132B]' },
    asked: { label: 'Asked client', icon: '?', textClass: 'text-[#B83B0A]' },
  }[status] || { label: 'Pending review', icon: '▲', textClass: 'text-[#B83B0A]' };

  return (
    <span className="inline-flex items-center gap-1.5 bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] px-3 py-1 rounded-xs font-label text-label-sm whitespace-nowrap">
      <span className={`font-bold ${config.textClass}`}>{config.icon}</span>
      {config.label}
    </span>
  );
}

export default function ChangesPage() {
  const { changes, updateChangeStatus } = useApp();

  return (
    <div className="flex flex-col gap-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-display-lg-mobile md:text-headline-lg rich-ink">
            Scope <span className="italic rich-accent-orange-text">changes</span> detected.
          </h1>
          <p className="font-body text-body-md rich-ink-muted mt-1">
            Northside Bakery Website — Compare old brief values against the client&apos;s latest message.
          </p>
        </div>

        <Link
          to="/projects"
          className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rich-offset-navy px-5 py-2 font-label text-label-md hover:bg-[#EFE3CC] transition-colors cursor-pointer self-start sm:self-auto"
        >
          Back to Projects
        </Link>
      </div>

      {/* Change Cards */}
      <div className="flex flex-col gap-6">
        {changes.map((chg) => (
          <section
            key={chg.id}
            className={`sketch-card rich-card-teal ${
              chg.accent === 'orange' ? 'rich-offset-orange' : 'rich-offset-navy'
            } border-2 p-6 flex flex-col gap-4`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="font-headline text-title-lg text-white">{chg.title}</h2>
                <span className="bg-[#FAF4E8] text-[#08132B] border border-[#08132B] px-2.5 py-0.5 rounded-xs font-mono text-mono-sm line-through">
                  {chg.oldValue}
                </span>
                <span className="text-white font-bold">→</span>
                <span className="bg-[#B83B0A] text-white border border-[#08132B] px-2.5 py-0.5 rounded-xs font-mono text-mono-sm font-bold">
                  {chg.newValue}
                </span>
              </div>

              <ChangeStatusPill status={chg.status} />
            </div>

            <p className="font-body text-body-md rich-card-body">
              Client quote: {chg.quote}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => updateChangeStatus(chg.id, 'accepted')}
                className="sketch-btn rich-btn-orange px-5 py-2 border-2 font-label text-label-md transition-transform duration-state-change ease-state-change hover:-translate-y-0.5 cursor-pointer"
              >
                Accept
              </button>
              <button
                type="button"
                onClick={() => updateChangeStatus(chg.id, 'kept')}
                className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rich-offset-navy px-5 py-2 font-label text-label-md hover:bg-[#EFE3CC] transition-colors cursor-pointer"
              >
                Keep old
              </button>
              <button
                type="button"
                onClick={() => updateChangeStatus(chg.id, 'asked')}
                className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rich-offset-navy px-5 py-2 font-label text-label-md hover:bg-[#EFE3CC] transition-colors cursor-pointer"
              >
                Ask client
              </button>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
