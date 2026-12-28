import { getToken } from './auth';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public body: Record<string, unknown> | null = null,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function apiFetchInternal<T>(
  path: string,
  options: RequestInit,
): Promise<T> {
  const token = getToken();
  const isFormData =
    typeof FormData !== 'undefined' &&
    options.body !== null &&
    typeof options.body === 'object' &&
    options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let body: Record<string, unknown> | null = null;
    let message = 'خطای ناشناخته';
    try {
      const parsed = await res.json() as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        body = parsed as Record<string, unknown>;
      }
      message = typeof body?.message === 'string'
        ? body.message
        : JSON.stringify(parsed);
    } catch {
      message = `HTTP ${res.status}`;
    }

    if (
      res.status === 401 &&
      (path.startsWith('/assistant') || path.startsWith('/discovery') || path.startsWith('/users'))
    ) {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('tookepa-auth-required'));
      }
    }

    throw new ApiError(res.status, message, body);
  }

  return (await res.json()) as T;
}

export function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  return apiFetchInternal<T>(path, options);
}

export async function apiFetchBlob(
  path: string,
  options: RequestInit = {},
): Promise<Blob> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });
  if (!res.ok) {
    let body: Record<string, unknown> | null = null;
    let message = `HTTP ${res.status}`;
    try {
      const parsed = await res.json() as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        body = parsed as Record<string, unknown>;
      }
      message = typeof body?.message === 'string' ? body.message : JSON.stringify(parsed);
    } catch {
      // Keep the HTTP status when the server does not return JSON.
    }
    if (
      res.status === 401 &&
      (path.startsWith('/assistant') || path.startsWith('/discovery') || path.startsWith('/users'))
    ) {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('tookepa-auth-required'));
      }
    }
    throw new ApiError(res.status, message, body);
  }
  return res.blob();
}
