import { useMemo, useState, type ReactNode } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Inbox,
  Search,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/shared/empty-state';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { exportRowsToCsv, type CsvColumn } from '@/lib/csv';
import { cn } from '@/lib/cn';

export interface DataTableColumn<T> {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  sortValue?: (row: T) => string | number;
  csvValue?: (row: T) => string | number | null | undefined;
  headerClassName?: string;
  cellClassName?: string;
}

export interface ServerPaginationProps {
  page: number;
  pageSize: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

interface DataTableProps<T> {
  data: readonly T[];
  columns: readonly DataTableColumn<T>[];
  rowKey: (row: T) => string | number;
  isLoading?: boolean;
  searchPlaceholder?: string;
  searchFilter?: (row: T, query: string) => boolean;
  toolbarExtra?: ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  exportFilename?: string;
  defaultPageSize?: number;
  /** Ready to swap seamlessly from client-side to server-side pagination */
  serverPagination?: ServerPaginationProps;
  onRowClick?: (row: T) => void;
}

export function DataTable<T>({
  data,
  columns,
  rowKey,
  isLoading,
  searchPlaceholder = 'Search records...',
  searchFilter,
  toolbarExtra,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your search or filters, or create a new record.',
  emptyAction,
  exportFilename,
  defaultPageSize = 10,
  serverPagination,
  onRowClick,
}: DataTableProps<T>) {
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebouncedValue(searchInput.trim().toLowerCase(), 220);
  const [sortColId, setSortColId] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [clientPage, setClientPage] = useState(1);
  const [clientPageSize, setClientPageSize] = useState(defaultPageSize);

  const filteredRows = useMemo(() => {
    if (!debouncedSearch || !searchFilter) return [...data];
    return data.filter((row) => searchFilter(row, debouncedSearch));
  }, [data, debouncedSearch, searchFilter]);

  const sortedRows = useMemo(() => {
    if (!sortColId) return filteredRows;
    const col = columns.find((c) => c.id === sortColId);
    if (!col?.sortValue) return filteredRows;
    const getVal = col.sortValue;
    return [...filteredRows].sort((a, b) => {
      const av = getVal(a);
      const bv = getVal(b);
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortDir === 'asc' ? av - bv : bv - av;
      }
      const cmp = String(av).localeCompare(String(bv), undefined, { numeric: true });
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [filteredRows, sortColId, sortDir, columns]);

  const page = serverPagination ? serverPagination.page : clientPage;
  const pageSize = serverPagination ? serverPagination.pageSize : clientPageSize;
  const totalCount = serverPagination ? serverPagination.totalCount : sortedRows.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(page, totalPages);

  const visibleRows = useMemo(() => {
    if (serverPagination) return sortedRows;
    const start = (safePage - 1) * pageSize;
    return sortedRows.slice(start, start + pageSize);
  }, [serverPagination, sortedRows, safePage, pageSize]);

  const handleSort = (colId: string) => {
    if (sortColId === colId) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortColId(colId);
      setSortDir('asc');
    }
  };

  const handlePageChange = (next: number) => {
    if (serverPagination) {
      serverPagination.onPageChange(next);
    } else {
      setClientPage(next);
    }
  };

  const handlePageSizeChange = (nextSize: number) => {
    if (serverPagination) {
      serverPagination.onPageSizeChange(nextSize);
    } else {
      setClientPageSize(nextSize);
      setClientPage(1);
    }
  };

  const handleExportCsv = () => {
    if (!exportFilename) return;
    const csvCols: CsvColumn<T>[] = columns
      .filter((col) => Boolean(col.csvValue))
      .map((col) => ({
        header: col.header,
        accessor: col.csvValue!,
      }));
    exportRowsToCsv(exportFilename, sortedRows, csvCols);
  };

  const hasExportableColumns = Boolean(exportFilename && columns.some((c) => c.csvValue));

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          {searchFilter && (
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setClientPage(1);
                }}
                placeholder={searchPlaceholder}
                className="pl-9"
                aria-label={searchPlaceholder}
              />
            </div>
          )}
          {toolbarExtra}
        </div>
        {hasExportableColumns && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            disabled={isLoading || sortedRows.length === 0}
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV ({sortedRows.length})
          </Button>
        )}
      </div>

      {/* Table container */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
        {isLoading ? (
          <div className="space-y-3 p-5">
            <Skeleton className="h-9 w-full" />
            {Array.from({ length: 5 }).map((_, idx) => (
              <Skeleton key={idx} className="h-11 w-full" />
            ))}
          </div>
        ) : visibleRows.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Inbox}
              title={emptyTitle}
              description={emptyDescription}
              action={emptyAction}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {columns.map((col) => (
                    <th key={col.id} className={cn('px-4 py-3', col.headerClassName)}>
                      {col.sortValue ? (
                        <button
                          type="button"
                          onClick={() => handleSort(col.id)}
                          className="inline-flex items-center gap-1.5 hover:text-slate-900"
                        >
                          <span>{col.header}</span>
                          {sortColId === col.id ? (
                            sortDir === 'asc' ? (
                              <ArrowUp className="h-3.5 w-3.5 text-indigo-600" />
                            ) : (
                              <ArrowDown className="h-3.5 w-3.5 text-indigo-600" />
                            )
                          ) : (
                            <ArrowUpDown className="h-3.5 w-3.5 opacity-40" />
                          )}
                        </button>
                      ) : (
                        col.header
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleRows.map((row) => (
                  <tr
                    key={rowKey(row)}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={cn(
                      'transition-colors hover:bg-slate-50/80',
                      onRowClick && 'cursor-pointer',
                    )}
                  >
                    {columns.map((col) => (
                      <td
                        key={col.id}
                        className={cn('whitespace-nowrap px-4 py-3 text-slate-700', col.cellClassName)}
                      >
                        {col.cell(row)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination footer */}
        {!isLoading && totalCount > 0 && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-4 py-2.5 text-xs text-slate-600 sm:flex-row">
            <div className="flex items-center gap-2">
              <span>
                Showing{' '}
                <span className="font-medium text-slate-900">
                  {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, totalCount)}
                </span>{' '}
                of <span className="font-medium text-slate-900">{totalCount}</span>
              </span>
              <select
                aria-label="Rows per page"
                value={pageSize}
                onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700"
              >
                {[10, 25, 50].map((size) => (
                  <option key={size} value={size}>
                    {size} / page
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={safePage <= 1}
                onClick={() => handlePageChange(safePage - 1)}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </Button>
              <span className="px-2 font-medium text-slate-700">
                Page {safePage} of {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={safePage >= totalPages}
                onClick={() => handlePageChange(safePage + 1)}
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
