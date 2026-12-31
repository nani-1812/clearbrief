import { getApiBaseUrl } from './extractApi';

function formatErrorDetail(detail) {
  if (!detail) return null;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    const messages = detail
      .map((entry) => entry?.msg)
      .filter((msg) => typeof msg === 'string' && msg.trim().length > 0);
    if (messages.length > 0) return messages.join(' ');
  }
  return null;
}

export async function generateBrief(projectName, items) {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new Error(
      'We cannot connect right now. Please try again later or ask your team for help.'
    );
  }

  let response;
  try {
    response = await fetch(`${baseUrl}/brief`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        project_name: projectName || '',
        items,
      }),
    });
  } catch {
    throw new Error(
      "We couldn't reach our helper server. Make sure it's running and try again."
    );
  }

  if (!response.ok) {
    let errorMessage = "We couldn't build your brief right now. Try again in a moment.";
    try {
      const payload = await response.json();
      const formatted = formatErrorDetail(payload?.detail);
      if (formatted) {
        errorMessage = formatted;
      }
    } catch {
      errorMessage = "We couldn't build your brief right now. Try again in a moment.";
    }
    throw new Error(errorMessage);
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error('Something went wrong on our side. Please try again.');
  }

  if (
    !data ||
    typeof data.brief_text !== 'string' ||
    !Array.isArray(data.checklist) ||
    !Array.isArray(data.questions)
  ) {
    throw new Error('Something went wrong while building your brief. Please try again.');
  }

  return {
    briefText: data.brief_text,
    checklist: data.checklist.map((item, idx) => ({
      id: typeof item?.id === 'string' && item.id.trim() ? item.id : `c${idx + 1}`,
      text: typeof item?.text === 'string' ? item.text : '',
      done: Boolean(item?.done),
    })),
    questions: data.questions.map((q) => (typeof q === 'string' ? q : String(q))),
  };
}
