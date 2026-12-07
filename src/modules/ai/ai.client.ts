import { ApiError, Errors } from '@/lib/error';

function trimTrailingSlashes(value: string): string {
  let end = value.length;
  while (end > 0 && value[end - 1] === '/') end -= 1;
  return value.slice(0, end);
}

const AI_SERVICE_URL = trimTrailingSlashes(
  process.env.AI_SERVICE_URL || 'http://localhost:8000',
);
const AI_SERVICE_API_KEY = process.env.AI_SERVICE_API_KEY;

/** Send a server-side request to the private FastAPI service. */
export async function callAIService<T>(
  path: string,
  payload: unknown,
  timeoutMs = 30_000,
): Promise<T> {
  if (!AI_SERVICE_API_KEY) {
    throw Errors.internal('AI service credential is not configured');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${AI_SERVICE_URL}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-AI-Service-Key': AI_SERVICE_API_KEY,
      },
      body: JSON.stringify(payload),
      cache: 'no-store',
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new ApiError(
        502,
        'INTERNAL_SERVER_ERROR',
        `AI service returned HTTP ${response.status}`,
      );
    }

    try {
      return (await response.json()) as T;
    } catch {
      throw new ApiError(
        502,
        'INTERNAL_SERVER_ERROR',
        'AI service returned an invalid response',
      );
    }
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (controller.signal.aborted) {
      throw new ApiError(
        504,
        'INTERNAL_SERVER_ERROR',
        'AI service request timed out',
      );
    }
    throw new ApiError(
      503,
      'INTERNAL_SERVER_ERROR',
      'AI service is unavailable',
    );
  } finally {
    clearTimeout(timeout);
  }
}
