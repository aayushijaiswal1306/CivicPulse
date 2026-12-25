const API_BASE = import.meta.env.VITE_API_URL || '/api';
const BACKEND_ORIGIN = API_BASE.startsWith('http') ? API_BASE.replace(/\/api\/?$/, '') : '';

export function resolveFileUrl(url?: string): string | undefined {
  if (!url) return url;
  if (url.startsWith('/api/') && BACKEND_ORIGIN) {
    return `${BACKEND_ORIGIN}${url}`;
  }
  return url;
}

export function getToken(): string | null {
  return localStorage.getItem('cp_token');
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined)
  };
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      if (err.error) message = err.error;
    } catch {
      // ignore
    }
    throw new Error(message);
  }
  return res.json();
}

export async function uploadComplaintImage(complaintId: number, file: File, type: 'report' | 'before' | 'after') {
  const form = new FormData();
  form.append('file', file);
  form.append('complaintId', String(complaintId));
  form.append('type', type);
  return apiFetch('/files/upload', { method: 'POST', body: form });
}
