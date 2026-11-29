import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import {
  ActionDropdown,
  type ActionDropdownColor,
  type ActionDropdownIcon,
  type ActionDropdownItem,
} from '../common/ActionDropdown';
import { SearchSelect, type SearchSelectOption } from '../common/SearchSelect';

export interface DataTableColumn<T> {
  id: string;
  header: string;
  align?: 'left' | 'center' | 'right';
  widthClass?: string;
  cellClassName?: string;
  cell: (row: T) => ReactNode;
  sortValue?: (row: T) => string | number;
  hideOnMobileAuto?: boolean;
}

export interface DataTableTab<T> {
  id: string;
  label: string;
  count?: number;
  predicate?: (row: T) => boolean;
}

export interface DataTableFilter<T> {
  id: string;
  label: string;
  options: SearchSelectOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  predicate: (row: T, selectedValue: string) => boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
}

export interface DataTableBulkAction<T> {
  id: string;
  label: string;
  icon?: ActionDropdownIcon;
  color?: ActionDropdownColor;
  tone?: 'default' | 'success' | 'danger';
  dividerBefore?: boolean;
  onAction: (selectedRows: T[], clearSelection: () => void) => void;
}

interface DataTableSortState {
  columnId: string;
  direction: 'asc' | 'desc';
}

interface DataTableProps<T> {
  data: T[];
  columns: DataTableColumn<T>[];
  getRowId: (row: T) => string;

  // Optional Header
  title?: string;
  subtitle?: string;
  headerAction?: ReactNode;
  toolbarExtra?: ReactNode;

  // Search
  searchable?: boolean;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchAccessor?: (row: T) => string;

  // Quick Filter Tabs
  tabs?: DataTableTab<T>[];
  activeTab?: string;
  onTabChange?: (tabId: string) => void;

  // Dropdown Filters
  filters?: DataTableFilter<T>[];
  onResetFilters?: () => void;

  // Sorting
  defaultSort?: DataTableSortState | null;

  // Row & Bulk Actions
  renderActions?: (row: T) => ReactNode;
  rowActions?: (row: T) => ActionDropdownItem[];
  rowActionsLabel?: (row: T) => string;
  actionsHeader?: string;
  selectable?: boolean;
  bulkActions?: DataTableBulkAction<T>[];

  // Layout & Responsive Views
  compact?: boolean;
  minTableWidthClass?: string;
  renderMobileCard?: (row: T, actions: ReactNode) => ReactNode;
  renderGridCard?: (
    row: T,
    helpers: {
      selected: boolean;
      toggleSelect: () => void;
      selectable: boolean;
    }
  ) => ReactNode;
  defaultViewMode?: 'table' | 'grid';
  gridClassName?: string;

  // Pagination
  showPagination?: boolean;
  defaultPageSize?: number;
  pageSizeOptions?: number[];

  // Empty State
  emptyIcon?: ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
}

function compareValues(a: string | number, b: string | number): number {
  if (typeof a === 'number' && typeof b === 'number') {
    return a - b;
  }
  return String(a).localeCompare(String(b), undefined, {
    numeric: true,
    sensitivity: 'base',
  });
}

function buildPageRange(current: number, total: number): (number | 'ellipsis')[] {
  if (total <= 5) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const pages: (number | 'ellipsis')[] = [1];
  if (current > 3) pages.push('ellipsis');
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }
  if (current < total - 2) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

