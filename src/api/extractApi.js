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
    let errorMessage = "We couldn't check the new message. Try again in a moment.";
    try {
      const payload = await response.json();
      const formatted = formatErrorDetail(payload?.detail);
      if (formatted) {
        errorMessage = formatted;
      }
    } catch {
      throw new Error(errorMessage);
    }
    throw new Error(errorMessage);
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error('Something went wrong on our side. Please try again.');
  }
  if (!data || !Array.isArray(data.added_items) || !Array.isArray(data.conflicts)) {
    throw new Error('Something went wrong while checking the new message. Please try again.');
  }

  return data;
}
