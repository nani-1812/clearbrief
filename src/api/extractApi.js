export const MAX_MESSAGE_LENGTH = 5000;

export function getApiBaseUrl() {
  const configured = import.meta.env.VITE_API_BASE_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  if (import.meta.env.DEV) {
    return 'http://localhost:8000';
  }
  return null;
}

const FRIENDLY_COMPARE_ERROR =
  'We could not fully check the update. Your saved project has not changed. Try again, or edit the new message and check it again.';

function formatErrorDetail(detail) {
  if (!detail) return null;
  if (typeof detail === 'string') {
    const cleaned = detail.replace(/^Value error,\s*/i, '').trim();
    return cleaned || null;
  }
  if (Array.isArray(detail)) {
    const unique = [];
    detail.forEach((entry) => {
      const raw = typeof entry?.msg === 'string' ? entry.msg : '';
      const cleaned = raw.replace(/^Value error,\s*/i, '').trim();
      if (cleaned && !unique.includes(cleaned)) {
        unique.push(cleaned);
      }
    });
    if (unique.length > 0) return unique.join(' ');
  }
  return null;
}

export async function extractRequest(message) {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new Error(
      'We cannot connect right now. Please try again later or ask your team for help.'
    );
  }

  let response;
  try {
    response = await fetch(`${baseUrl}/extract`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ message }),
    });
  } catch {
    throw new Error(
      "We couldn't reach our helper server. Make sure it's running and try again."
    );
  }

  if (!response.ok) {
    let errorMessage = "We couldn't read that. Try pasting the message again.";
    try {
      const payload = await response.json();
      const formatted = formatErrorDetail(payload?.detail);
      if (formatted) {
        errorMessage = formatted;
      }
    } catch {
      errorMessage = "We couldn't read that. Try pasting the message again.";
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
    typeof data.original_message !== 'string' ||
    !Array.isArray(data.items) ||
    !Array.isArray(data.rejected)
  ) {
    throw new Error('Something went wrong while reading your message. Please try again.');
  }

  return data;
}

export async function compareRequest(savedItems, newMessage) {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new Error(
      'We cannot connect right now. Please try again later or ask your team for help.'
    );
  }

  let response;
  try {
    response = await fetch(`${baseUrl}/compare`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        saved_items: savedItems,
        new_message: newMessage,
      }),
    });
  } catch {
    throw new Error(
      "We couldn't reach our helper server. Make sure it's running and try again."
    );
  }

  if (!response.ok) {
    let errorMessage = FRIENDLY_COMPARE_ERROR;
    try {
      const payload = await response.json();
      const formatted = formatErrorDetail(payload?.detail);
      if (formatted && response.status === 503) {
        errorMessage = formatted;
      } else if (formatted && response.status === 422 && /5000|empty/i.test(formatted)) {
        errorMessage = formatted;
      } else {
        errorMessage = FRIENDLY_COMPARE_ERROR;
      }
    } catch {
      throw new Error(FRIENDLY_COMPARE_ERROR);
    }
    throw new Error(errorMessage);
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(FRIENDLY_COMPARE_ERROR);
  }
  if (!data || !Array.isArray(data.added_items) || !Array.isArray(data.conflicts)) {
    throw new Error(FRIENDLY_COMPARE_ERROR);
  }

  return data;
}
