const CATEGORY_LABELS = {
  deliverable: "What you're making",
  pages: 'Number of pages',
  feature: 'Extra feature',
  constraint: 'Limits and style',
  date: 'Deadline',
  responsibility: 'Who does what',
  content: 'Text and images',
  definition_of_done: "How we'll know it's finished",
};

const CATEGORY_PRIORITY = {
  deliverable: 0,
  pages: 1,
  feature: 2,
  date: 3,
  content: 4,
  responsibility: 5,
  constraint: 6,
  definition_of_done: 7,
};

const STATUS_PRIORITY = {
  missing: 0,
  unclear: 1,
  confirmed: 2,
};

const MISSING_QUESTIONS = {
  deliverable: 'What exact thing do you want us to build?',
  pages: 'Which pages do you want on the site?',
  feature: 'What extra features do you need?',
  date: 'When do you want this finished?',
  content: 'What text or photos will you send us, and when?',
  responsibility: 'Who is doing what on your side and ours?',
  constraint: 'Do you have a style, budget, or other limit we should know?',
  definition_of_done: 'How will we know when the project is finished?',
};

const TIMELINE_WORDS = ['quickly', 'asap', 'soon', 'urgent', 'immediately', 'fast', 'later'];

const COMMON_STYLE_WORDS = new Set([
  'modern',
  'simple',
  'clean',
  'minimal',
  'minimalist',
  'bold',
  'warm',
  'dark',
  'light',
  'classic',
  'professional',
  'friendly',
  'fresh',
  'sleek',
  'elegant',
  'colorful',
  'bright',
  'calm',
  'playful',
  'sharp',
  'premium',
]);

export function isConfirmedFact(item) {
  return item?.status === 'confirmed' && !(item?.warning && String(item.warning).trim());
}

export function isAnsweredItem(item) {
  return item?.status === 'answered';
}

export const DEFAULT_SUGGESTED_ANSWER = 'To be confirmed with the client.';