export function DataTable<T>({
  data,
  columns,
  getRowId,
  title,
  subtitle,
  headerAction,
  toolbarExtra,
  searchable = true,
  searchPlaceholder = 'Search...',
  searchValue,
  onSearchChange,
  searchAccessor,
  tabs,
  activeTab,
  onTabChange,
  filters,
  onResetFilters,
  defaultSort = null,
  renderActions,
  rowActions,
  rowActionsLabel,
  actionsHeader = 'Actions',
  selectable = false,
  bulkActions,
  compact = false,
  minTableWidthClass = 'min-w-[760px]',
  renderMobileCard,
  renderGridCard,
  defaultViewMode = 'table',
  gridClassName = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4',
  showPagination = true,
  defaultPageSize = 10,
  pageSizeOptions = [5, 10, 20, 50],
  emptyIcon,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your search or filter criteria.',
  emptyAction,
}: DataTableProps<T>) {
  // Search state (controlled or uncontrolled)
  const [internalSearch, setInternalSearch] = useState('');
  const resolvedSearch = searchValue !== undefined ? searchValue : internalSearch;
  const updateSearch = (next: string) => {
    if (onSearchChange) onSearchChange(next);
    else setInternalSearch(next);
    setPage(1);
  };

  // Tab state (controlled or uncontrolled)
  const defaultTabId = tabs?.[0]?.id ?? 'all';
  const [internalTab, setInternalTab] = useState(defaultTabId);
  const resolvedTab = activeTab !== undefined ? activeTab : internalTab;
  const updateTab = (next: string) => {
    if (onTabChange) onTabChange(next);
    else setInternalTab(next);
    setPage(1);
  };

  // Dropdown filter states (uncontrolled fallback per filter id)
  const [internalFilterValues, setInternalFilterValues] = useState<Record<string, string>>(
    () => {
      const initial: Record<string, string> = {};
      filters?.forEach((f) => {
        initial[f.id] = f.defaultValue ?? f.options[0]?.value ?? 'all';
      });
      return initial;
    }
  );

  const getFilterValue = (filter: DataTableFilter<T>): string => {
    if (filter.value !== undefined) return filter.value;
    return internalFilterValues[filter.id] ?? filter.defaultValue ?? filter.options[0]?.value ?? 'all';
  };

  const updateFilterValue = (filter: DataTableFilter<T>, next: string) => {
    if (filter.onChange) filter.onChange(next);
    else setInternalFilterValues((prev) => ({ ...prev, [filter.id]: next }));
    setPage(1);
  };

  // Sorting state
  const [sortState, setSortState] = useState<DataTableSortState | null>(defaultSort);

  // View mode state (table vs grid when renderGridCard is supplied)
  const [viewMode, setViewMode] = useState<'table' | 'grid'>(
    renderGridCard ? defaultViewMode : 'table'
  );

  // Pagination state
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);

  // Selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());

  // Prune selection when underlying dataset removes items
  useEffect(() => {
    if (selectedIds.size === 0) return;
    const validIds = new Set(data.map((row) => getRowId(row)));
    setSelectedIds((prev) => {
      let changed = false;
      const next = new Set<string>();
      prev.forEach((id) => {
        if (validIds.has(id)) next.add(id);
        else changed = true;
      });
      return changed ? next : prev;
    });
  }, [data, getRowId, selectedIds.size]);

  // Compute tab counts dynamically when not explicitly supplied
  const computedTabs = useMemo(() => {
    if (!tabs || tabs.length === 0) return [];
    return tabs.map((tab) => ({
      ...tab,
      resolvedCount:
        tab.count !== undefined
          ? tab.count
          : tab.predicate
            ? data.filter((row) => tab.predicate!(row)).length
            : data.length,
    }));
  }, [tabs, data]);

  // Apply tab, dropdown filters, search, and sort
  const processedData = useMemo(() => {
    const query = resolvedSearch.trim().toLowerCase();
    const activeTabDef = tabs?.find((t) => t.id === resolvedTab);

    let list = data.filter((row) => {
      if (activeTabDef?.predicate && !activeTabDef.predicate(row)) {
        return false;
      }

      if (filters && filters.length > 0) {
        for (const filter of filters) {
          const val = getFilterValue(filter);
          if (val !== 'all' && !filter.predicate(row, val)) {
            return false;
          }
        }
      }

      if (query && searchAccessor) {
        const hay = searchAccessor(row).toLowerCase();
        if (!hay.includes(query)) return false;
      }

      return true;
    });

    if (sortState) {
      const sortCol = columns.find((c) => c.id === sortState.columnId);
      if (sortCol?.sortValue) {
        const getter = sortCol.sortValue;
        const dir = sortState.direction === 'asc' ? 1 : -1;
        list = [...list].sort((a, b) => compareValues(getter(a), getter(b)) * dir);
      }
    }

    return list;
  }, [
    data,
    tabs,
    resolvedTab,
    filters,
    internalFilterValues,
    resolvedSearch,
    searchAccessor,
    sortState,
    columns,
  ]);

  const hasActiveFilters = useMemo(() => {
    if (resolvedSearch.trim()) return true;
    if (tabs && tabs.length > 0 && resolvedTab !== tabs[0].id) return true;
    if (filters) {
      for (const f of filters) {
        const defaultVal = f.defaultValue ?? f.options[0]?.value ?? 'all';
        if (getFilterValue(f) !== defaultVal) return true;
      }
    }
    return false;
  }, [resolvedSearch, tabs, resolvedTab, filters, internalFilterValues]);

  const handleResetAll = () => {
    if (onSearchChange) onSearchChange('');
    else setInternalSearch('');

    if (tabs && tabs.length > 0) {
      if (onTabChange) onTabChange(tabs[0].id);
      else setInternalTab(tabs[0].id);
    }

    if (filters) {
      const nextDefaults: Record<string, string> = {};
      filters.forEach((f) => {
        const def = f.defaultValue ?? f.options[0]?.value ?? 'all';
        if (f.onChange) f.onChange(def);
        else nextDefaults[f.id] = def;
      });
      setInternalFilterValues((prev) => ({ ...prev, ...nextDefaults }));
    }

    setSortState(defaultSort);
    setPage(1);
    onResetFilters?.();
  };

  // Pagination slice
  const totalItems = processedData.length;
  const totalPages = showPagination ? Math.max(1, Math.ceil(totalItems / pageSize)) : 1;
  const safePage = Math.min(page, totalPages);

  useEffect(() => {
    if (page !== safePage) {
      setPage(safePage);
    }
  }, [page, safePage]);

  const visibleRows = useMemo(() => {
    if (!showPagination) return processedData;
    const start = (safePage - 1) * pageSize;
    return processedData.slice(start, start + pageSize);
  }, [processedData, showPagination, safePage, pageSize]);

  const rangeStart = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const rangeEnd = showPagination ? Math.min(safePage * pageSize, totalItems) : totalItems;

  // Sorting toggle handler
  const handleToggleSort = (column: DataTableColumn<T>) => {
    if (!column.sortValue) return;
    setSortState((prev) => {
      if (!prev || prev.columnId !== column.id) {
        return { columnId: column.id, direction: 'asc' };
      }
      if (prev.direction === 'asc') {
        return { columnId: column.id, direction: 'desc' };
      }
      return null;
    });
    setPage(1);
  };

  // Selection helpers
  const visibleIds = useMemo(
    () => visibleRows.map((row) => getRowId(row)),
    [visibleRows, getRowId]
  );

  const allVisibleSelected =
    selectable &&
    visibleIds.length > 0 &&
    visibleIds.every((id) => selectedIds.has(id));

  const someVisibleSelected =
    selectable &&
    visibleIds.some((id) => selectedIds.has(id)) &&
    !allVisibleSelected;

  const toggleSelectAllVisible = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        visibleIds.forEach((id) => next.delete(id));
      } else {
        visibleIds.forEach((id) => next.add(id));
      }
      return next;
    });
  };

  const toggleRowSelection = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const clearSelection = () => setSelectedIds(new Set());

  const selectedRows = useMemo(
    () => data.filter((row) => selectedIds.has(getRowId(row))),
    [data, selectedIds, getRowId]
  );

  const hasHeaderBar = Boolean(title || subtitle || headerAction);
  const hasToolbarControls =
    searchable ||
    Boolean(filters && filters.length > 0) ||
    Boolean(renderGridCard) ||
    Boolean(toolbarExtra) ||
    hasActiveFilters;

  const rowPad = compact ? 'py-2' : 'py-3';
  const sortableColumns = useMemo(
    () => columns.filter((col) => Boolean(col.sortValue)),
    [columns]
  );

  return (
    <div className="border border-[#E5E5E5] bg-white">
      {/* Header Row */}
      {hasHeaderBar && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E5E5] px-4 sm:px-5 py-4">
          <div className="min-w-0">
            {title && (
              <h2 className="font-[family-name:var(--font-english)] text-base font-bold text-[#061B38] leading-snug">
                {title}{' '}
                <span className="font-normal text-[#777777] tabular-nums">
                  ({totalItems})
                </span>
              </h2>
            )}
            {subtitle && <p className="mt-0.5 text-xs text-[#777777]">{subtitle}</p>}
          </div>
          {headerAction && <div className="shrink-0">{headerAction}</div>}
        </div>
      )}

      {/* Quick Filter Tabs */}
      {computedTabs.length > 0 && (
        <div
          role="tablist"
          aria-label="Quick filters"
          className="flex items-center gap-1 overflow-x-auto border-b border-[#E5E5E5] px-4 py-2"
        >
          {computedTabs.map((tab) => {
            const active = resolvedTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => updateTab(tab.id)}
                className={`inline-flex min-h-[34px] items-center gap-1.5 px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#061B38] text-white'
                    : 'text-[#555555] hover:bg-[#F5F6F7] hover:text-[#061B38]'
                }`}
              >
                <span className="font-[family-name:var(--font-english)]">{tab.label}</span>
                <span
                  className={`font-[family-name:var(--font-english)] tabular-nums text-[11px] ${
                    active ? 'text-neutral-300' : 'text-[#777777]'
                  }`}
                >
                  {tab.resolvedCount}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Search, Filters & View Controls Toolbar */}
      {hasToolbarControls && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E5E5] bg-[#FAFAFA] px-4 py-3">
          <div className="flex flex-1 flex-wrap items-center gap-2.5 min-w-[220px]">
            {searchable && (
              <div className="relative flex-1 min-w-[200px] max-w-md">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#777777]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={resolvedSearch}
                  onChange={(e) => updateSearch(e.target.value)}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className="h-9 w-full border border-[#CCCCCC] bg-white pl-9 pr-8 text-sm text-[#061B38] placeholder:text-[#777777] focus:border-[#F4750E] focus:outline-none"
                />
                {resolvedSearch && (
                  <button
                    type="button"
                    onClick={() => updateSearch('')}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#777777] hover:text-[#061B38]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}

            {filters?.map((filter) => (
              <SearchSelect
                key={filter.id}
                ariaLabel={filter.label}
                value={getFilterValue(filter)}
                onChange={(nextVal) => updateFilterValue(filter, nextVal)}
                options={filter.options}
                searchable={filter.searchable ?? true}
                searchPlaceholder={filter.searchPlaceholder ?? `Search ${filter.label.toLowerCase()}...`}
                size="sm"
                className="min-w-[165px]"
              />
            ))}

            {/* Sort selector for grid view or mobile screens */}
            {sortableColumns.length > 0 && (
              <SearchSelect
                ariaLabel="Sort records"
                value={sortState ? `${sortState.columnId}:${sortState.direction}` : ''}
                onChange={(raw) => {
                  if (!raw) {
                    setSortState(null);
                  } else {
                    const [columnId, direction] = raw.split(':') as [string, 'asc' | 'desc'];
                    setSortState({ columnId, direction });
                  }
                  setPage(1);
                }}
                options={[
                  { value: '', label: 'Default Order' },
                  ...sortableColumns.flatMap((col) => [
                    {
                      value: `${col.id}:asc`,
                      label: `${col.header} (Asc)`,
                      group: col.header,
                    },
                    {
                      value: `${col.id}:desc`,
                      label: `${col.header} (Desc)`,
                      group: col.header,
                    },
                  ]),
                ]}
                searchPlaceholder="Search sort field..."
                size="sm"
                className={`min-w-[165px] ${viewMode === 'table' ? 'md:hidden' : ''}`}
              />
            )}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetAll}
                className="inline-flex h-9 items-center gap-1.5 border border-[#CCCCCC] bg-white px-3 font-[family-name:var(--font-english)] text-xs font-semibold text-[#555555] transition-colors hover:border-[#061B38] hover:text-[#061B38] whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {toolbarExtra}

            {renderGridCard && (
              <div
                role="group"
                aria-label="Toggle layout view"
                className="inline-flex border border-[#CCCCCC] bg-white"
              >
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  aria-pressed={viewMode === 'table'}
                  title="Table view"
                  className={`inline-flex h-9 w-9 items-center justify-center transition-colors ${
                    viewMode === 'table'
                      ? 'bg-[#061B38] text-white'
                      : 'text-[#555555] hover:bg-[#F5F6F7] hover:text-[#061B38]'
                  }`}
                >
                  <List className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-pressed={viewMode === 'grid'}
                  title="Grid view"
                  className={`inline-flex h-9 w-9 items-center justify-center border-l border-[#CCCCCC] transition-colors ${
                    viewMode === 'grid'
                      ? 'bg-[#061B38] text-white'
                      : 'text-[#555555] hover:bg-[#F5F6F7] hover:text-[#061B38]'
                  }`}
                >
                  <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bulk Action Selection Bar */}
      {selectable && selectedRows.length > 0 && bulkActions && bulkActions.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E5E5] bg-[#061B38] px-4 py-2.5 text-white">
          <div className="flex items-center gap-3 text-xs font-[family-name:var(--font-english)]">
            <span className="font-semibold tabular-nums">
              {selectedRows.length} {selectedRows.length === 1 ? 'item' : 'items'} selected
            </span>
            <button
              type="button"
              onClick={clearSelection}
              className="text-neutral-300 underline underline-offset-2 hover:text-white cursor-pointer"
            >
              Clear selection
            </button>
          </div>
          <ActionDropdown
            triggerLabel="Bulk Actions"
            ariaLabel={`Bulk actions for ${selectedRows.length} selected items`}
            align="right"
            size="sm"
            minWidth={204}
            triggerClassName="border-white/25 bg-white text-[#061B38] hover:border-white"
            items={bulkActions.map((action) => ({
              id: action.id,
              label: action.label,
              icon: action.icon,
              color:
                action.color ??
                (action.tone === 'danger'
                  ? 'danger'
                  : action.tone === 'success'
                    ? 'success'
                    : 'default'),
              dividerBefore: action.dividerBefore ?? action.tone === 'danger',
              onClick: () => action.onAction(selectedRows, clearSelection),
            }))}
          />
        </div>
      )}

      {/* Body Content: Empty State / Grid View / Responsive Table */}
      {visibleRows.length === 0 ? (
        <div className="p-10 sm:p-12 text-center">
          {emptyIcon && <div className="mb-3 flex justify-center">{emptyIcon}</div>}
          <p className="text-base font-bold text-[#061B38]">{emptyTitle}</p>
          <p className="mt-1.5 text-sm text-[#777777] max-w-md mx-auto">
            {emptyDescription}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetAll}
                className="inline-flex min-h-[40px] items-center gap-2 border border-[#061B38] bg-white px-4 text-sm font-semibold text-[#061B38] hover:bg-[#F5F6F7]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Reset Filters</span>
              </button>
            )}
            {emptyAction}
          </div>
        </div>
      ) : viewMode === 'grid' && renderGridCard ? (
        <div className={gridClassName}>
          {visibleRows.map((row) => {
            const id = getRowId(row);
            return (
              <div key={id}>
                {renderGridCard(row, {
                  selected: selectedIds.has(id),
                  toggleSelect: () => toggleRowSelection(id),
                  selectable,
                })}
              </div>
            );
          })}
        </div>
      ) : (
        <>
          {/* Mobile Card View (< md) */}
          <div className="divide-y divide-[#E5E5E5] md:hidden">
            {visibleRows.map((row) => {
              const id = getRowId(row);
              const actionsNode = renderActions ? (
                renderActions(row)
              ) : rowActions ? (
                <ActionDropdown
                  ariaLabel={rowActionsLabel ? rowActionsLabel(row) : 'Row actions'}
                  items={rowActions(row)}
                />
              ) : null;

              if (renderMobileCard) {
                return (
                  <div key={id} className="relative">
                    {selectable && (
                      <div className="flex items-center gap-2 border-b border-[#F0F0F0] bg-[#FAFAFA] px-4 py-2">
                        <label className="inline-flex items-center gap-2 text-xs font-medium text-[#555555]">
                          <input
                            type="checkbox"
                            checked={selectedIds.has(id)}
                            onChange={() => toggleRowSelection(id)}
                            className="h-4 w-4 accent-[#F4750E]"
                          />
                          <span>Select</span>
                        </label>
                      </div>
                    )}
                    {renderMobileCard(row, actionsNode)}
                  </div>
                );
              }

              // Default auto-generated responsive mobile card from column definitions
              return (
                <div key={id} className="p-4 space-y-2.5">
                  {selectable && (
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-[#555555]">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(id)}
                        onChange={() => toggleRowSelection(id)}
                        className="h-4 w-4 accent-[#F4750E]"
                      />
                      <span>Select row</span>
                    </label>
                  )}
                  <dl className="space-y-2">
                    {columns
                      .filter((col) => !col.hideOnMobileAuto)
                      .map((col) => (
                        <div
                          key={col.id}
                          className="flex items-start justify-between gap-3 text-sm"
                        >
                          <dt className="font-[family-name:var(--font-english)] text-[11px] font-semibold text-[#777777] shrink-0 pt-0.5">
                            {col.header}
                          </dt>
                          <dd className="min-w-0 text-right">{col.cell(row)}</dd>
                        </div>
                      ))}
                  </dl>
                  {actionsNode && (
                    <div className="flex flex-wrap items-center justify-end gap-1.5 border-t border-[#E5E5E5] pt-2.5">
                      {actionsNode}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Desktop Table View (>= md) */}
          <div className="hidden md:block overflow-x-auto">
            <table className={`w-full ${minTableWidthClass} border-collapse text-left`}>
              <thead>
                <tr className="border-b border-[#E5E5E5] bg-[#F5F6F7] font-[family-name:var(--font-english)] text-[11px] font-bold tracking-wider text-[#555555]">
                  {selectable && (
                    <th className="w-10 py-3 pl-4 pr-2">
                      <input
                        type="checkbox"
                        checked={allVisibleSelected}
                        ref={(el) => {
                          if (el) el.indeterminate = someVisibleSelected;
                        }}
                        onChange={toggleSelectAllVisible}
                        aria-label="Select all rows on this page"
                        className="h-4 w-4 accent-[#F4750E]"
                      />
                    </th>
                  )}

                  {columns.map((col, idx) => {
                    const isSorted = sortState?.columnId === col.id;
                    const ariaSort = isSorted
                      ? sortState.direction === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : col.sortValue
                        ? 'none'
                        : undefined;
                    const alignClass =
                      col.align === 'right'
                        ? 'text-right'
                        : col.align === 'center'
                          ? 'text-center'
                          : 'text-left';
                    const padClass =
                      !selectable && idx === 0
                        ? 'pl-4 pr-3'
                        : !(renderActions || rowActions) && idx === columns.length - 1
                          ? 'pl-3 pr-4'
                          : 'px-3';

                    return (
                      <th
                        key={col.id}
                        aria-sort={ariaSort}
                        className={`py-3 ${padClass} ${alignClass} ${col.widthClass ?? ''} whitespace-nowrap`}
                      >
                        {col.sortValue ? (
                          <button
                            type="button"
                            onClick={() => handleToggleSort(col)}
                            className={`inline-flex items-center gap-1.5 uppercase hover:text-[#061B38] transition-colors ${
                              isSorted ? 'text-[#061B38]' : 'text-[#555555]'
                            }`}
                          >
                            <span>{col.header}</span>
                            {isSorted ? (
                              sortState.direction === 'asc' ? (
                                <ArrowUp className="h-3.5 w-3.5 text-[#F4750E]" aria-hidden="true" />
                              ) : (
                                <ArrowDown className="h-3.5 w-3.5 text-[#F4750E]" aria-hidden="true" />
                              )
                            ) : (
                              <ArrowUpDown className="h-3 w-3 opacity-55" aria-hidden="true" />
                            )}
                          </button>
                        ) : (
                          <span className="uppercase">{col.header}</span>
                        )}
                      </th>
                    );
                  })}

                  {(renderActions || rowActions) && (
                    <th className="py-3 pl-3 pr-4 text-right uppercase whitespace-nowrap">
                      {actionsHeader}
                    </th>
                  )}
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E5E5E5] text-sm">
                {visibleRows.map((row) => {
                  const id = getRowId(row);
                  const isSelected = selectable && selectedIds.has(id);

                  return (
                    <tr
                      key={id}
                      className={`transition-colors ${
                        isSelected
                          ? 'bg-red-50/40'
                          : 'hover:bg-[#F5F6F7]/70'
                      }`}
                    >
                      {selectable && (
                        <td className={`${rowPad} pl-4 pr-2 align-middle`}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleRowSelection(id)}
                            aria-label={`Select row ${id}`}
                            className="h-4 w-4 accent-[#F4750E]"
                          />
                        </td>
                      )}

                      {columns.map((col, idx) => {
                        const alignClass =
                          col.align === 'right'
                            ? 'text-right'
                            : col.align === 'center'
                              ? 'text-center'
                              : 'text-left';
                        const padClass =
                          !selectable && idx === 0
                            ? 'pl-4 pr-3'
                            : !(renderActions || rowActions) && idx === columns.length - 1
                              ? 'pl-3 pr-4'
                              : 'px-3';

                        return (
                          <td
                            key={col.id}
                            className={`${rowPad} ${padClass} align-middle ${alignClass} ${col.cellClassName ?? ''}`}
                          >
                            {col.cell(row)}
                          </td>
                        );
                      })}

                      {(renderActions || rowActions) && (
                        <td
                          className={`${rowPad} pl-3 pr-4 align-middle text-right whitespace-nowrap`}
                        >
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {renderActions ? (
                              renderActions(row)
                            ) : rowActions ? (
                              <ActionDropdown
                                ariaLabel={
                                  rowActionsLabel ? rowActionsLabel(row) : 'Row actions'
                                }
                                items={rowActions(row)}
                              />
                            ) : null}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Pagination Footer */}
      {showPagination && totalItems > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E5E5] bg-[#FAFAFA] px-4 py-3 text-xs text-[#555555]">
          <div className="flex flex-wrap items-center gap-3 font-[family-name:var(--font-english)] tabular-nums">
            <span>
              Showing <strong className="font-semibold text-[#061B38]">{rangeStart}</strong>–
              <strong className="font-semibold text-[#061B38]">{rangeEnd}</strong> of{' '}
              <strong className="font-semibold text-[#061B38]">{totalItems}</strong>
            </span>

            {pageSizeOptions.length > 1 && (
              <div className="inline-flex items-center gap-1.5 text-[#666666]">
                <span>Rows:</span>
                <SearchSelect
                  ariaLabel="Rows per page"
                  value={String(pageSize)}
                  onChange={(nextVal) => {
                    setPageSize(Number(nextVal));
                    setPage(1);
                  }}
                  options={pageSizeOptions.map((size) => ({
                    value: String(size),
                    label: String(size),
                  }))}
                  searchable={false}
                  size="xs"
                  menuPlacement="auto"
                  minMenuWidth={84}
                  className="w-[70px]"
                  triggerClassName="font-semibold tabular-nums"
                />
              </div>
            )}
          </div>

          {totalPages > 1 && (
            <nav aria-label="Table pagination" className="flex items-center gap-1">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage(1)}
                aria-label="First page"
                className="inline-flex h-8 w-8 items-center justify-center border border-[#E5E5E5] bg-white text-[#061B38] hover:border-[#061B38] disabled:opacity-40"
              >
                <ChevronsLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="Previous page"
                className="inline-flex h-8 items-center gap-1 border border-[#E5E5E5] bg-white px-2.5 font-[family-name:var(--font-english)] font-semibold text-[#061B38] hover:border-[#061B38] disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Prev</span>
              </button>

              <div className="hidden sm:flex items-center gap-1">
                {buildPageRange(safePage, totalPages).map((entry, idx) =>
                  entry === 'ellipsis' ? (
                    <span
                      key={`ellipsis-${idx}`}
                      className="inline-flex h-8 w-7 items-center justify-center text-[#777777]"
                    >
                      …
                    </span>
                  ) : (
                    <button
                      key={entry}
                      type="button"
                      onClick={() => setPage(entry)}
                      aria-current={entry === safePage ? 'page' : undefined}
                      className={`inline-flex h-8 min-w-[32px] items-center justify-center border px-2 font-[family-name:var(--font-english)] font-semibold tabular-nums transition-colors ${
                        entry === safePage
                          ? 'border-[#F4750E] bg-[#F4750E] text-white'
                          : 'border-[#E5E5E5] bg-white text-[#061B38] hover:border-[#061B38]'
                      }`}
                    >
                      {entry}
                    </button>
                  )
                )}
              </div>

              <span className="sm:hidden px-2 font-[family-name:var(--font-english)] font-semibold text-[#061B38] tabular-nums">
                {safePage} / {totalPages}
              </span>

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Next page"
                className="inline-flex h-8 items-center gap-1 border border-[#E5E5E5] bg-white px-2.5 font-[family-name:var(--font-english)] font-semibold text-[#061B38] hover:border-[#061B38] disabled:opacity-40"
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage(totalPages)}
                aria-label="Last page"
                className="inline-flex h-8 w-8 items-center justify-center border border-[#E5E5E5] bg-white text-[#061B38] hover:border-[#061B38] disabled:opacity-40"
              >
                <ChevronsRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </nav>
          )}
        </div>
      )}
    </div>
  );
}
