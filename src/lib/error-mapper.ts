import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';

/**
 * Raw backend error shape from ExceptionHandlingMiddleware / ModelValidationFilter.
 * Tolerates both PascalCase (System.Text.Json default on ApiErrorResponse) and camelCase.
 */
export interface RawApiErrorResponse {
  Error?: string;
  error?: string;
  Status?: number;
  status?: number;
  Details?: unknown;
  details?: unknown;
  traceId?: string;
  TraceId?: string;
  title?: string;
  errors?: Record<string, string[]>;
}

export interface NormalizedApiError {
  message: string;
  status: number;
  fieldErrors: Record<string, string[]>;
  traceId?: string;
  retryAfterSeconds?: number;
  isConflict: boolean;
  isRateLimited: boolean;
  isUnauthorized: boolean;
  isNetworkError: boolean;
}

export class ApiClientError extends Error implements NormalizedApiError {
  status: number;
  fieldErrors: Record<string, string[]>;
  traceId?: string;
  retryAfterSeconds?: number;
  isConflict: boolean;
  isRateLimited: boolean;
  isUnauthorized: boolean;
  isNetworkError: boolean;

  constructor(normalized: NormalizedApiError) {
    super(normalized.message);
    this.name = 'ApiClientError';
    this.status = normalized.status;
    this.fieldErrors = normalized.fieldErrors;
    this.traceId = normalized.traceId;
    this.retryAfterSeconds = normalized.retryAfterSeconds;
    this.isConflict = normalized.isConflict;
    this.isRateLimited = normalized.isRateLimited;
    this.isUnauthorized = normalized.isUnauthorized;
    this.isNetworkError = normalized.isNetworkError;
  }
}

export function isApiClientError(error: unknown): error is ApiClientError {
  return error instanceof ApiClientError;
}

function normalizeFieldErrors(rawDetails: unknown): Record<string, string[]> {
  if (!rawDetails || typeof rawDetails !== 'object' || Array.isArray(rawDetails)) {
    return {};
  }

  const result: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(rawDetails as Record<string, unknown>)) {
    // Strip JSONPath-like prefixes such as "$." or "request."
    const cleanKey = key.replace(/^\$\.?/, '').trim();
    if (!cleanKey) continue;

    if (Array.isArray(value)) {
      const messages = value.map((v) => String(v)).filter(Boolean);
      if (messages.length > 0) {
        result[cleanKey] = messages;
      }
    } else if (typeof value === 'string' && value.trim()) {
      result[cleanKey] = [value.trim()];
    }
  }
  return result;
}

function parseRetryAfterSeconds(headers?: Record<string, unknown>): number | undefined {
  if (!headers) return undefined;
  const raw = headers['retry-after'] ?? headers['Retry-After'];
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
    return Math.ceil(raw);
  }
  if (typeof raw === 'string') {
    const asNumber = Number(raw);
    if (Number.isFinite(asNumber) && asNumber > 0) {
      return Math.ceil(asNumber);
    }
    const asDate = Date.parse(raw);
    if (!Number.isNaN(asDate)) {
      const diff = Math.ceil((asDate - Date.now()) / 1000);
      return diff > 0 ? diff : 60;
    }
  }
  return undefined;
}

export function parseApiError(
  data: unknown,
  httpStatus: number,
  headers?: Record<string, unknown>,
): ApiClientError {
  const raw = (data && typeof data === 'object' ? data : {}) as RawApiErrorResponse;
  const status = raw.Status ?? raw.status ?? httpStatus ?? 0;
  const traceId = raw.traceId ?? raw.TraceId;
  const fieldErrors = normalizeFieldErrors(raw.Details ?? raw.details ?? raw.errors);

  let message =
    raw.Error ??
    raw.error ??
    raw.title ??
    (typeof data === 'string' && data.trim().length > 0 && data.trim().length < 240
      ? data.trim()
      : undefined);

  if (!message) {
    switch (status) {
      case 0:
        message = 'Unable to reach the CollegeERP API server. Verify it is running and CORS is enabled.';
        break;
      case 400:
        message = 'Please review the highlighted validation errors and try again.';
        break;
      case 401:
        message = 'Authentication failed or your session has expired.';
        break;
      case 403:
        message = 'You do not have permission to perform this action.';
        break;
      case 404:
        message = 'The requested record could not be found.';
        break;
      case 409:
        message = 'This action conflicts with existing data or active dependencies.';
        break;
      case 429:
        message = 'Too many login attempts. Please wait before trying again.';
        break;
      default:
        message = 'An unexpected server error occurred.';
    }
  }

  const isRateLimited = status === 429;
  const retryAfterSeconds = isRateLimited ? (parseRetryAfterSeconds(headers) ?? 60) : undefined;

  return new ApiClientError({
    message,
    status,
    fieldErrors,
    traceId,
    retryAfterSeconds,
    isConflict: status === 409,
    isRateLimited,
    isUnauthorized: status === 401,
    isNetworkError: status === 0,
  });
}

/**
 * Maps backend `ApiErrorResponse.Details` (which may use PascalCase keys like `DepartmentName`
 * or `EnrollmentNo` or backend DTO keys) onto React Hook Form field names.
 *
 * Accepts an optional `fieldAliasMap` to translate backend DTO keys (e.g. `DepartmentCode` -> `code`).
 * Returns the number of field errors successfully mapped to form fields.
 */
export function applyApiFieldErrors<TFieldValues extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<TFieldValues>,
  validFieldNames: readonly (keyof TFieldValues & string)[],
  fieldAliasMap: Record<string, keyof TFieldValues & string> = {},
): number {
  if (!isApiClientError(error)) return 0;

  const lookupByLower = new Map<string, keyof TFieldValues & string>();
  for (const name of validFieldNames) {
    lookupByLower.set(name.toLowerCase(), name);
  }
  for (const [alias, target] of Object.entries(fieldAliasMap)) {
    lookupByLower.set(alias.toLowerCase(), target);
  }

  let mappedCount = 0;
  for (const [rawField, messages] of Object.entries(error.fieldErrors)) {
    const firstMessage = messages[0];
    if (!firstMessage) continue;

    // Try exact match, alias match, or case-insensitive match
    const resolved =
      lookupByLower.get(rawField.toLowerCase()) ??
      lookupByLower.get(rawField.replace(/.*\./, '').toLowerCase());

    if (resolved) {
      setError(resolved as Path<TFieldValues>, {
        type: 'server',
        message: firstMessage,
      });
      mappedCount += 1;
    }
  }

  return mappedCount;
}
