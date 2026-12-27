import { describe, expect, it, vi } from 'vitest';
import { applyApiFieldErrors, parseApiError } from '@/lib/error-mapper';

describe('parseApiError', () => {
  it('parses PascalCase ApiErrorResponse from ExceptionHandlingMiddleware', () => {
    const err = parseApiError(
      {
        Error: 'Validation failed',
        Status: 400,
        Details: {
          Email: ['Invalid email address format.'],
          Password: ['Minimum 8 Characters required'],
        },
        traceId: '0HN5ABC123',
      },
      400,
    );

    expect(err.status).toBe(400);
    expect(err.message).toBe('Validation failed');
    expect(err.traceId).toBe('0HN5ABC123');
    expect(err.fieldErrors).toEqual({
      Email: ['Invalid email address format.'],
      Password: ['Minimum 8 Characters required'],
    });
    expect(err.isConflict).toBe(false);
  });

  it('tolerates camelCase ApiErrorResponse payloads', () => {
    const err = parseApiError(
      {
        error: 'Cannot delete department with active courses.',
        status: 409,
        details: { departmentId: ['Active courses depend on this department.'] },
        traceId: 'trace-camel-409',
      },
      409,
    );

    expect(err.status).toBe(409);
    expect(err.isConflict).toBe(true);
    expect(err.message).toBe('Cannot delete department with active courses.');
    expect(err.traceId).toBe('trace-camel-409');
    expect(err.fieldErrors.departmentId).toEqual(['Active courses depend on this department.']);
  });

  it('parses 429 Too Many Requests with Retry-After header and defaults to 60s', () => {
    const withHeader = parseApiError({}, 429, { 'retry-after': '42' });
    expect(withHeader.isRateLimited).toBe(true);
    expect(withHeader.retryAfterSeconds).toBe(42);

    const withoutHeader = parseApiError({}, 429);
    expect(withoutHeader.isRateLimited).toBe(true);
    expect(withoutHeader.retryAfterSeconds).toBe(60);
  });
});

describe('applyApiFieldErrors', () => {
  it('maps PascalCase and aliased backend DTO keys onto React Hook Form fields', () => {
    const err = parseApiError(
      {
        Error: 'Validation failed',
        Status: 400,
        Details: {
          DepartmentCode: ['Code already exists.'],
          DepartmentName: ['Name is required.'],
        },
      },
      400,
    );

    const setError = vi.fn();
    const mapped = applyApiFieldErrors<{ code: string; name: string }>(
      err,
      setError,
      ['code', 'name'],
      {
        DepartmentCode: 'code',
        DepartmentName: 'name',
      },
    );

    expect(mapped).toBe(2);
    expect(setError).toHaveBeenCalledWith('code', {
      type: 'server',
      message: 'Code already exists.',
    });
    expect(setError).toHaveBeenCalledWith('name', {
      type: 'server',
      message: 'Name is required.',
    });
  });
});
