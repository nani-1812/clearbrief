import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import {
  computeProjectStatus,
  deleteProjectById,
  formatUpdatedAt,
  getBadgeForStatus,
  getProjectById,
  listProjectChanges,
  listProjects,
  mapProjectRowToCard,
  saveProject,
  saveProjectChanges,
  updateProjectChangeStatus,
  updateProjectQuestions,
} from '../lib/projectService';
import { detectProjectChanges, isSameMessage } from '../lib/changeDetection';
import {
  formatCategoryLabel,
  generateChecklist,
  generateQuestions,
  isConfirmedFact,
} from '../lib/briefGenerator';
import {
  INITIAL_BRIEF,
  INITIAL_CHANGES,
  INITIAL_PROJECTS,
  SAMPLE_MESSAGE,
} from '../data/mockData';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [projects, setProjects] = useState(INITIAL_PROJECTS);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [projectsError, setProjectsError] = useState('');
  const [activeProjectId, setActiveProjectId] = useState(null);
  const [activeProjectVersion, setActiveProjectVersion] = useState(0);
  const [brief, setBrief] = useState(INITIAL_BRIEF);
  const [extractResult, setExtractResult] = useState(null);
  const [hasGeneratedBrief, setHasGeneratedBrief] = useState(false);
  const [hasUnreviewedUpdate, setHasUnreviewedUpdate] = useState(false);
  const [changes, setChanges] = useState(INITIAL_CHANGES);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (!mounted) return;
        setUser(session?.user ?? null);
        setAuthLoading(false);
      })
      .catch(() => {
        if (!mounted) return;
        setUser(null);
        setAuthLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setUser(session?.user ?? null);
      setAuthLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const showToast = (message) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast(message);
    toastTimerRef.current = setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3000);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const refreshProjects = useCallback(async (userId) => {
    if (!userId) {
      setProjects(INITIAL_PROJECTS);
      setProjectsError('');
      setProjectsLoading(false);
      return;
    }

    setProjectsLoading(true);
    setProjectsError('');
    const { data, error } = await listProjects(userId);
    if (error) {
      setProjects([]);
      setProjectsError(error.message || "We couldn't load your projects. Try again.");
    } else {
      setProjects(data);
    }
    setProjectsLoading(false);
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (user?.id) {
      refreshProjects(user.id);
      setChanges([]);
    } else {
      setProjects(INITIAL_PROJECTS);
      setProjectsError('');
      setProjectsLoading(false);
      setActiveProjectId(null);
      setActiveProjectVersion(0);
      setChanges(INITIAL_CHANGES);
    }
  }, [authLoading, user?.id, refreshProjects]);

  const login = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      return { data: null, error };
    }
    setUser(data.session?.user ?? data.user ?? null);
    showToast(`Welcome back, ${data.user?.email ?? email}!`);
    return { data, error: null };
  };

  const signup = async (email, password, fullName) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    });
    if (error) {
      return { data: null, error };
    }
    if (data.session) {
      setUser(data.session.user ?? data.user ?? null);
      showToast(`Welcome, ${data.user?.email ?? email}!`);
    } else {
      showToast('Check your email to finish signing up.');
    }
    return { data, error: null };
  };

  const logout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      showToast(error.message || "We couldn't log you out. Try again.");
      return { error };
    }
    setUser(null);
    showToast('You are logged out.');
    return { error: null };
  };

  const resetPassword = async (email) => {
    const redirectTo = `${window.location.origin}/reset-password`;
    const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo,
    });
    if (error) {
      return { data: null, error };
    }
    return { data, error: null };
  };

  const updatePassword = async (newPassword) => {
    const { data, error } = await supabase.auth.updateUser({
      password: newPassword,
    });
    if (error) {
      return { data: null, error };
    }
    return { data, error: null };
  };

  const deleteProject = async (id) => {
    const previousProjects = projects;
    setProjects((prev) => prev.filter((p) => p.id !== id));
    if (activeProjectId === id) {
      setActiveProjectId(null);
      setActiveProjectVersion(0);
    }

    if (user?.id) {
      const { error } = await deleteProjectById(id, user.id);
      if (error) {
        setProjects(previousProjects);
        showToast(error.message || "We couldn't delete that project. Try again.");
        return { error };
      }
    }
    showToast('Project deleted.');
    return { error: null };
  };

  const openProject = async (projectId) => {
    if (!user?.id) {
      return { data: null, error: new Error('Log in first to open your saved projects.') };
    }

    const { data, error } = await getProjectById(projectId, user.id);
    if (error) {
      showToast(error.message || "We couldn't open that project. Try again.");
      return { data: null, error };
    }

    const { project, items } = data;
    const savedChecklist = Array.isArray(project.checklist) ? project.checklist : [];
    const savedQuestions = Array.isArray(project.questions) ? project.questions : [];
    setActiveProjectId(project.id);
    setActiveProjectVersion(project.version ?? 1);
    setHasGeneratedBrief(true);
    setHasUnreviewedUpdate(false);
    setBrief({
      ...INITIAL_BRIEF,
      projectName: project.title,
      rawMessage: project.original_message || '',
      briefText: project.brief_text || '',
      checklist: savedChecklist.length > 0 ? savedChecklist : generateChecklist(items),
      questions: savedQuestions.length > 0 ? savedQuestions : generateQuestions(items),
    });
    setExtractResult({
      original_message: project.original_message || '',
      items: items.map((item) => ({
        category: item.category,
        text: item.text,
        status: item.status,
        quote: item.quote ?? '',
        answer: item.answer ?? null,
        warning: item.warning ?? null,
      })),
      rejected: Array.isArray(project.rejected_items) ? project.rejected_items : [],
    });

    return { data, error: null };
  };

  const buildBriefFromExtraction = (projectName, result) => {
    const items = Array.isArray(result?.items) ? result.items : [];
    const confirmed = items.filter((i) => isConfirmedFact(i));
    const pending = items.filter((i) => !isConfirmedFact(i));

    const lines = [`Project: ${projectName}`, '', 'Confirmed:'];
    if (confirmed.length > 0) {
      confirmed.forEach((i) => lines.push(`- ${formatCategoryLabel(i.category)}: ${i.text}`));
    } else {
      lines.push('- Not decided yet');
    }
    if (pending.length > 0 || items.length === 0) {
      lines.push('', 'Not decided yet:');
      if (pending.length > 0) {
        pending.forEach((i) =>
          lines.push(
            i.status === 'missing'
              ? `- ${formatCategoryLabel(i.category)}: Your client didn't mention this`
              : `- ${formatCategoryLabel(i.category)}: ${i.text}`
          )
        );
      } else {
        lines.push('- Not decided yet');
      }
    }
    return lines.join('\n');
  };

  const saveExtractResult = (projectName, result, options = {}) => {
    const cleanName = projectName.trim() || 'New Client Project';
    if (options.preserveActiveProject && options.projectId) {
      setActiveProjectId(options.projectId);
      setHasUnreviewedUpdate(true);
      if (typeof options.currentVersion === 'number') {
        setActiveProjectVersion(options.currentVersion);
      }
    } else if (!options.preserveActiveProject) {
      setActiveProjectId(null);
      setActiveProjectVersion(0);
      setHasUnreviewedUpdate(false);
    }
    setExtractResult(result);
    setHasGeneratedBrief(false);
    setBrief((prev) => ({
      ...prev,
      projectName: cleanName,
      rawMessage: result.original_message,
      briefText: '',
      checklist: [],
      questions: [],
    }));
  };

  const applyGeneratedBrief = (generated) => {
    setHasGeneratedBrief(true);
    setBrief((prev) => ({
      ...prev,
      briefText: generated.briefText,
      checklist: generated.checklist,
      questions: generated.questions,
    }));
  };

  const analyzeRequest = (projectName, rawMessage) => {
    const cleanName = projectName.trim() || 'New Client Project';
    const cleanMsg = rawMessage.trim() || SAMPLE_MESSAGE;
    setActiveProjectId(null);
    setActiveProjectVersion(0);
    setExtractResult(null);
    setHasGeneratedBrief(false);
    setHasUnreviewedUpdate(false);
    setBrief({
      ...INITIAL_BRIEF,
      projectName: cleanName,
      rawMessage: cleanMsg,
      briefText: `What we're making: ${cleanName}\nDeadline: May 15 (before graduation season).\nNot decided yet: Should the Menu page be a PDF or online ordering?`,
    });
  };

  const updateBriefText = (text) => {
    setBrief((prev) => ({ ...prev, briefText: text }));
  };

  const toggleChecklistItem = (id) => {
    setBrief((prev) => ({
      ...prev,
      checklist: prev.checklist.map((item) =>
        item.id === id ? { ...item, done: !item.done } : item
      ),
    }));
  };

  const updateChecklistItemText = (id, text) => {
    setBrief((prev) => ({
      ...prev,
      checklist: prev.checklist.map((item) =>
        item.id === id ? { ...item, text } : item
      ),
    }));
  };

  const addChecklistItem = (text) => {
    const cleanText = text.trim();
    if (!cleanText) return;
    setBrief((prev) => ({
      ...prev,
      checklist: [
        ...prev.checklist,
        { id: `c-${Date.now()}`, text: cleanText, done: false },
      ],
    }));
  };

  const deleteChecklistItem = (id) => {
    setBrief((prev) => ({
      ...prev,
      checklist: prev.checklist.filter((item) => item.id !== id),
    }));
  };

  const updateQuestion = (index, text) => {
    setBrief((prev) => ({
      ...prev,
      questions: prev.questions.map((q, idx) => (idx === index ? text : q)),
    }));
  };

  const addQuestion = (text) => {
    const cleanText = text.trim();
    if (!cleanText) return null;
    const nextQuestions = [...brief.questions, cleanText];
    setBrief((prev) => ({
      ...prev,
      questions: nextQuestions,
    }));
    return nextQuestions;
  };

  const deleteQuestion = (index) => {
    const nextQuestions = brief.questions.filter((_, idx) => idx !== index);
    setBrief((prev) => ({
      ...prev,
      questions: nextQuestions,
    }));
    return nextQuestions;
  };

  const saveQuestions = async (nextQuestions) => {
    if (!user?.id || !activeProjectId) {
      return { error: null };
    }
    const { error } = await updateProjectQuestions(activeProjectId, user.id, nextQuestions);
    if (error) {
      showToast(error.message || "We couldn't save your question. Try again.");
      return { error };
    }
    showToast('Question saved!');
    return { error: null };
  };

  const updateExtractItems = (nextItems) => {
    setExtractResult((prev) => (prev ? { ...prev, items: nextItems } : prev));
  };

  const approveBrief = async (options = {}) => {
    const intent = options.intent === 'draft' ? 'draft' : 'save';
    const itemsList = Array.isArray(extractResult?.items) ? extractResult.items : [];
    const unresolvedCount =
      typeof options.unresolvedCount === 'number'
        ? options.unresolvedCount
        : itemsList.filter((item) => !isConfirmedFact(item) && item.status !== 'answered').length;
    const hasExtraction = Boolean(extractResult);

    if (user?.id) {
      const originalMessage = extractResult?.original_message ?? brief.rawMessage ?? '';
      const itemsToSave = itemsList;
      const rejectedToSave = Array.isArray(extractResult?.rejected) ? extractResult.rejected : [];

      let previousItems = [];
      let previousVersion = activeProjectVersion;
      let previousMessage = '';
      if (activeProjectId) {
        const { data: prevData } = await getProjectById(activeProjectId, user.id);
        if (prevData) {
          previousItems = prevData.items ?? [];
          previousVersion = prevData.project?.version ?? activeProjectVersion;
          previousMessage = prevData.project?.original_message || '';
        }
      }

      const sameMessage = Boolean(activeProjectId) && isSameMessage(previousMessage, originalMessage);
      const detected =
        !sameMessage && activeProjectId && (previousItems.length > 0 || itemsToSave.length > 0)
          ? detectProjectChanges(
              previousItems,
              itemsToSave,
              originalMessage.includes('--- Update ---') ? '' : originalMessage
            )
          : [];
      const hasChanges = !sameMessage && detected.some((c) => c.changeType !== 'unchanged');
      const itemsToPersist = sameMessage ? previousItems : itemsToSave;
      const nextStatus = computeProjectStatus({
        hasExtraction,
        unresolvedCount,
        hasUnreviewedUpdate: hasUnreviewedUpdate || (intent === 'draft' && hasChanges),
        intent,
      });

      const { data: savedProject, error } = await saveProject({
        userId: user.id,
        projectId: activeProjectId,
        title: brief.projectName,
        status: nextStatus,
        summary: brief.briefText.split('\n')[0] || '',
        originalMessage,
        briefText: brief.briefText,
        checklist: brief.checklist,
        questions: brief.questions,
        rejectedItems: rejectedToSave,
        items: itemsToPersist,
        currentVersion: previousVersion,
        incrementVersion: !activeProjectId || hasChanges,
      });

      if (error) {
        showToast(error.message || "We couldn't save your project. Try again.");
        return { data: null, hasChanges: false, status: nextStatus, error };
      }

      if (activeProjectId && detected.length > 0) {
        const { data: savedChanges, error: changesError } = await saveProjectChanges({
          userId: user.id,
          projectId: savedProject.id,
          oldVersion: previousVersion,
          newVersion: savedProject.version ?? previousVersion + 1,
          detectedChanges: detected,
        });
        if (changesError) {
          showToast(changesError.message || "Project saved, but we couldn't save the changes list.");
          return { data: savedProject, hasChanges, status: nextStatus, error: changesError };
        }
        if (savedChanges) {
          setChanges(savedChanges);
        }
      }

      setActiveProjectId(savedProject.id);
      setActiveProjectVersion(savedProject.version ?? 1);
      if (intent === 'save' && unresolvedCount === 0) {
        setHasUnreviewedUpdate(false);
      }
      const card = mapProjectRowToCard(savedProject);
      setProjects((prev) => [card, ...prev.filter((p) => p.id !== card.id)]);
      if (intent === 'draft') {
        showToast('Saved as draft.');
      } else {
        showToast(
          hasChanges
            ? 'Saved! Check the new changes.'
            : 'Saved to My projects!'
        );
      }
      return { data: savedProject, hasChanges, status: nextStatus, error: null };
    }

    const nextStatus = computeProjectStatus({
      hasExtraction,
      unresolvedCount,
      hasUnreviewedUpdate,
      intent,
    });
    const { badgeLabel, icon, accent } = getBadgeForStatus(nextStatus);
    const updatedLabel = formatUpdatedAt(new Date().toISOString());

    setProjects((prev) => {
      const exists = prev.some(
        (p) => p.title.toLowerCase() === brief.projectName.toLowerCase()
      );
      if (exists) {
        return prev.map((p) =>
          p.title.toLowerCase() === brief.projectName.toLowerCase()
            ? {
                ...p,
                status: nextStatus,
                badgeLabel,
                icon,
                accent,
                updatedAt: updatedLabel,
                summary: brief.briefText.split('\n')[0] || p.summary,
              }
            : p
        );
      }
      return [
        {
          id: `proj-${Date.now()}`,
          title: brief.projectName,
          updatedAt: updatedLabel,
          summary: brief.briefText.split('\n')[0],
          status: nextStatus,
          badgeLabel,
          icon,
          accent,
        },
        ...prev,
      ];
    });
    if (intent === 'save' && unresolvedCount === 0) {
      setHasUnreviewedUpdate(false);
    }
    showToast(intent === 'draft' ? 'Saved as draft.' : 'Saved to My projects!');
    return { data: null, hasChanges: false, status: nextStatus, error: null };
  };

  const saveDraftBrief = async (options = {}) => {
    return approveBrief({ ...options, intent: 'draft' });
  };

  const loadProjectChanges = useCallback(async (projectId, projectTitle) => {
    if (!user?.id) {
      if (projectTitle) {
        setBrief((prev) => ({ ...prev, projectName: projectTitle }));
      }
      return { data: INITIAL_CHANGES, project: null, error: null };
    }

    let resolvedTitle = projectTitle;
    if (!resolvedTitle) {
      const { data: projectData, error: projectError } = await getProjectById(projectId, user.id);
      if (projectError) {
        setChanges([]);
        return { data: null, project: null, error: projectError };
      }
      resolvedTitle = projectData?.project?.title || '';
    }

    if (resolvedTitle) {
      setBrief((prev) => ({ ...prev, projectName: resolvedTitle }));
    }

    const { data, error } = await listProjectChanges(projectId, user.id);
    if (error) {
      setChanges([]);
      return { data: null, project: null, error };
    }
    setChanges(data);
    return { data, project: { id: projectId, title: resolvedTitle }, error: null };
  }, [user?.id]);

  const updateChangeStatus = async (id, status) => {
    const labelMap = {
      accepted: 'New version kept!',
      kept: 'Old version kept!',
      asked: 'Added to ask later!',
    };

    if (user?.id && typeof id === 'string' && !id.startsWith('chg-')) {
      const { error } = await updateProjectChangeStatus(id, user.id, status);
      if (error) {
        showToast(error.message || "We couldn't save your choice. Try again.");
        return { error };
      }
    }

    setChanges((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status } : c))
    );
    showToast(labelMap[status] || 'Updated');
    return { error: null };
  };

  return (
    <AppContext.Provider
      value={{
        user,
        authLoading,
        login,
        signup,
        logout,
        resetPassword,
        updatePassword,
        projects,
        projectsLoading,
        projectsError,
        activeProjectId,
        activeProjectVersion,
        refreshProjects,
        openProject,
        deleteProject,
        brief,
        extractResult,
        hasGeneratedBrief,
        hasUnreviewedUpdate,
        saveExtractResult,
        updateExtractItems,
        applyGeneratedBrief,
        analyzeRequest,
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
        changes,
        loadProjectChanges,
        updateChangeStatus,
        toast,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
