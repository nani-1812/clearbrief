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
      'Backend API URL is not configured. Set VITE_API_BASE_URL in your environment before building for production.'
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
      `Could not reach the backend server at ${baseUrl}. Make sure the FastAPI server is running and try again.`
    );
  }

  if (!response.ok) {
    let errorMessage = `Extraction failed (HTTP ${response.status}).`;
    try {
      const payload = await response.json();
      const formatted = formatErrorDetail(payload?.detail);
      if (formatted) {
        errorMessage = formatted;
      }
    } catch {
      // Keep default HTTP status message if response is not JSON.
    }
    throw new Error(errorMessage);
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error('The backend returned an invalid JSON response.');
  }

  if (
    !data ||
    typeof data.original_message !== 'string' ||
    !Array.isArray(data.items) ||
    !Array.isArray(data.rejected)
  ) {
    throw new Error('The backend response did not match the expected contract.');
  }

  return data;
}

export async function compareRequest(savedItems, newMessage) {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new Error(
      'Backend API URL is not configured. Set VITE_API_BASE_URL in your environment before building for production.'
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
      `Could not reach the backend server at ${baseUrl}. Make sure the FastAPI server is running and try again.`
    );
  }

  if (!response.ok) {
    let errorMessage = `Comparison failed (HTTP ${response.status}).`;
    try {
      const payload = await response.json();
      const formatted = formatErrorDetail(payload?.detail);
      if (formatted) {
        errorMessage = formatted;
      }
    } catch {
      return Promise.reject(new Error(errorMessage));
    }
    throw new Error(errorMessage);
  }

  const data = await response.json();
  if (!data || !Array.isArray(data.added_items) || !Array.isArray(data.conflicts)) {
    throw new Error('The backend response did not match the expected contract.');
  }

  return data;
}
