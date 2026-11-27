import { ApiClientError } from '../services/apiClient';

interface RtkErrorLike {
  status?: number | string;
  data?: {
    message?: string;
    code?: string;
  };
  error?: string;
  message?: string;
}

/**
 * Extracts a clean, user-facing error message from ApiClientError,
 * RTK Query FetchBaseQueryError, SerializedError, or standard Error objects.
 */
export function extractErrorMessage(
  err: unknown,
  fallback = 'अनुरोध पूरा गर्न सकिएन। कृपया पुनः प्रयास गर्नुहोस्।'
): string {
  if (!err) return fallback;

  if (err instanceof ApiClientError) {
    return err.message || fallback;
  }

  if (err instanceof Error) {
    if (err.message === 'Failed to fetch') {
      return 'सर्भरसँग जडान हुन सकेन। कृपया जडान जाँच गर्नुहोस्।';
    }
    return err.message || fallback;
  }

  if (typeof err === 'object') {
    const candidate = err as RtkErrorLike;
    if (candidate.data?.message) {
      return candidate.data.message;
    }
    if (candidate.status === 'FETCH_ERROR') {
      return 'सर्भरसँग जडान हुन सकेन। कृपया जडान जाँच गर्नुहोस्।';
    }
    if (candidate.status === 'PARSING_ERROR') {
      return 'सर्भरबाट अमान्य प्रतिक्रिया प्राप्त भयो।';
    }
    if (typeof candidate.message === 'string' && candidate.message) {
      return candidate.message;
    }
    if (typeof candidate.error === 'string' && candidate.error) {
      return candidate.error;
    }
  }

  if (typeof err === 'string' && err.trim()) {
    return err;
  }

  return fallback;
}

export function isNotFoundError(err: unknown): boolean {
  if (err instanceof ApiClientError) return err.status === 404;
  if (err && typeof err === 'object' && 'status' in err) {
    return (err as { status?: unknown }).status === 404;
  }
  return false;
}

export function isUnauthorizedError(err: unknown): boolean {
  if (err instanceof ApiClientError) return err.status === 401;
  if (err && typeof err === 'object' && 'status' in err) {
    return (err as { status?: unknown }).status === 401;
  }
  return false;
}
