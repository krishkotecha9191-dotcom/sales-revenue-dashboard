import { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  X,
} from 'lucide-react';
import { SalesRecord, SortConfig } from '../types/sales';
import { formatCurrency, formatNumber, formatPct } from '../utils/analytics';
import { exportToCsv, exportToExcel } from '../utils/fileParsers';

interface DataExplorerViewProps {
  records: SalesRecord[];
  datasetName: string;
}

const PAGE_SIZE = 20;

export function DataExplorerView({ records, datasetName }: DataExplorerViewProps) {
  const [sort, setSort] = useState<SortConfig>({ key: 'date', direction: 'desc' });
  const [page, setPage] = useState(1);
  const [selectedRecord, setSelectedRecord] = useState<SalesRecord | null>(null);

  const sorted = useMemo(() => {
    const copy = [...records];
    copy.sort((a, b) => {
      const av = a[sort.key];
      const bv = b[sort.key];
      if (typeof av === 'number' && typeof bv === 'number') {
        return sort.direction === 'asc' ? av - bv : bv - av;
      }
      return sort.direction === 'asc'
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
    return copy;
  }, [records, sort]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = sorted.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleSort = (key: keyof SalesRecord) => {
    setPage(1);
    setSort((prev) =>
      prev.key === key
        ? { key, direction: prev.direction === 'desc' ? 'asc' : 'desc' }
        : { key, direction: 'desc' }
    );
  };

  const fileSlug = datasetName.toLowerCase().replace(/[^a-z0-9]+/g, '_');

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Filtered Sales Transactions
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
              {formatNumber(records.length)} rows · Click any transaction to inspect full record details
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => exportToCsv(sorted, `${fileSlug}.csv`)}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => exportToExcel(sorted, `${fileSlug}.xlsx`)}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium transition-colors whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Export Excel
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-400 font-medium">
                {[
                  { key: 'orderId', label: 'Order ID', align: 'left' },
                  { key: 'date', label: 'Date', align: 'left' },
                  { key: 'product', label: 'Product', align: 'left' },
                  { key: 'category', label: 'Category', align: 'left' },
                  { key: 'region', label: 'Region', align: 'left' },
                  { key: 'channel', label: 'Channel', align: 'left' },
                  { key: 'units', label: 'Units', align: 'right' },
                  { key: 'revenue', label: 'Revenue', align: 'right' },
                  { key: 'profit', label: 'Profit', align: 'right' },
                  { key: 'status', label: 'Status', align: 'left' },
                ].map((col) => (
                  <th
                    key={col.key}
                    className={`py-3 px-4 whitespace-nowrap ${
                      col.align === 'right' ? 'text-right' : 'text-left'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSort(col.key as keyof SalesRecord)}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100"
                    >
                      {col.label}
                      <ArrowUpDown className="w-3 h-3 opacity-60" />
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {pageRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={10}
                    className="py-12 text-center text-sm text-slate-500 dark:text-slate-400"
                  >
                    No matching transactions found.
                  </td>
                </tr>
              ) : (
                pageRows.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => setSelectedRecord(row)}
                    className="h-10 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-4 font-mono tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {row.orderId}
                    </td>
                    <td className="px-4 font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {row.date}
                    </td>
                    <td className="px-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap max-w-[200px] truncate">
                      {row.product}
                    </td>
                    <td className="px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {row.category}
                    </td>
                    <td className="px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {row.region}
                    </td>
                    <td className="px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {row.channel}
                    </td>
                    <td className="px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {formatNumber(row.units)}
                    </td>
                    <td className="px-4 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {formatCurrency(row.revenue)}
                    </td>
                    <td className="px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {formatCurrency(row.profit)}
                    </td>
                    <td className="px-4 whitespace-nowrap">
                      <span
                        className={`font-medium ${
                          row.status === 'Completed'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : row.status === 'Pending'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-6 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
          <span className="font-mono tabular-nums">
            Page {safePage} of {totalPages} · Showing {pageRows.length} of {sorted.length}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Record inspection drawer */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Close transaction details"
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px]"
            onClick={() => setSelectedRecord(null)}
          />
          <aside className="relative z-10 w-full max-w-md bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full overflow-y-auto p-6 space-y-6">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  {selectedRecord.orderId} · {selectedRecord.date}
                </p>
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100 mt-1">
                  {selectedRecord.product}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                aria-label="Close panel"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Revenue</dt>
                <dd className="font-mono tabular-nums text-lg font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                  {formatCurrency(selectedRecord.revenue)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Gross Profit</dt>
                <dd className="font-mono tabular-nums text-lg font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">
                  {formatCurrency(selectedRecord.profit)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Cost of Goods</dt>
                <dd className="font-mono tabular-nums text-slate-800 dark:text-slate-200 mt-0.5">
                  {formatCurrency(selectedRecord.cost)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Margin</dt>
                <dd className="font-mono tabular-nums text-slate-800 dark:text-slate-200 mt-0.5">
                  {formatPct(
                    selectedRecord.revenue > 0
                      ? (selectedRecord.profit / selectedRecord.revenue) * 100
                      : 0
                  )}
                </dd>
              </div>
            </dl>

            <dl className="divide-y divide-slate-100 dark:divide-slate-800 text-sm border-t border-slate-200 dark:border-slate-800">
              {[
                ['SKU', selectedRecord.sku],
                ['Category', selectedRecord.category],
                ['Units Sold', formatNumber(selectedRecord.units)],
                ['Unit Price', formatCurrency(selectedRecord.unitPrice)],
                ['Discount', formatPct(selectedRecord.discountPct)],
                ['Region', selectedRecord.region],
                ['Country', selectedRecord.country],
                ['Sales Channel', selectedRecord.channel],
                ['Customer Segment', selectedRecord.segment],
                ['Customer', selectedRecord.customer],
                ['Sales Rep', selectedRecord.salesRep],
                ['Order Status', selectedRecord.status],
              ].map(([label, val]) => (
                <div key={label} className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-xs text-slate-500 dark:text-slate-400">{label}</dt>
                  <dd className="font-medium text-slate-900 dark:text-slate-100 text-right">
                    {val}
                  </dd>
                </div>
              ))}
            </dl>
          </aside>
        </div>
      )}
    </div>
  );
}
