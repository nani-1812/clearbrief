function normalize(text) {
  return String(text || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function isSameMessage(a, b) {
  return normalize(a) === normalize(b);
}

function shouldIgnoreItem(item) {
  return (
    item?.status === 'missing' ||
    normalize(item?.text) === 'to be confirmed'
  );
}

/**
 * Compare previously saved project items against newly submitted items.
 * Returns a list of change records with type:
 * 'added' | 'removed' | 'modified' | 'unchanged'
 */
export function detectProjectChanges(oldItems = [], newItems = [], newMessage = '') {
  const results = [];
  const usedNewIndices = new Set();
  const normalizedNewMessage = normalize(newMessage);

  const oldPool = oldItems
    .filter((item) => !shouldIgnoreItem(item))
    .map((item, idx) => ({ item, idx }));
  const newPool = newItems
    .filter((item) => !shouldIgnoreItem(item))
    .map((item, idx) => ({ item, idx }));

  // 1. Match by exact (category + normalized text) or by same non-empty quote
  const remainingOld = [];
  for (const oldEntry of oldPool) {
    const oldQuote = normalize(oldEntry.item.quote);
    const match = newPool.find(
      (n) =>
        !usedNewIndices.has(n.idx) &&
        ((n.item.category === oldEntry.item.category &&
          normalize(n.item.text) === normalize(oldEntry.item.text)) ||
          (oldQuote && normalize(n.item.quote) === oldQuote))
    );

    if (match) {
      usedNewIndices.add(match.idx);
      const statusChanged = oldEntry.item.status !== match.item.status;
      results.push({
        changeType: statusChanged ? 'modified' : 'unchanged',
        category: match.item.category,
        oldValue: oldEntry.item.text,
        newValue: match.item.text,
        oldStatus: oldEntry.item.status,
        newStatus: match.item.status,
        quote: match.item.quote || oldEntry.item.quote || '',
      });
    } else {
      remainingOld.push(oldEntry);
    }
  }

  // 2. Remaining old items: keep unchanged if quote still exists in newMessage, else mark removed
  for (const oldEntry of remainingOld) {
    const oldQuote = normalize(oldEntry.item.quote);
    const quoteStillInMessage =
      Boolean(oldQuote) &&
      Boolean(normalizedNewMessage) &&
      normalizedNewMessage.includes(oldQuote);

    if (quoteStillInMessage) {
      results.push({
        changeType: 'unchanged',
        category: oldEntry.item.category,
        oldValue: oldEntry.item.text,
        newValue: oldEntry.item.text,
        oldStatus: oldEntry.item.status,
        newStatus: oldEntry.item.status,
        quote: oldEntry.item.quote || '',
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
