import { useState, useSyncExternalStore } from 'react';
import { Activity, Check, Copy, Trash2 } from 'lucide-react';
import { Drawer } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { diagnosticsStore } from '@/lib/diagnostics-store';
import { API_BASE_URL } from '@/api/client';

interface DiagnosticsDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DiagnosticsDrawer({ open, onOpenChange }: DiagnosticsDrawerProps) {
  const entries = useSyncExternalStore(diagnosticsStore.subscribe, diagnosticsStore.getSnapshot);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyTrace = async (traceId: string, entryId: string) => {
    await navigator.clipboard.writeText(traceId);
    setCopiedId(entryId);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      title="API Diagnostics & Trace Logs"
      description={`Connected endpoint: ${API_BASE_URL}`}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-xs text-slate-500">
            Recent non-2xx responses captured by the Axios interceptor ({entries.length}).
          </p>
          {entries.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => diagnosticsStore.clear()}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </Button>
          )}
        </div>

        {entries.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center">
            <Activity className="mx-auto h-6 w-6 text-slate-400" />
            <p className="mt-2 text-sm font-medium text-slate-700">No API errors recorded</p>
            <p className="mt-1 text-xs text-slate-500">
              Any 4xx/5xx responses with backend traceIds will appear here for troubleshooting.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {entries.map((entry) => (
              <div
                key={entry.id}
                className="rounded-lg border border-slate-200 bg-white p-3.5 text-xs shadow-2xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        entry.status === 409
                          ? 'amber'
                          : entry.status >= 500 || entry.status === 0
                            ? 'rose'
                            : 'indigo'
                      }
                    >
                      {entry.status === 0 ? 'NET' : entry.status}
                    </Badge>
                    <span className="font-mono font-semibold text-slate-800">{entry.method}</span>
                    <span className="truncate font-mono text-slate-600">{entry.url}</span>
                  </div>
                  <span className="shrink-0 text-[11px] text-slate-400">
                    {new Date(entry.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <p className="mt-2 text-slate-700">{entry.message}</p>
                {entry.traceId && (
                  <div className="mt-2 flex items-center justify-between rounded bg-slate-50 px-2 py-1 font-mono text-[11px] text-slate-600">
                    <span className="truncate">traceId: {entry.traceId}</span>
                    <button
                      type="button"
                      onClick={() => copyTrace(entry.traceId!, entry.id)}
                      className="ml-2 inline-flex shrink-0 items-center gap-1 text-indigo-600 hover:underline"
                    >
                      {copiedId === entry.id ? (
                        <>
                          <Check className="h-3 w-3" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" /> Copy
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </Drawer>
  );
}
