import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { ProjectsListLoader, useDelayedLoading } from '../components/LoadingStates';

function ProjectBadge({ status, label }) {
  if (status === 'changes') {
    return (
      <span className="inline-flex items-center gap-1 bg-[#B83B0A] text-white border border-[#08132B] px-2 py-0.5 rounded-xs font-label text-label-sm whitespace-nowrap shrink-0">
        <span className="w-2 h-2 rounded-xs bg-white inline-block" />
        {label}
      </span>
    );
  }
  if (status === 'approved') {
    return (
      <span className="inline-flex items-center gap-1 bg-[#FAF4E8] text-[#08132B] border border-[#08132B] px-2 py-0.5 rounded-xs font-label text-label-sm whitespace-nowrap shrink-0">
        <span className="w-2 h-2 rounded-xs bg-[#22C55E] border border-[#08132B] inline-block" />
        {label}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 bg-[#FAF4E8] text-[#08132B] border border-[#08132B] px-2 py-0.5 rounded-xs font-label text-label-sm whitespace-nowrap shrink-0">
      <span className="text-[#B83B0A] font-bold">▲</span>
      {label}
    </span>
  );
}

function CardMenu({ project, isOpen, disabled, onToggle, onClose, onChanges, onDelete }) {
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const itemRefs = useRef([]);

  useEffect(() => {
    if (!isOpen) return;

    if (itemRefs.current[0]) {
      itemRefs.current[0].focus();
    }

    const handleOutsideClick = (e) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target)
      ) {
        onClose(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose(true);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const handleCloseAndFocus = (shouldFocus) => {
    onClose(shouldFocus);
    if (shouldFocus && triggerRef.current) {
      triggerRef.current.focus();
    }
  };

  const handleItemKeyDown = (e, index) => {
    const count = 2;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = (index + 1) % count;
      if (itemRefs.current[next]) itemRefs.current[next].focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = (index - 1 + count) % count;
      if (itemRefs.current[prev]) itemRefs.current[prev].focus();
    } else if (e.key === 'Tab') {
      handleCloseAndFocus(false);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (index === 0) {
        handleCloseAndFocus(false);
        onChanges(project);
      } else {
        const triggerEl = triggerRef.current;
        handleCloseAndFocus(false);
        onDelete(project, triggerEl);
      }
    }
  };

  return (
    <div className="relative shrink-0">
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={`More options for ${project.title}`}
        onClick={onToggle}
        className="w-8 h-8 inline-flex items-center justify-center bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rounded-xs hover:bg-[#EFE3CC] transition-colors duration-150 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <circle cx="8" cy="3" r="1.5" />
          <circle cx="8" cy="8" r="1.5" />
          <circle cx="8" cy="13" r="1.5" />
        </svg>
      </button>

      {isOpen && (
        <div
          ref={menuRef}
          role="menu"
          aria-label={`Actions for ${project.title}`}
          className="menu-pop-in absolute right-0 top-full mt-2 z-40 min-w-[144px] bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rich-offset-navy rounded-xs py-1 flex flex-col"
        >
          <button
            ref={(el) => {
              itemRefs.current[0] = el;
            }}
            type="button"
            role="menuitem"
            onKeyDown={(e) => handleItemKeyDown(e, 0)}
            onClick={() => {
              handleCloseAndFocus(false);
              onChanges(project);
            }}
            className="w-full text-left px-3.5 py-2 font-label text-label-sm text-[#08132B] hover:bg-[#EFE3CC] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B83B0A]"
          >
            Changes
          </button>
          <button
            ref={(el) => {
              itemRefs.current[1] = el;
            }}
            type="button"
            role="menuitem"
            onKeyDown={(e) => handleItemKeyDown(e, 1)}
            onClick={() => {
              const triggerEl = triggerRef.current;
              handleCloseAndFocus(false);
              onDelete(project, triggerEl);
            }}
            className="w-full text-left px-3.5 py-2 font-label text-label-sm text-[#08132B] hover:bg-[#B83B0A] hover:text-white transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B83B0A]"
          >
            Delete
          </button>
        </div>
      )}
    </div>
  );
}

function DeleteProjectModal({ project, onCancel, onConfirm }) {
  const modalRef = useRef(null);
  const cancelBtnRef = useRef(null);

  useEffect(() => {
    if (cancelBtnRef.current) {
      cancelBtnRef.current.focus();
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onCancel();
        return;
      }

      if (e.key === 'Tab' && modalRef.current) {
        const focusable = modalRef.current.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onCancel]);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-project-title"
      aria-describedby="delete-project-desc"
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#08132B]/45 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onCancel();
        }
      }}
    >
      <div
        ref={modalRef}
        className="sketch-card bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rich-offset-navy p-6 w-full max-w-md flex flex-col gap-4"
      >
        <h2 id="delete-project-title" className="font-headline text-title-lg rich-ink break-words">
          Delete &ldquo;{project.title}&rdquo;?
        </h2>
        <p id="delete-project-desc" className="font-body text-body-sm rich-ink-muted">
          This removes the project and its saved notes. You cannot undo this.
        </p>
        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <button
            ref={cancelBtnRef}
            type="button"
            onClick={onCancel}
            className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rich-offset-navy px-5 py-2 font-label text-label-md hover:bg-[#EFE3CC] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rich-offset-navy px-5 py-2 font-label text-label-md hover:bg-[#B83B0A] hover:text-white transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
          >
            Delete
          </button>
        </div>
      </div>
    </div>,
    document.body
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
    deleteProject,
  } = useApp();
  const [openingId, setOpeningId] = useState(null);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [projectToDelete, setProjectToDelete] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [pillStyle, setPillStyle] = useState({ left: 0, width: 0, ready: false });
  const showProjectsLoader = useDelayedLoading(projectsLoading, 300);
  const chipRefs = useRef({});
  const filterGroupRef = useRef(null);
  const deleteTriggerRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const normalizedQuery = debouncedQuery.trim().toLowerCase();
  const filteredProjects = projects.filter((project) => {
    const matchesStatus = statusFilter === 'all' || project.status === statusFilter;
    const matchesSearch =
      !normalizedQuery ||
      String(project.title || '').toLowerCase().includes(normalizedQuery) ||
      String(project.summary || '').toLowerCase().includes(normalizedQuery);
    return matchesStatus && matchesSearch;
  });

  const statusCounts = {
    all: projects.length,
    approved: projects.filter((p) => p.status === 'approved').length,
    changes: projects.filter((p) => p.status === 'changes').length,
    draft: projects.filter((p) => p.status === 'draft').length,
  };

  const filterOptions = [
    { key: 'all', label: 'All' },
    { key: 'approved', label: 'Saved' },
    { key: 'changes', label: 'Needs check' },
    { key: 'draft', label: 'Draft' },
  ];

  useEffect(() => {
    const updatePill = () => {
      const btn = chipRefs.current[statusFilter];
      if (!btn || !filterGroupRef.current) return;
      setPillStyle({
        left: btn.offsetLeft,
        width: btn.offsetWidth,
        ready: true,
      });
    };

    updatePill();
    window.addEventListener('resize', updatePill);
    return () => window.removeEventListener('resize', updatePill);
  }, [statusFilter, projects.length, projectsLoading]);

  const handleOpen = (project) => {
    if (user?.id) {
      navigate('/review-brief', {
        state: {
          openProjectId: project.id,
          openProjectTitle: project.title,
        },
      });
      return;
    }
    navigate('/review-brief');
  };

  const handleChanges = (project) => {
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
            answer: item.answer ?? null,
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

  const openDeleteModal = (project, triggerEl) => {
    deleteTriggerRef.current = triggerEl;
    setProjectToDelete(project);
  };

  const closeDeleteModal = () => {
    setProjectToDelete(null);
    if (deleteTriggerRef.current && typeof deleteTriggerRef.current.focus === 'function') {
      deleteTriggerRef.current.focus();
    }
  };

  const handleConfirmDelete = () => {
    if (!projectToDelete) return;
    const target = projectToDelete;
    setProjectToDelete(null);
    deleteProject(target.id);
  };

  const isFiltered = statusFilter !== 'all' || Boolean(normalizedQuery);

  return (
    <div className="flex flex-col gap-10 w-full min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-display-lg-mobile md:text-headline-lg rich-ink">
            My <span className="italic rich-accent-orange-text">projects</span>
          </h1>
          <p className="font-body text-body-md rich-ink-muted mt-1">
            Open a saved project, check what changed, or start a new one.
          </p>
        </div>

        <Link
          to="/new-request"
          className="sketch-btn rich-btn-orange inline-flex items-center justify-center px-6 py-2.5 border-2 font-label text-label-md transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer self-start sm:self-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
        >
          New project
        </Link>
      </div>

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
              className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] px-4 py-1.5 font-label text-label-sm hover:bg-[#EFE3CC] transition-colors cursor-pointer self-start sm:self-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
            >
              Try again
            </button>
          )}
        </div>
      )}

      {projectsLoading ? (
        showProjectsLoader ? (
          <ProjectsListLoader />
        ) : (
          <div className="min-h-[248px]" aria-hidden="true" />
        )
      ) : projects.length === 0 ? (
        <div className="sketch-card rich-card-teal rich-offset-navy border-2 p-8 text-center flex flex-col items-center gap-4">
          <p className="font-body text-body-lg text-white">No projects yet. Paste a client message to start.</p>
          <Link
            to="/new-request"
            className="sketch-btn rich-btn-orange inline-flex items-center justify-center px-6 py-2.5 border-2 font-label text-label-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
          >
            New project
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-2 w-full md:max-w-sm">
              <label htmlFor="project-search" className="sr-only">
                Search your projects
              </label>
              <input
                id="project-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search your projects..."
                className="w-full bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rounded-xs px-3.5 py-2 font-body text-body-sm transition-shadow duration-150 focus:outline-none focus:ring-2 focus:ring-[#B83B0A]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setDebouncedQuery('');
                  }}
                  className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] px-3 py-2 font-label text-label-sm hover:bg-[#EFE3CC] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
                >
                  Clear
                </button>
              )}
            </div>

            <div
              ref={filterGroupRef}
              role="group"
              aria-label="Filter projects by status"
              className="relative flex flex-wrap sm:flex-nowrap items-center gap-2"
            >
              {pillStyle.ready && (
                <span
                  aria-hidden="true"
                  style={{
                    transform: `translateX(${pillStyle.left}px)`,
                    width: `${pillStyle.width}px`,
                  }}
                  className="filter-active-pill hidden sm:block pointer-events-none absolute top-0 left-0 h-full sketch-btn bg-[#B83B0A] border-2 border-[#08132B] rich-offset-navy z-0"
                />
              )}
              {filterOptions.map((option) => {
                const isActive = statusFilter === option.key;
                return (
                  <button
                    key={option.key}
                    ref={(el) => {
                      chipRefs.current[option.key] = el;
                    }}
                    type="button"
                    onClick={() => setStatusFilter(option.key)}
                    aria-pressed={isActive}
                    className={`relative z-10 sketch-btn border-2 border-[#08132B] px-3.5 py-1.5 font-label text-label-sm transition-[background-color,color,box-shadow] duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A] ${
                      isActive
                        ? 'bg-[#B83B0A] sm:bg-transparent text-white shadow-[3px_3px_0px_#08132B] sm:shadow-none'
                        : 'bg-[#FAF4E8] text-[#08132B] shadow-[2px_2px_0px_#08132B] hover:bg-[#EFE3CC] hover:shadow-[3px_3px_0px_#08132B]'
                    }`}
                  >
                    {option.label} ({statusCounts[option.key]})
                  </button>
                );
              })}
            </div>
          </div>

          {filteredProjects.length === 0 ? (
            <div className="sketch-card rich-card-teal rich-offset-navy border-2 p-8 text-center flex flex-col items-center gap-4">
              <p className="font-headline text-title-lg text-white">No projects match</p>
              <p className="font-body text-body-sm rich-card-body">
                {normalizedQuery
                  ? 'Try a different search word or start a fresh project.'
                  : 'No projects have this status yet. Start a new one anytime.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/new-request"
                  className="sketch-btn rich-btn-orange inline-flex items-center justify-center px-6 py-2.5 border-2 font-label text-label-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
                >
                  New project
                </Link>
                {isFiltered && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setDebouncedQuery('');
                      setStatusFilter('all');
                    }}
                    className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rich-offset-navy px-5 py-2.5 font-label text-label-md hover:bg-[#EFE3CC] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
                  >
                    Show all projects
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
              {filteredProjects.map((project, index) => {
                const isMenuOpen = openMenuId === project.id;
                const isBusy = openingId === project.id;
                return (
                  <div
                    key={project.id}
                    style={{ animationDelay: `${index * 100}ms` }}
                    className={`project-card-enter relative flex flex-col min-w-0 ${
                      isMenuOpen ? 'z-30' : 'z-0'
                    }`}
                  >
                    <div
                      className={`sketch-card rich-card-teal project-card-hover overflow-visible ${
                        project.accent === 'orange'
                          ? 'rich-offset-orange project-card-hover-orange'
                          : 'rich-offset-navy project-card-hover-navy'
                      } border-2 p-6 flex-1 flex flex-col justify-between gap-5`}
                    >
                      <div className="flex flex-col gap-3 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h2 className="font-headline text-title-lg text-white leading-snug break-words min-w-0">
                            {project.title}
                          </h2>
                          <div className="flex items-center gap-2 shrink-0">
                            <ProjectBadge status={project.status} label={project.badgeLabel} />
                            <CardMenu
                              project={project}
                              isOpen={isMenuOpen}
                              disabled={isBusy}
                              onToggle={() =>
                                setOpenMenuId((prev) => (prev === project.id ? null : project.id))
                              }
                              onClose={() =>
                                setOpenMenuId((prev) => (prev === project.id ? null : prev))
                              }
                              onChanges={handleChanges}
                              onDelete={openDeleteModal}
                            />
                          </div>
                        </div>
                        <p className="font-body text-body-sm text-[#D5E8EC]">{project.updatedAt}</p>
                        <p className="font-body text-body-sm rich-card-body break-words">{project.summary}</p>
                      </div>

                      <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 pt-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleOpen(project)}
                          aria-label={`Open ${project.title}`}
                          className="sketch-btn rich-btn-orange flex-1 min-w-[100px] h-10 inline-flex items-center justify-center px-4 border-2 font-label text-label-md leading-none whitespace-nowrap transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
                        >
                          Open
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleUpdate(project)}
                          aria-label={`Update ${project.title}`}
                          className="sketch-btn bg-[#FAF4E8] text-[#08132B] border-2 border-[#08132B] rich-offset-navy flex-1 min-w-[100px] h-10 inline-flex items-center justify-center px-4 font-label text-label-md leading-none whitespace-nowrap hover:bg-[#EFE3CC] transition-colors duration-150 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B0A]"
                        >
                          Update
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {projectToDelete && (
        <DeleteProjectModal
          project={projectToDelete}
          onCancel={closeDeleteModal}
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  );
}
