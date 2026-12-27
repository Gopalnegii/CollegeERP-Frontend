import type { DiagnosticsEntry } from '@/types/domain';

type Listener = () => void;

const MAX_ENTRIES = 30;
let entries: DiagnosticsEntry[] = [];
const listeners = new Set<Listener>();

function emit() {
  listeners.forEach((fn) => fn());
}

export const diagnosticsStore = {
  add(entry: Omit<DiagnosticsEntry, 'id' | 'timestamp'>) {
    const next: DiagnosticsEntry = {
      ...entry,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      timestamp: new Date().toISOString(),
    };
    entries = [next, ...entries].slice(0, MAX_ENTRIES);
    emit();
  },

  clear() {
    entries = [];
    emit();
  },

  getSnapshot(): DiagnosticsEntry[] {
    return entries;
  },

  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
