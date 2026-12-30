const CHECKLIST_CATEGORIES = new Set(['deliverable', 'pages', 'feature', 'content']);

function formatCategoryLabel(category) {
  return String(category || 'detail')
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function generateChecklist(items = []) {
  if (!Array.isArray(items)) return [];

  return items
    .filter((item) => {
      if (item?.status !== 'confirmed') return false;
      if (!CHECKLIST_CATEGORIES.has(item.category)) return false;
      const text = String(item.text || '').trim();
      if (!text || text.startsWith('No ') || text.toLowerCase().replace(/\.$/, '').endsWith('not needed')) return false;
      return true;
    })
    .map((item, idx) => ({
      id: `item-${item.category}-${idx}`,
      text: String(item.text).trim(),
      done: false,
    }));
}

export function generateQuestions(items = []) {
  if (!Array.isArray(items)) return [];

  return items
    .filter((item) => item?.status === 'unclear' || item?.status === 'missing')
    .map((item) => {
      const label = formatCategoryLabel(item.category);
      if (item.status === 'missing') {
        return `Can you provide details for ${label.toLowerCase()}?`;
      }
      const text = String(item.text || '').trim().replace(/\.$/, '');
      return `Can you clarify ${label.toLowerCase()}: ${text}?`;
    });
}
