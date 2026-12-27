import { AlertCircle, Check, Copy, X } from 'lucide-react';
import { useState } from 'react';
import { isApiClientError } from '@/lib/error-mapper';

interface ErrorBannerProps {
  error: unknown;
  onDismiss?: () => void;
  title?: string;
}

export function ErrorBanner({ error, onDismiss, title }: ErrorBannerProps) {
  const [copied, setCopied] = useState(false);

  if (!error) return null;

  const isApi = isApiClientError(error);
  const message = isApi
    ? error.message
    : error instanceof Error
      ? error.message
      : 'An unexpected error occurred.';
  const traceId = isApi ? error.traceId : undefined;
  const isConflict = isApi && error.isConflict;

  const heading =
    title ?? (isConflict ? 'Action Blocked by Active Dependencies (409 Conflict)' : 'Request Error');

  const handleCopyTrace = async () => {
    if (!traceId) return;
    await navigator.clipboard.writeText(traceId);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      role="alert"
      className={
        isConflict
          ? 'rounded-xl border border-amber-300 bg-amber-50/90 p-4 text-amber-950'
          : 'rounded-xl border border-rose-200 bg-rose-50/90 p-4 text-rose-950'
      }
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <AlertCircle
            className={
              isConflict
                ? 'mt-0.5 h-5 w-5 shrink-0 text-amber-600'
                : 'mt-0.5 h-5 w-5 shrink-0 text-rose-600'
            }
          />
          <div className="space-y-1">
            <p className="text-sm font-semibold">{heading}</p>
            <p className="text-sm opacity-90">{message}</p>
            {traceId && (
              <div className="flex items-center gap-2 pt-1 text-xs opacity-80">
                <span className="font-mono">traceId: {traceId}</span>
                <button
                  type="button"
                  onClick={handleCopyTrace}
                  className="inline-flex items-center gap-1 rounded border border-current/20 px-1.5 py-0.5 font-medium hover:bg-black/5"
                >
                  {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            )}
          </div>
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss error"
            className="rounded-md p-1 opacity-70 hover:bg-black/5 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