function cleanOptionPhrase(raw) {
  let text = String(raw || '').trim();
  text = text.replace(/^[("'“‘]+|[)"'”’.,;!?]+$/g, '').trim();
  text = text.replace(/^(?:just\s+|only\s+|maybe\s+|perhaps\s+)/i, '').trim();
  text = text.replace(/^(?:a|an|the)\s+/i, '').trim();
  text = text.replace(/\s+(?:yet|for now|maybe)$/i, '').trim();
  if (!text || text.length > 50) return '';
  if (/\b(?:not sure|unsure|don't know|dont know|tbd|undecided|to be confirmed)\b/i.test(text)) {
    return '';
  }
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function suggestAnswer(item) {
  if (!item || item.status === 'missing') {
    return DEFAULT_SUGGESTED_ANSWER;
  }

  const quote = String(item.quote || '').trim();
  const text = String(item.text || '').trim();

  if (quote) {
    const decisionMatch = quote.match(
      /\b(?:if|whether)\s+(?:we\s+|to\s+)?(?:need|want|should\s+(?:use|have|add|build)|use|have)\s+([^.;!?]+?)\s+or\s+([^.;!?]+)/i
    );
    if (decisionMatch) {
      const option = cleanOptionPhrase(decisionMatch[1]);
      if (option) return option;
    }

    const eitherMatch = quote.match(/\beither\s+([^,.;!?]+?)\s+or\s+([^,.;!?]+)/i);
    if (eitherMatch) {
      const option = cleanOptionPhrase(eitherMatch[1]);
      if (option) return option;
    }
  }

  if (text && text.toLowerCase() !== 'to be confirmed') {
    const textChoiceMatch = text.match(/^([^,.;:!?]+?)\s+or\s+([^,.;:!?]+)$/i);
    if (textChoiceMatch) {
      const option = cleanOptionPhrase(textChoiceMatch[1]);
      if (option) return option;
    }
  }

  return DEFAULT_SUGGESTED_ANSWER;
}

export function formatCategoryLabel(category) {
  if (CATEGORY_LABELS[category]) return CATEGORY_LABELS[category];
  const text = String(category || 'detail').replace(/_/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}

export function formatItemDisplayText(item) {
  const text = String(item?.text || '').trim();
  const lower = text.toLowerCase();
  if (lower.endsWith(' timeline constraint')) {
    const word = text.slice(0, text.length - ' timeline constraint'.length).trim().toLowerCase();
    if (word) return `Deadline: ${word}`;
  }
  return text;
}

function sortPendingItems(items) {
  return [...items].sort((a, b) => {
    const catDiff = (CATEGORY_PRIORITY[a.category] ?? 99) - (CATEGORY_PRIORITY[b.category] ?? 99);
    if (catDiff !== 0) return catDiff;
    return (STATUS_PRIORITY[a.status] ?? 99) - (STATUS_PRIORITY[b.status] ?? 99);
  });
}

export function generateChecklist(items = []) {
  if (!Array.isArray(items)) return [];

  const facts = items.filter((item) => isConfirmedFact(item));
  const answered = items.filter((item) => isAnsweredItem(item));
  const pending = sortPendingItems(
    items.filter((item) => !isConfirmedFact(item) && !isAnsweredItem(item))
  );

  const list = [];
  let index = 1;

  facts.forEach((item) => {
    const label = formatCategoryLabel(item.category);
    list.push({
      id: `c${index}`,
      text: `${label}: ${formatItemDisplayText(item)}`,
      done: false,
    });
    index += 1;
  });

  answered.forEach((item) => {
    const label = formatCategoryLabel(item.category);
    const answerText = String(item.answer || item.text || '').trim();
    list.push({
      id: `c${index}`,
      text: `${label}: ${answerText}`,
      done: false,
    });
    index += 1;
  });

  pending.forEach((item) => {
    const label = formatCategoryLabel(item.category);
    const text =
      item.status === 'missing'
        ? `Ask about ${label.toLowerCase()}`
        : `Check ${label.toLowerCase()}: ${formatItemDisplayText(item)}`;
    list.push({
      id: `c${index}`,
      text,
      done: false,
    });
    index += 1;
  });

  return list;
}

export function generateQuestions(items = []) {
  if (!Array.isArray(items)) return [];

  const pending = sortPendingItems(
    items.filter((item) => !isConfirmedFact(item) && !isAnsweredItem(item))
  );
  const questions = [];

  pending.forEach((item) => {
    let question;
    if (item.status === 'missing') {
      question =
        MISSING_QUESTIONS[item.category] ||
        `Can you tell us more about ${formatCategoryLabel(item.category).toLowerCase()}?`;
    } else {
      const displayText = formatItemDisplayText(item);
      const quote = String(item.quote || '').trim();
      const quoteLower = quote.toLowerCase();
      const textLower = displayText.toLowerCase();
      const warning = String(item.warning || '').trim();

      if (warning) {
        question = quote
          ? `You wrote '${quote}'. Should we include this: ${displayText}?`
          : `Should we include this: ${displayText}?`;
      } else {
        const timelineWord = TIMELINE_WORDS.find(
          (word) => quoteLower.split(/\s+/).includes(word) || textLower === `deadline: ${word}`
        );
        if (timelineWord) {
          question = `When you say '${timelineWord}', what date do you need it by?`;
        } else {
          const quoteWords = quote ? quote.split(/\s+/) : [];
          if (quoteWords.length === 1) {
            const singleWord = quoteWords[0].replace(/^[.,!?;:"']+|[.,!?;:"']+$/g, '');
            const lowerWord = singleWord.toLowerCase();
            if (COMMON_STYLE_WORDS.has(lowerWord)) {
              question = `When you say '${singleWord}', what style do you picture?`;
            } else if (singleWord && (item.category === 'constraint' || textLower.endsWith(' style'))) {
              question = `You wrote '${singleWord}'. What did you mean?`;
            } else if (quote) {
              question = `You wrote '${quote}'. Can you tell us a bit more?`;
            } else {
              question = `Can you tell us what you mean by '${displayText}'?`;
            }
          } else if (quote) {
            question = `You wrote '${quote}'. Can you tell us a bit more?`;
          } else {
            question = `Can you tell us what you mean by '${displayText}'?`;
          }
        }
      }
    }

    if (!questions.includes(question)) {
      questions.push(question);
    }
  });

  return questions;
}
