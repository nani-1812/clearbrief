import React, { createContext, useContext, useState } from 'react';
import {
  INITIAL_BRIEF,
  INITIAL_CHANGES,
  INITIAL_PROJECTS,
  SAMPLE_MESSAGE,
} from '../data/mockData';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [projects, setProjects] = useState(INITIAL_PROJECTS);
  const [brief, setBrief] = useState(INITIAL_BRIEF);
  const [extractResult, setExtractResult] = useState(null);
  const [changes, setChanges] = useState(INITIAL_CHANGES);
  const [toast, setToast] = useState(null);

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2600);
  };

  const login = (email) => {
    setUser({ email: email || 'maya@clearbrief.studio' });
    showToast(`Signed in as ${email || 'maya@clearbrief.studio'}`);
  };

  const signup = (email) => {
    setUser({ email: email || 'maya@clearbrief.studio' });
    showToast(`Account created for ${email || 'maya@clearbrief.studio'}`);
  };

  const logout = () => {
    setUser(null);
    showToast('Signed out');
  };

  const deleteProject = (id) => {
    setProjects((prev) => prev.filter((p) => p.id !== id));
    showToast('Project deleted');
  };

  const saveExtractResult = (projectName, result) => {
    const cleanName = projectName.trim() || 'New Client Project';
    setExtractResult(result);
    setBrief((prev) => ({
      ...prev,
      projectName: cleanName,
      rawMessage: result.original_message,
    }));
  };

  const analyzeRequest = (projectName, rawMessage) => {
    const cleanName = projectName.trim() || 'New Client Project';
    const cleanMsg = rawMessage.trim() || SAMPLE_MESSAGE;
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

  const approveBrief = () => {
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
  };

  const updateChangeStatus = (id, status) => {
    setChanges((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status } : c))
    );
    const labelMap = {
      accepted: 'Change accepted',
      kept: 'Kept old value',
      asked: 'Follow-up question queued for client',
    };
    showToast(labelMap[status] || 'Updated');
  };

  return (
    <AppContext.Provider
      value={{
        user,
        login,
        signup,
        logout,
        projects,
        deleteProject,
        brief,
        extractResult,
        saveExtractResult,
        analyzeRequest,
        updateBriefText,
        toggleChecklistItem,
        approveBrief,
        changes,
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
