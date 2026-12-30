import { RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { DatePreset, FilterState, OrderStatus } from '../types/sales';

interface SlicerBarProps {
  filters: FilterState;
  onChange: (next: FilterState) => void;
  onReset: () => void;
  regionOptions: string[];
  categoryOptions: string[];
  channelOptions: string[];
  segmentOptions: string[];
  minDate: string;
  maxDate: string;
}

const DATE_PRESETS: { id: DatePreset; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'q1', label: 'Q1' },
  { id: 'q2', label: 'Q2' },
  { id: 'q3', label: 'Q3' },
  { id: 'q4', label: 'Q4' },
  { id: 'last90', label: 'Last 90d' },
];

const STATUS_OPTIONS: OrderStatus[] = ['Completed', 'Pending', 'Refunded'];

function toggleSingleSelect(current: string[], value: string): string[] {
  if (!value) return [];
  return [value];
}

export function SlicerBar({
  filters,
  onChange,
  onReset,
  regionOptions,
  categoryOptions,
  channelOptions,
  segmentOptions,
  minDate,
  maxDate,
}: SlicerBarProps) {
  const activeTokens: { key: string; label: string; clear: () => void }[] = [];

  filters.regions.forEach((r) =>
    activeTokens.push({
      key: `region-${r}`,
      label: `Region: ${r}`,
      clear: () => onChange({ ...filters, regions: filters.regions.filter((v) => v !== r) }),
    })
  );
  filters.categories.forEach((c) =>
    activeTokens.push({
      key: `cat-${c}`,
      label: `Category: ${c}`,
      clear: () => onChange({ ...filters, categories: filters.categories.filter((v) => v !== c) }),
    })
  );
  filters.channels.forEach((ch) =>
    activeTokens.push({
      key: `ch-${ch}`,
      label: `Channel: ${ch}`,
      clear: () => onChange({ ...filters, channels: filters.channels.filter((v) => v !== ch) }),
    })
  );
  filters.segments.forEach((seg) =>
    activeTokens.push({
      key: `seg-${seg}`,
      label: `Segment: ${seg}`,
      clear: () => onChange({ ...filters, segments: filters.segments.filter((v) => v !== seg) }),
    })
  );
  filters.statuses.forEach((st) =>
    activeTokens.push({
      key: `st-${st}`,
      label: `Status: ${st}`,
      clear: () => onChange({ ...filters, statuses: filters.statuses.filter((v) => v !== st) }),
    })
  );
  filters.products.forEach((p) =>
    activeTokens.push({
      key: `prod-${p}`,
      label: `Product: ${p}`,
      clear: () => onChange({ ...filters, products: filters.products.filter((v) => v !== p) }),
    })
  );
  filters.salesReps.forEach((rep) =>
    activeTokens.push({
      key: `rep-${rep}`,
      label: `Rep: ${rep}`,
      clear: () => onChange({ ...filters, salesReps: filters.salesReps.filter((v) => v !== rep) }),
    })
  );

  const hasAnyFilter =
    activeTokens.length > 0 ||
    filters.datePreset !== 'all' ||
    filters.search.trim().length > 0;

  return (
    <section
      aria-label="Interactive filters and slicers"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3"
    >
      {/* Top row: Date range segmented control + search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 mr-1 whitespace-nowrap shrink-0">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Period
          </span>
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            {DATE_PRESETS.map((p) => {
              const active = filters.datePreset === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onChange({ ...filters, datePreset: p.id })}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    active
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <label htmlFor="slicer-start-date" className="sr-only">
              Start date
            </label>
            <input
              id="slicer-start-date"
              type="date"
              value={filters.datePreset === 'custom' ? filters.startDate : minDate}
              min={minDate}
              max={maxDate}
              onChange={(e) =>
                onChange({
                  ...filters,
                  datePreset: 'custom',
                  startDate: e.target.value,
                  endDate: filters.endDate || maxDate,
                })
              }
              className="h-8 px-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 font-mono tabular-nums text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            />
            <span className="text-slate-400">to</span>
            <label htmlFor="slicer-end-date" className="sr-only">
              End date
            </label>
            <input
              id="slicer-end-date"
              type="date"
              value={filters.datePreset === 'custom' ? filters.endDate : maxDate}
              min={minDate}
              max={maxDate}
              onChange={(e) =>
                onChange({
                  ...filters,
                  datePreset: 'custom',
                  startDate: filters.startDate || minDate,
                  endDate: e.target.value,
                })
              }
              className="h-8 px-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 font-mono tabular-nums text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            />
          </div>
        </div>

        <div className="relative w-full lg:w-64 shrink-0">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <label htmlFor="slicer-search" className="sr-only">
            Search orders, products, customers
          </label>
          <input
            id="slicer-search"
            type="search"
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            placeholder="Search order, SKU, product..."
            className="w-full h-9 pl-8 pr-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          />
        </div>
      </div>

      {/* Slicer dropdown row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-1">
        <select
          aria-label="Filter by region"
          value={filters.regions.length === 1 ? filters.regions[0] : ''}
          onChange={(e) =>
            onChange({ ...filters, regions: toggleSingleSelect(filters.regions, e.target.value) })
          }
          className="h-9 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <option value="">All Regions</option>
          {regionOptions.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by category"
          value={filters.categories.length === 1 ? filters.categories[0] : ''}
          onChange={(e) =>
            onChange({
              ...filters,
              categories: toggleSingleSelect(filters.categories, e.target.value),
            })
          }
          className="h-9 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <option value="">All Categories</option>
          {categoryOptions.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by channel"
          value={filters.channels.length === 1 ? filters.channels[0] : ''}
          onChange={(e) =>
            onChange({ ...filters, channels: toggleSingleSelect(filters.channels, e.target.value) })
          }
          className="h-9 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <option value="">All Channels</option>
          {channelOptions.map((ch) => (
            <option key={ch} value={ch}>
              {ch}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by customer segment"
          value={filters.segments.length === 1 ? filters.segments[0] : ''}
          onChange={(e) =>
            onChange({ ...filters, segments: toggleSingleSelect(filters.segments, e.target.value) })
          }
          className="h-9 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <option value="">All Segments</option>
          {segmentOptions.map((seg) => (
            <option key={seg} value={seg}>
              {seg}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by order status"
          value={filters.statuses.length === 1 ? filters.statuses[0] : ''}
          onChange={(e) =>
            onChange({
              ...filters,
              statuses: e.target.value ? [e.target.value as OrderStatus] : [],
            })
          }
          className="h-9 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={onReset}
          disabled={!hasAnyFilter}
          className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Filters</span>
        </button>
      </div>

      {/* Removable active slicer selections */}
      {activeTokens.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <span className="text-xs text-slate-500 dark:text-slate-400">Active slices:</span>
          {activeTokens.map((tok) => (
            <button
              key={tok.key}
              type="button"
              onClick={tok.clear}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950/70 dark:text-blue-300 dark:hover:bg-blue-900/60 transition-colors"
            >
              <span>{tok.label}</span>
              <X className="w-3 h-3" />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
