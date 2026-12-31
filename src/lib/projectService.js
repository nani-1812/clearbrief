import { supabase } from './supabaseClient';
import { formatCategoryLabel } from './briefGenerator';

export function formatUpdatedAt(isoString) {
  const date = isoString ? new Date(isoString) : new Date();
  if (Number.isNaN(date.getTime())) return 'Updated just now';
  const datePart = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const timePart = date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
  return `Updated ${datePart}, ${timePart}`;
}

export function computeProjectStatus({
  hasExtraction = false,
  unresolvedCount = 0,
  hasUnreviewedUpdate = false,
  intent = 'save',
} = {}) {
  if (!hasExtraction) return 'draft';
  if (hasUnreviewedUpdate || unresolvedCount > 0) return 'changes';
  if (intent === 'draft') return 'draft';
  return 'approved';
}

export function getBadgeForStatus(status) {
  if (status === 'changes') return { badgeLabel: 'Needs check', icon: 'description', accent: 'orange' };
  if (status === 'draft') return { badgeLabel: 'Draft', icon: 'edit_note', accent: 'navy' };
  return { badgeLabel: 'Saved', icon: 'check_box', accent: 'navy' };
}

export function mapProjectRowToCard(row) {
  const { badgeLabel, icon, accent } = getBadgeForStatus(row.status);
  return {
    id: row.id,
    title: row.title,
    status: row.status,
    summary: row.summary || (row.brief_text ? row.brief_text.split('\n')[0] : ''),
    updatedAt: formatUpdatedAt(row.updated_at),
    version: row.version ?? 1,
    badgeLabel,
    icon,
    accent,
  };
}

export async function listProjects(userId) {
  const { data, error } = await supabase
    .from('projects')
    .select('id, title, status, summary, brief_text, version, created_at, updated_at')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });

  if (error) return { data: null, error };
  return { data: (data ?? []).map(mapProjectRowToCard), error: null };
}

export async function getProjectById(projectId, userId) {
  const { data: project, error: projectError } = await supabase
    .from('projects')
    .select('*')
    .eq('id', projectId)
    .eq('user_id', userId)
    .single();

  if (projectError) return { data: null, error: projectError };

  const { data: items, error: itemsError } = await supabase
    .from('project_items')
    .select('id, category, text, status, quote, answer, warning, sort_order')
    .eq('project_id', projectId)
    .eq('user_id', userId)
    .order('sort_order', { ascending: true });

  let rawItems = items;
  if (itemsError && String(itemsError.message || '').toLowerCase().includes('answer')) {
    const fallback = await supabase
      .from('project_items')
      .select('id, category, text, status, quote, warning, sort_order')
      .eq('project_id', projectId)
      .eq('user_id', userId)
      .order('sort_order', { ascending: true });
    if (fallback.error) return { data: null, error: fallback.error };
    rawItems = fallback.data ?? [];
  } else if (itemsError) {
    return { data: null, error: itemsError };
  }

  const normalizedItems = (rawItems ?? []).map((item) => {
    const quote = item.quote ?? '';
    if (item.status === 'confirmed' && !String(quote).trim()) {
      const answerText = String(item.answer || item.text || '').trim();
      return {
        ...item,
        status: 'answered',
        answer: answerText,
        text: answerText,
        quote: '',
        warning: null,
      };
    }
    if (item.status === 'answered') {
      const answerText = String(item.answer || item.text || '').trim();
      return {
        ...item,
        answer: answerText,
        text: answerText,
        quote: '',
        warning: null,
      };
    }
    return {
      ...item,
      quote,
      answer: item.answer ?? null,
    };
  });

  return {
    data: {
      project,
      items: normalizedItems,
    },
    error: null,
  };
}

