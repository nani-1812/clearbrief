import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import {
  deleteProjectById,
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
import { generateChecklist, generateQuestions } from '../lib/briefGenerator';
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
  const [changes, setChanges] = useState(INITIAL_CHANGES);
  const [toast, setToast] = useState(null);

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
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2600);
  };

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
      setProjectsError(error.message || 'Could not load your saved projects.');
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
    showToast(`Signed in as ${data.user?.email ?? email}`);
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
      showToast(`Account created for ${data.user?.email ?? email}`);
    } else {
      showToast('Check your email to confirm your account.');
    }
    return { data, error: null };
  };

  const logout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      showToast(error.message || 'Could not sign out');
      return { error };
    }
    setUser(null);
    showToast('Signed out');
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
    if (user?.id) {
      const { error } = await deleteProjectById(id, user.id);
      if (error) {
        showToast(error.message || 'Could not delete project');
        return { error };
      }
      if (activeProjectId === id) {
        setActiveProjectId(null);
        setActiveProjectVersion(0);
      }
    }
    setProjects((prev) => prev.filter((p) => p.id !== id));
    showToast('Project deleted');
    return { error: null };
  };

  const openProject = async (projectId) => {
    if (!user?.id) {
      return { data: null, error: new Error('You must be signed in to open a saved project.') };
    }

    const { data, error } = await getProjectById(projectId, user.id);
    if (error) {
      showToast(error.message || 'Could not load project');
      return { data: null, error };
    }

    const { project, items } = data;
    const savedChecklist = Array.isArray(project.checklist) ? project.checklist : [];
    const savedQuestions = Array.isArray(project.questions) ? project.questions : [];
    setActiveProjectId(project.id);
    setActiveProjectVersion(project.version ?? 1);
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
        warning: item.warning ?? null,
      })),
      rejected: Array.isArray(project.rejected_items) ? project.rejected_items : [],
    });

    return { data, error: null };
  };

  const buildBriefFromExtraction = (projectName, result) => {
    const items = Array.isArray(result?.items) ? result.items : [];
    const confirmed = items.filter((i) => i.status === 'confirmed');
    const unclear = items.filter((i) => i.status === 'unclear');
    const missing = items.filter((i) => i.status === 'missing');

    const lines = [`Project: ${projectName}`];
    if (confirmed.length > 0) {
      lines.push(`Confirmed: ${confirmed.map((i) => i.text).join('; ')}`);
    }
    if (unclear.length > 0) {
      lines.push(`Unclear: ${unclear.map((i) => i.text).join('; ')}`);
    }
    if (missing.length > 0) {
      lines.push(`Missing: ${missing.map((i) => i.category).join(', ')} (to be confirmed)`);
    }
    return lines.join('\n');
  };

  const saveExtractResult = (projectName, result, options = {}) => {
    const cleanName = projectName.trim() || 'New Client Project';
    if (options.preserveActiveProject && options.projectId) {
      setActiveProjectId(options.projectId);
      if (typeof options.currentVersion === 'number') {
        setActiveProjectVersion(options.currentVersion);
      }
    } else if (!options.preserveActiveProject) {
      setActiveProjectId(null);
      setActiveProjectVersion(0);
    }
    setExtractResult(result);
    setBrief((prev) => ({
      ...prev,
      projectName: cleanName,
      rawMessage: result.original_message,
      briefText: buildBriefFromExtraction(cleanName, result),
      checklist: generateChecklist(result?.items),
      questions: generateQuestions(result?.items),
    }));
  };

  const analyzeRequest = (projectName, rawMessage) => {
    const cleanName = projectName.trim() || 'New Client Project';
    const cleanMsg = rawMessage.trim() || SAMPLE_MESSAGE;
    setActiveProjectId(null);
    setActiveProjectVersion(0);
    setExtractResult(null);
    setBrief({
      ...INITIAL_BRIEF,
      projectName: cleanName,
      rawMessage: cleanMsg,
      briefText: `Goal: ${cleanName} — structured from client message.\nTarget Launch: May 15 (ahead of graduation season).\nOpen Scope: Confirm whether Menu uses a downloadable PDF or online ordering.`,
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

  const updateQuestion = (index, text) => {
    setBrief((prev) => ({
      ...prev,
      questions: prev.questions.map((q, idx) => (idx === index ? text : q)),
    }));
  };

  const saveQuestions = async (nextQuestions) => {
    if (!user?.id || !activeProjectId) {
      return { error: null };
    }
    const { error } = await updateProjectQuestions(activeProjectId, user.id, nextQuestions);
    if (error) {
      showToast(error.message || 'Could not save client questions');
      return { error };
    }
    showToast('Question saved');
    return { error: null };
  };

  const approveBrief = async () => {
    if (user?.id) {
      const originalMessage = extractResult?.original_message ?? brief.rawMessage ?? '';
      const itemsToSave = Array.isArray(extractResult?.items) ? extractResult.items : [];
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

      const { data: savedProject, error } = await saveProject({
        userId: user.id,
        projectId: activeProjectId,
        title: brief.projectName,
        status: hasChanges ? 'changes' : 'approved',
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
        showToast(error.message || 'Could not save project');
        return { data: null, hasChanges: false, error };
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
          showToast(changesError.message || 'Project saved, but could not persist scope changes');
          return { data: savedProject, hasChanges, error: changesError };
        }
        if (savedChanges) {
          setChanges(savedChanges);
        }
      }

      setActiveProjectId(savedProject.id);
      setActiveProjectVersion(savedProject.version ?? 1);
      const card = mapProjectRowToCard(savedProject);
      setProjects((prev) => [card, ...prev.filter((p) => p.id !== card.id)]);
      showToast(
        hasChanges
          ? 'Project updated — scope changes saved'
          : 'Brief approved and saved to Projects'
      );
      return { data: savedProject, hasChanges, error: null };
    }

    setProjects((prev) => {
      const exists = prev.some(
        (p) => p.title.toLowerCase() === brief.projectName.toLowerCase()
      );
      if (exists) {
        return prev.map((p) =>
          p.title.toLowerCase() === brief.projectName.toLowerCase()
            ? { ...p, status: 'approved', badgeLabel: 'Approved', updatedAt: 'Updated just now' }
            : p
        );
      }
      return [
        {
          id: `proj-${Date.now()}`,
          title: brief.projectName,
          updatedAt: 'Updated just now',
          summary: brief.briefText.split('\n')[0],
          status: 'approved',
          badgeLabel: 'Approved',
          icon: 'check_box',
          accent: 'navy',
        },
        ...prev,
      ];
    });
    showToast('Brief approved and saved to Projects');
    return { data: null, error: null };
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
      accepted: 'Change accepted',
      kept: 'Kept old value',
      asked: 'Follow-up question queued for client',
    };

    if (user?.id && typeof id === 'string' && !id.startsWith('chg-')) {
      const { error } = await updateProjectChangeStatus(id, user.id, status);
      if (error) {
        showToast(error.message || 'Could not update change status');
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
        saveExtractResult,
        analyzeRequest,
        updateBriefText,
        toggleChecklistItem,
        updateQuestion,
        saveQuestions,
        approveBrief,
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
