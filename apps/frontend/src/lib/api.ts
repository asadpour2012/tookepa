import { getToken } from './auth';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

let identityCompletion: Promise<void> | null = null;

function waitForIdentityCompletion(
  detail: { missingFields?: string[] },
): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new ApiError(428, 'IDENTITY_PROFILE_INCOMPLETE'));
  }

  if (!identityCompletion) {
    identityCompletion = new Promise<void>((resolve, reject) => {
      const cleanup = () => {
        window.removeEventListener('tookepa-identity-complete', onComplete);
        window.removeEventListener('tookepa-identity-cancel', onCancel);
      };
      const onComplete = () => {
        cleanup();
        resolve();
      };
      const onCancel = () => {
        cleanup();
        reject(new ApiError(428, 'IDENTITY_PROFILE_INCOMPLETE'));
      };

      window.addEventListener('tookepa-identity-complete', onComplete, { once: true });
      window.addEventListener('tookepa-identity-cancel', onCancel, { once: true });
      window.dispatchEvent(
        new CustomEvent('tookepa-identity-required', { detail }),
      );
    }).finally(() => {
      identityCompletion = null;
    });
  }

  return identityCompletion;
}

async function apiFetchInternal<T>(
  path: string,
  options: RequestInit,
  allowIdentityRetry: boolean,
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
      body = await res.json() as Record<string, unknown>;
      message = typeof body.message === 'string'
        ? body.message
        : JSON.stringify(body);
    } catch {
      message = `HTTP ${res.status}`;
    }

    if (
      allowIdentityRetry &&
      res.status === 428 &&
      body?.code === 'IDENTITY_PROFILE_INCOMPLETE'
    ) {
      const missingFields = Array.isArray(body.missingFields)
        ? body.missingFields.filter((field): field is string =>
            field === 'firstName' || field === 'lastName',
          )
        : [];
      if (missingFields.length === 0) {
        throw new ApiError(res.status, message);
      }
      await waitForIdentityCompletion({ missingFields });
      return apiFetchInternal<T>(path, options, false);
    }

    if (
      res.status === 401 &&
      (path.startsWith('/assistant') || path.startsWith('/discovery'))
    ) {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('tookepa-auth-required'));
      }
    }

    throw new ApiError(res.status, message);
  }

  return (await res.json()) as T;
}

export function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  return apiFetchInternal<T>(path, options, true);
}
