import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { CompareLoadingState, useDelayedLoading } from '../components/LoadingStates';

function ChangeStatusPill({ status }) {
  const config = {
    pending: { label: 'Needs a look', icon: '▲', textClass: 'text-[#B83B0A]' },
    accepted: { label: 'Using new', icon: '✓', textClass: 'text-[#15803D]' },
    kept: { label: 'Kept old', icon: '↺', textClass: 'text-[#08132B]' },
    asked: { label: 'Ask later', icon: '?', textClass: 'text-[#B83B0A]' },
  }[status] || { label: 'Needs a look', icon: '▲', textClass: 'text-[#B83B0A]' };

  return (
    <span className="inline-flex items-center gap-1.5 bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] px-3 py-1 rounded-xs font-label text-label-sm whitespace-nowrap">
      <span className={`font-bold ${config.textClass}`}>{config.icon}</span>
      {config.label}
    </span>
  );
}

function ChangeTypeBadge({ changeType }) {
  if (!changeType) return null;
  const styles = {
    added: 'bg-[#4ADE80] text-[#08132B]',
    removed: 'bg-[#FCA5A5] text-[#08132B]',
    modified: 'bg-[#FACC15] text-[#08132B]',
    unchanged: 'bg-[#D5E8EC] text-[#08132B]',
  }[changeType] || 'bg-[#FAF4E8] text-[#08132B]';

  const labels = {
    added: 'New',
    removed: 'Removed',
    modified: 'Changed',
    unchanged: 'Same',
  };
  const label = labels[changeType] || 'Changed';
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-xs border border-[#08132B] font-label text-label-sm whitespace-nowrap ${styles}`}>
      {label}
    </span>
  );
}

export default function ChangesPage() {
  const { projectId } = useParams();
  const { user, changes, brief, loadProjectChanges, updateChangeStatus } = useApp();
  const [projectTitle, setProjectTitle] = useState('');
  const [loading, setLoading] = useState(Boolean(user?.id && projectId));
  const [loadError, setLoadError] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const showCompareLoading = useDelayedLoading(loading, 300);

  useEffect(() => {
    let active = true;

    if (!projectId) {
      setLoading(false);
      return;
    }

    if (!user?.id) {
      setProjectTitle(brief?.projectName || '');
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError('');
    loadProjectChanges(projectId).then(({ project, error }) => {
      if (!active) return;
      if (error) {
        setLoadError(error.message || "We couldn't load the changes. Try again.");
      } else {
        setProjectTitle(project?.title || '');
      }
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [projectId, user?.id, retryCount, loadProjectChanges]);

  const subtitleProjectName = user?.id
    ? projectTitle || 'Selected Project'
    : brief?.projectName || 'Northside Bakery Website';

  return (
    <div className="flex flex-col gap-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-display-lg-mobile md:text-headline-lg rich-ink">
            What <span className="italic rich-accent-orange-text">changed</span>
          </h1>
          <p className="font-body text-body-md rich-ink-muted mt-1">
            {subtitleProjectName} — See what changed from your client&apos;s last message.
          </p>
        </div>

        <Link
          to="/projects"
          className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rich-offset-navy px-5 py-2 font-label text-label-md hover:bg-[#EFE3CC] transition-colors cursor-pointer self-start sm:self-auto"
        >
          Back to My projects
        </Link>
      </div>

      {loadError && (
        <div
          role="alert"
          className="sketch-card bg-[#FFDAD6] border-2 border-[#08132B] rich-offset-navy p-5 flex flex-wrap items-center justify-between gap-3"
        >
          <p className="font-body text-body-sm text-[#93000A]">{loadError}</p>
          <button
            type="button"
            onClick={() => setRetryCount((count) => count + 1)}
            className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] px-4 py-1.5 font-label text-label-sm hover:bg-[#EFE3CC] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
          >
            Try again
          </button>
        </div>
      )}

      {/* Change Cards */}
      <div className="flex flex-col gap-6">
        {loading ? (
          showCompareLoading ? (
            <CompareLoadingState minHeight={280} />
          ) : (
            <div className="min-h-[320px]" aria-hidden="true" />
          )
        ) : changes.length === 0 ? (
          <div className="sketch-card rich-card-teal rich-offset-navy border-2 p-8 text-center">
            <p className="font-body text-body-lg text-white">Nothing changed yet. Paste a new message from your client to compare.</p>
          </div>
        ) : (
          changes.map((chg) => (
            <section
              key={chg.id}
              className={`sketch-card rich-card-teal ${
                chg.accent === 'orange' ? 'rich-offset-orange' : 'rich-offset-navy'
              } border-2 p-6 flex flex-col gap-4`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="font-headline text-title-lg text-white">{chg.title}</h2>
                  <ChangeTypeBadge changeType={chg.changeType} />
                  {chg.oldVersion && chg.newVersion && (
                    <span className="font-mono text-mono-sm text-[#D5E8EC]">
                      v{chg.oldVersion} → v{chg.newVersion}
                    </span>
                  )}
                  {chg.oldValue && (
                    <span className="bg-[#FAF4E8] text-[#08132B] border border-[#08132B] px-2.5 py-0.5 rounded-xs font-mono text-mono-sm line-through">
                      {chg.oldValue}
                    </span>
                  )}
                  {chg.oldValue && chg.newValue && <span className="text-white font-bold">→</span>}
                  {chg.newValue && (
                    <span className="bg-[#B83B0A] text-white border border-[#08132B] px-2.5 py-0.5 rounded-xs font-mono text-mono-sm font-bold">
                      {chg.newValue}
                    </span>
                  )}
                </div>

                <ChangeStatusPill status={chg.status} />
              </div>

              {chg.quote && (
                <p className="font-body text-body-md rich-card-body">
                  Your client wrote: {chg.quote}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => updateChangeStatus(chg.id, 'accepted')}
                  className="sketch-btn rich-btn-orange px-5 py-2 border-2 font-label text-label-md transition-transform duration-state-change ease-state-change hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
                >
                  Use new
                </button>
                <button
                  type="button"
                  onClick={() => updateChangeStatus(chg.id, 'kept')}
                  className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rich-offset-navy px-5 py-2 font-label text-label-md hover:bg-[#EFE3CC] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
                >
                  Keep old
                </button>
                <button
                  type="button"
                  onClick={() => updateChangeStatus(chg.id, 'asked')}
                  className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rich-offset-navy px-5 py-2 font-label text-label-md hover:bg-[#EFE3CC] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
                >
                  Ask later
                </button>
              </div>
            </section>
          ))
        )}
      </div>
    </div>
  );
}