export async function saveProject({
  userId,
  projectId = null,
  title,
  status = 'approved',
  summary = '',
  originalMessage = '',
  briefText = '',
  checklist = [],
  questions = [],
  rejectedItems = [],
  items = [],
  currentVersion = 0,
  incrementVersion = true,
}) {
  const nextSummary = summary || (briefText ? briefText.split('\n')[0] : '');

  let savedProject;

  if (projectId) {
    const nextVersion = incrementVersion ? currentVersion + 1 : currentVersion;
    const { data, error } = await supabase
      .from('projects')
      .update({
        title,
        status,
        summary: nextSummary,
        original_message: originalMessage,
        brief_text: briefText,
        checklist,
        questions,
        rejected_items: rejectedItems,
        version: nextVersion,
      })
      .eq('id', projectId)
      .eq('user_id', userId)
      .select('*')
      .single();

    if (error) return { data: null, error };
    savedProject = data;

    // Replace items for the updated version so classifications stay in sync
    const { error: deleteItemsError } = await supabase
      .from('project_items')
      .delete()
      .eq('project_id', savedProject.id)
      .eq('user_id', userId);

    if (deleteItemsError) return { data: null, error: deleteItemsError };
  } else {
    const { data, error } = await supabase
      .from('projects')
      .insert({
        user_id: userId,
        title,
        status,
        summary: nextSummary,
        original_message: originalMessage,
        brief_text: briefText,
        checklist,
        questions,
        rejected_items: rejectedItems,
        version: 1,
      })
      .select('*')
      .single();

    if (error) return { data: null, error };
    savedProject = data;
  }

  if (Array.isArray(items) && items.length > 0) {
    const itemRows = items.map((item, idx) => ({
      project_id: savedProject.id,
      user_id: userId,
      category: item.category,
      text: item.status === 'answered' ? (item.answer || item.text || '') : item.text,
      status: item.status,
      quote: item.status === 'answered' ? '' : (item.quote ?? ''),
      answer: item.status === 'answered' ? (item.answer || item.text || '') : null,
      warning: item.warning ?? null,
      sort_order: idx,
    }));

    const { error: insertItemsError } = await supabase
      .from('project_items')
      .insert(itemRows);

    if (insertItemsError && String(insertItemsError.message || '').toLowerCase().includes('answer')) {
      const fallbackRows = itemRows.map(({ answer: _answer, ...rest }) => rest);
      const fallbackInsert = await supabase.from('project_items').insert(fallbackRows);
      if (fallbackInsert.error) return { data: null, error: fallbackInsert.error };
    } else if (insertItemsError) {
      return { data: null, error: insertItemsError };
    }
  }

  return { data: savedProject, error: null };
}

export async function updateProjectQuestions(projectId, userId, questions) {
  const { data, error } = await supabase
    .from('projects')
    .update({ questions })
    .eq('id', projectId)
    .eq('user_id', userId)
    .select('id, questions')
    .single();

  if (error) return { data: null, error };
  return { data, error: null };
}

export async function deleteProjectById(projectId, userId) {
  const { error } = await supabase
    .from('projects')
    .delete()
    .eq('id', projectId)
    .eq('user_id', userId);

  return { error };
}

function formatCategoryTitle(category) {
  return formatCategoryLabel(category || 'detail');
}

export function mapChangeRowToCard(row) {
  const accent =
    row.change_type === 'modified' || row.change_type === 'added' || row.change_type === 'removed'
      ? 'orange'
      : 'navy';
  return {
    id: row.id,
    projectId: row.project_id,
    title: formatCategoryTitle(row.category),
    category: row.category,
    changeType: row.change_type,
    oldValue: row.old_value || '',
    newValue: row.new_value || '',
    oldStatus: row.old_status,
    newStatus: row.new_status,
    quote: row.quote ? `"${row.quote}"` : '',
    oldVersion: row.old_version,
    newVersion: row.new_version,
    status: row.status,
    accent,
  };
}

export async function saveProjectChanges({
  userId,
  projectId,
  oldVersion,
  newVersion,
  detectedChanges = [],
}) {
  if (!Array.isArray(detectedChanges) || detectedChanges.length === 0) {
    return { data: [], error: null };
  }

  const rows = detectedChanges.map((chg) => ({
    project_id: projectId,
    user_id: userId,
    change_type: chg.changeType,
    category: chg.category,
    old_value: chg.oldValue ?? '',
    new_value: chg.newValue ?? '',
    old_status: chg.oldStatus ?? null,
    new_status: chg.newStatus ?? null,
    quote: chg.quote ?? '',
    old_version: oldVersion,
    new_version: newVersion,
    status: chg.changeType === 'unchanged' ? 'kept' : 'pending',
  }));

  const { data, error } = await supabase
    .from('project_changes')
    .insert(rows)
    .select('*');

  if (error) return { data: null, error };
  return { data: (data ?? []).map(mapChangeRowToCard), error: null };
}

export async function listProjectChanges(projectId, userId) {
  const { data, error } = await supabase
    .from('project_changes')
    .select('*')
    .eq('project_id', projectId)
    .eq('user_id', userId)
    .order('new_version', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) return { data: null, error };

  const rows = data ?? [];
  if (rows.length === 0) return { data: [], error: null };

  const latestVersion = rows[0].new_version;
  const visibleRows = rows.filter(
    (row) => row.new_version === latestVersion && row.change_type !== 'unchanged'
  );

  return { data: visibleRows.map(mapChangeRowToCard), error: null };
}

export async function updateProjectChangeStatus(changeId, userId, status) {
  const { data, error } = await supabase
    .from('project_changes')
    .update({ status })
    .eq('id', changeId)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error) return { data: null, error };
  return { data: mapChangeRowToCard(data), error: null };
}
