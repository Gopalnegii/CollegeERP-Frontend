import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { Modal } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { getNavigationForRole } from '@/config/navigation';

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userRole: string;
}

export function CommandPalette({ open, onOpenChange, userRole }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  const items = useMemo(() => {
    const sections = getNavigationForRole(userRole);
    return sections.flatMap((section) =>
      section.items
        .filter((item) => !item.comingSoon)
        .map((item) => ({ ...item, section: section.label })),
    );
  }, [userRole]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.section.toLowerCase().includes(q) ||
        item.to.toLowerCase().includes(q),
    );
  }, [items, query]);

  const handleSelect = (to: string) => {
    onOpenChange(false);
    setQuery('');
    navigate(to);
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Quick Navigation"
      description="Jump to any module in your workspace (Ctrl+K)"
      size="sm"
    >
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a module name (e.g. Students, Semesters, Account)..."
            className="pl-9"
          />
        </div>
        <div className="max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
          {filtered.length === 0 ? (
            <p className="p-4 text-center text-xs text-slate-500">No matching modules found.</p>
          ) : (
            filtered.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.to}
                  type="button"
                  onClick={() => handleSelect(item.to)}
                  className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-sm transition hover:bg-indigo-50/70"
                >
                  <span className="flex items-center gap-2.5 font-medium text-slate-800">
                    <Icon className="h-4 w-4 text-slate-500" />
                    {item.label}
                  </span>
                  <Badge variant="default">{item.section}</Badge>
                </button>
              );
            })
          )}
        </div>
      </div>
    </Modal>
  );
}
