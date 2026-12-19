export class ApiError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.status = status;
    this.code = code;
    if (fields) this.fields = fields;
  }
}

async function request(method, path, body) {
  let res;
  try {
    res = await fetch('/api' + path, {
      method,
      credentials: 'same-origin',
      headers: {
        'X-Requested-With': 'fetch',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {})
      },
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
  } catch {
    throw new ApiError(0, 'NETWORK', 'Cannot reach the server.');
  }

  if (res.status === 204) return null;

  let json = null;
  try {
    json = await res.json();
  } catch {
    throw new ApiError(res.status, 'BAD_RESPONSE', 'The server returned an invalid response.');
  }

  if (!res.ok) {
    const e = json?.error || {};
    throw new ApiError(res.status, e.code || 'ERROR', e.message || 'Request failed.', e.fields);
  }
  return json;
}

function toQuery(params) {
  if (!params) return '';
  const parts = [];
  for (const [k, v] of Object.entries(params)) {
    if (v === null || v === undefined || v === '' || v === false) continue;
    parts.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
  }
  return parts.length ? '?' + parts.join('&') : '';
}

export const api = {
  auth: {
    me: () => request('GET', '/auth/me'),
    login: (username, password) => request('POST', '/auth/login', { username, password }),
    register: (name, username, password) =>
      request('POST', '/auth/register', { name, username, password }),
    logout: () => request('POST', '/auth/logout')
  },
  courses: {
    list: () => request('GET', '/courses')
  },
  sessions: {
    list: (params) => request('GET', '/sessions' + toQuery(params)),
    create: (data) => request('POST', '/sessions', data),
    update: (id, data) => request('PUT', `/sessions/${id}`, data),
    remove: (id) => request('DELETE', `/sessions/${id}`),
    join: (id) => request('POST', `/sessions/${id}/join`),
    leave: (id) => request('POST', `/sessions/${id}/leave`),
    joinWaitlist: (id) => request('POST', `/sessions/${id}/waitlist`),
    leaveWaitlist: (id) => request('DELETE', `/sessions/${id}/waitlist`)
  },
  stats: {
    get: () => request('GET', '/stats')
  },
  admin: {
    reset: () => request('POST', '/admin/reset')
  }
};
