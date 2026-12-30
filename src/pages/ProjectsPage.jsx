import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

function ProjectBadge({ status, label }) {
  if (status === 'changes') {
    return (
      <span className="inline-flex items-center gap-1 bg-[#B83B0A] text-white border border-[#08132B] px-2 py-0.5 rounded-xs font-label text-label-sm whitespace-nowrap">
        <span className="w-2 h-2 rounded-xs bg-white inline-block" />
        {label}
      </span>
    );
  }
  if (status === 'approved') {
    return (
      <span className="inline-flex items-center gap-1 bg-[#FAF4E8] text-[#08132B] border border-[#08132B] px-2 py-0.5 rounded-xs font-label text-label-sm whitespace-nowrap">
        <span className="w-2 h-2 rounded-xs bg-[#22C55E] border border-[#08132B] inline-block" />
        {label}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 bg-[#FAF4E8] text-[#08132B] border border-[#08132B] px-2 py-0.5 rounded-xs font-label text-label-sm whitespace-nowrap">
      <span className="text-[#B83B0A] font-bold">▲</span>
      {label}
    </span>
  );
}

export default function ProjectsPage() {
  const {
    user,
    projects,
    projectsLoading,
    projectsError,
    refreshProjects,
    openProject,
    loadProjectChanges,
    deleteProject,
  } = useApp();
  const [openingId, setOpeningId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const navigate = useNavigate();

  const handleOpen = async (project) => {
    if (user?.id) {
      setOpeningId(project.id);
      const { error } = await openProject(project.id);
      setOpeningId(null);
      if (error) return;
    }
    navigate('/review-brief');
  };

  const handleChanges = async (project) => {
    navigate(`/changes/${project.id}`);
  };

  const handleUpdate = async (project) => {
    if (user?.id) {
      setOpeningId(project.id);
      const { data, error } = await openProject(project.id);
      setOpeningId(null);
      if (error || !data) return;
      navigate('/new-request', {
        state: {
          updateProjectId: project.id,
          projectName: data.project.title,
          originalMessage: data.project.original_message || '',
          currentVersion: data.project.version ?? 1,
          savedItems: (data.items ?? []).map((item) => ({
            category: item.category,
            text: item.text,
            status: item.status,
            quote: item.quote ?? '',
            warning: item.warning ?? null,
          })),
        },
      });
      return;
    }

    navigate('/new-request', {
      state: {
        updateProjectId: project.id,
        projectName: project.title,
        originalMessage: '',
        currentVersion: project.version ?? 1,
      },
    });
  };

  const handleDelete = async (project) => {
    const confirmed = window.confirm(
      `Delete "${project.title}"? This will remove the project and its saved records.`
    );
    if (!confirmed) return;

    setDeletingId(project.id);
    await deleteProject(project.id);
    setDeletingId(null);
  };

  return (
    <div className="flex flex-col gap-10">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-display-lg-mobile md:text-headline-lg rich-ink">
            Your <span className="italic rich-accent-orange-text">clear</span> projects.
          </h1>
          <p className="font-body text-body-md rich-ink-muted mt-1">
            Open a project to review scope changes or start a new client brief.
          </p>
        </div>

        <Link
          to="/new-request"
          className="sketch-btn rich-btn-orange inline-flex items-center justify-center px-6 py-2.5 border-2 font-label text-label-md transition-transform duration-state-change ease-state-change hover:-translate-y-0.5 cursor-pointer self-start sm:self-auto"
        >
          New project
        </Link>
      </div>

      {/* 3-Column Triangle-Roof Project Cards */}
      {projectsError && (
        <div
          role="alert"
          className="sketch-card bg-[#FFDAD6] border-2 border-[#08132B] rich-offset-navy p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <p className="font-body text-body-sm text-[#93000A]">{projectsError}</p>
          {user?.id && (
            <button
              type="button"
              onClick={() => refreshProjects(user.id)}
              className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] px-4 py-1.5 font-label text-label-sm hover:bg-[#EFE3CC] transition-colors cursor-pointer self-start sm:self-auto"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {projectsLoading ? (
        <div className="sketch-card rich-card-teal rich-offset-navy border-2 p-8 text-center">
          <p className="font-body text-body-lg text-white">Loading your projects…</p>
        </div>
      ) : projects.length === 0 ? (
        <div className="sketch-card rich-card-teal rich-offset-navy border-2 p-8 text-center">
          <p className="font-body text-body-lg text-white">No projects yet.</p>
          <Link
            to="/new-request"
            className="sketch-btn rich-btn-orange inline-flex items-center justify-center px-6 py-2.5 border-2 font-label text-label-md mt-4"
          >
            New project
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
          {projects.map((project) => (
            <div key={project.id} className="flex flex-col">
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
                <span className="material-symbols-outlined text-[18px] text-[#08132B] bg-[#FAF4E8] px-1.5 py-0.5 rounded-xs border border-[#08132B]">
                  {project.icon}
                </span>
              </div>

              {/* Card Body */}
              <div
                className={`sketch-card-roof-body rich-card-teal ${
                  project.accent === 'orange' ? 'rich-offset-orange' : 'rich-offset-navy'
                } border-2 p-gutter-lg pt-gutter-md flex-1 flex flex-col justify-between gap-5`}
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-headline text-title-lg text-white leading-snug">
                      {project.title}
                    </h2>
                    <ProjectBadge status={project.status} label={project.badgeLabel} />
                  </div>
                  <p className="font-body text-body-sm text-[#D5E8EC]">{project.updatedAt}</p>
                  <p className="font-body text-body-sm rich-card-body">{project.summary}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <button
                    type="button"
                    disabled={openingId === project.id || deletingId === project.id}
                    onClick={() => handleOpen(project)}
                    className="sketch-btn rich-btn-orange flex-1 min-w-[72px] py-2 px-3 border-2 font-label text-label-md transition-transform duration-state-change ease-state-change hover:-translate-y-0.5 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                  >
                    {openingId === project.id ? 'Opening…' : 'Open'}
                  </button>
                  <button
                    type="button"
                    disabled={openingId === project.id || deletingId === project.id}
                    onClick={() => handleChanges(project)}
                    className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rich-offset-navy py-2 px-3 font-label text-label-md hover:bg-[#EFE3CC] transition-colors cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    Changes
                  </button>
                  <button
                    type="button"
                    disabled={openingId === project.id || deletingId === project.id}
                    onClick={() => handleUpdate(project)}
                    className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rich-offset-navy py-2 px-3 font-label text-label-md hover:bg-[#EFE3CC] transition-colors cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    Update
                  </button>
                  <button
                    type="button"
                    disabled={openingId === project.id || deletingId === project.id}
                    onClick={() => handleDelete(project)}
                    className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rich-offset-navy py-2 px-3 font-label text-label-md hover:bg-[#EFE3CC] transition-colors cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    {deletingId === project.id ? 'Deleting…' : 'Delete'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
