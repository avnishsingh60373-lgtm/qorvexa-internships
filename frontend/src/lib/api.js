export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ||
  (typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:5000/api`
    : 'http://localhost:5000/api');

export const UPLOADS_BASE = API_BASE.replace(/\/api\/?$/, '');

let cachedCsrfToken = '';

function readCookie(name) {
  if (typeof document === 'undefined') return '';
  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split('=')[1]) : '';
}

async function ensureCsrfToken(forceRefresh = false) {
  if (!forceRefresh) {
    const cookieToken = readCookie('qorvexa_csrf');
    if (cookieToken && cookieToken.includes('.')) {
      cachedCsrfToken = cookieToken;
      return cookieToken;
    }
    if (cachedCsrfToken && cachedCsrfToken.includes('.')) {
      return cachedCsrfToken;
    }
  }
  cachedCsrfToken = '';
  let res;
  try {
    res = await fetch(`${API_BASE}/csrf-token`, {
      method: 'GET',
      credentials: 'include',
    });
  } catch {
    throw new Error(`Cannot reach API server at ${API_BASE}. Make sure the backend is running (npm run dev).`);
  }
  const data = await res.json().catch(() => ({}));
  cachedCsrfToken = data.csrfToken || readCookie('qorvexa_csrf') || '';
  return cachedCsrfToken;
}

export async function apiFetch(path, options = {}, _retriedCsrf = false) {
  const method = (options.method || 'GET').toUpperCase();
  const headers = new Headers(options.headers || {});
  const isFormData = options.body instanceof FormData;

  if (!isFormData && !headers.has('Content-Type') && method !== 'GET') {
    headers.set('Content-Type', 'application/json');
  }

  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    const csrf = await ensureCsrfToken(_retriedCsrf);
    if (csrf) {
      headers.set('X-CSRF-Token', csrf);
    }
  }

  const timeoutMs = Number(options.timeoutMs) || 15000;
  const controller = new AbortController();
  const timeoutTimer = setTimeout(() => controller.abort(), timeoutMs);

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      method,
      headers,
      credentials: 'include',
      signal: options.signal || controller.signal,
    });
  } catch (e) {
    if (e && e.name === 'AbortError') {
      throw new Error(`Request timed out after ${Math.round(timeoutMs / 1000)}s. Please try again.`);
    }
    throw new Error(`Network error reaching ${API_BASE}${path}. Ensure the backend server is running and CORS allows this origin.`);
  } finally {
    clearTimeout(timeoutTimer);
  }

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/pdf') || contentType.includes('text/csv')) {
    if (!res.ok) {
      throw new Error(`Download failed (${res.status})`);
    }
    return res.blob();
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (
      res.status === 403 &&
      !_retriedCsrf &&
      ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) &&
      /csrf/i.test(String(data.error || ''))
    ) {
      cachedCsrfToken = '';
      return apiFetch(path, options, true);
    }
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}
