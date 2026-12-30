function normalize(text) {
  return String(text || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

/**
 * Compare previously saved project items against newly submitted items.
 * Returns a list of change records with type:
 * 'added' | 'removed' | 'modified' | 'unchanged'
 */
export function detectProjectChanges(oldItems = [], newItems = []) {
  const results = [];
  const usedNewIndices = new Set();

  // Group unmatched new items by category for modification matching
  const oldPool = oldItems.map((item, idx) => ({ item, idx }));
  const newPool = newItems.map((item, idx) => ({ item, idx }));

  // 1. Exact matches (same category + normalized text)
  const remainingOld = [];
  for (const oldEntry of oldPool) {
    const exactMatch = newPool.find(
      (n) =>
        !usedNewIndices.has(n.idx) &&
        n.item.category === oldEntry.item.category &&
        normalize(n.item.text) === normalize(oldEntry.item.text)
    );

    if (exactMatch) {
      usedNewIndices.add(exactMatch.idx);
      const statusChanged = oldEntry.item.status !== exactMatch.item.status;
      results.push({
        changeType: statusChanged ? 'modified' : 'unchanged',
        category: exactMatch.item.category,
        oldValue: oldEntry.item.text,
        newValue: exactMatch.item.text,
        oldStatus: oldEntry.item.status,
        newStatus: exactMatch.item.status,
        quote: exactMatch.item.quote || oldEntry.item.quote || '',
      });
    } else {
      remainingOld.push(oldEntry);
    }
  }

  // 2. Same-category modifications (pair remaining old with remaining new in same category)
  for (const oldEntry of remainingOld) {
    const sameCatMatch = newPool.find(
      (n) =>
        !usedNewIndices.has(n.idx) &&
        n.item.category === oldEntry.item.category
    );

    if (sameCatMatch) {
      usedNewIndices.add(sameCatMatch.idx);
      results.push({
        changeType: 'modified',
        category: oldEntry.item.category,
        oldValue: oldEntry.item.text,
        newValue: sameCatMatch.item.text,
        oldStatus: oldEntry.item.status,
        newStatus: sameCatMatch.item.status,
        quote: sameCatMatch.item.quote || '',
      });
    } else {
      results.push({
        changeType: 'removed',
        category: oldEntry.item.category,
        oldValue: oldEntry.item.text,
        newValue: '',
        oldStatus: oldEntry.item.status,
        newStatus: null,
        quote: oldEntry.item.quote || '',
      });
    }
  }

  // 3. Remaining new items are added requirements
  for (const newEntry of newPool) {
    if (!usedNewIndices.has(newEntry.idx)) {
      results.push({
        changeType: 'added',
        category: newEntry.item.category,
        oldValue: '',
        newValue: newEntry.item.text,
        oldStatus: null,
        newStatus: newEntry.item.status,
        quote: newEntry.item.quote || '',
      });
    }
  }

  return results;
}
