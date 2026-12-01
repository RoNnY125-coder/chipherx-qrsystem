export const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";

export interface ApiError {
  message: string;
  status?: number;
}

export type ApiFetchResult<T> =
  | { ok: true; data: T; status: number }
  | { ok: false; error: ApiError; status: number; payload?: T };

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {}
): Promise<ApiFetchResult<T>> {
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type") && init.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...init, headers });
  } catch {
    return { ok: false, status: 0, error: { message: "Cannot reach server. Please try again." } };
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    return {
      ok: false,
      status: response.status,
      error: { message: response.ok ? "The server returned an invalid response." : "Cannot reach server. Please try again.", status: response.status },
    };
  }

  const body = payload && typeof payload === "object" ? payload as Record<string, unknown> : {};
  if (!response.ok || body.success === false) {
    return {
      ok: false,
      status: response.status,
      error: {
        message: typeof body.message === "string" ? body.message : "The request could not be completed.",
        status: response.status,
      },
      payload: payload as T,
    };
  }

  return { ok: true, data: payload as T, status: response.status };
}
