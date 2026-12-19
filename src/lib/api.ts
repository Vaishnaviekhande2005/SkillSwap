const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');

interface ApiErrorBody {
  message?: unknown;
  errors?: unknown;
}

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, headers: requestHeaders, ...requestOptions } = options;
  const headers = new Headers(requestHeaders);
  headers.set('Accept', 'application/json');
  if (body !== undefined) headers.set('Content-Type', 'application/json');

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...requestOptions,
      credentials: 'include',
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Unable to connect to SkillSwap. Check that the backend is running.', 0);
  }

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const errorBody = payload as ApiErrorBody | null;
    const message = typeof errorBody?.message === 'string'
      ? errorBody.message
      : `Request failed (${response.status})`;
    const details = Array.isArray(errorBody?.errors)
      ? errorBody.errors
        .map((item) => typeof item === 'string' ? item : (item as { message?: string }).message)
        .filter((item): item is string => !!item)
        .join(' ')
      : '';
    throw new ApiError(details ? `${message}: ${details}` : message, response.status);
  }

  return payload as T;
}
