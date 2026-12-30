import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { ArrowUpDown } from 'lucide-react';
import { FilterState, SalesRecord } from '../types/sales';
import {
  formatCurrency,
  formatNumber,
  formatPct,
  groupByDimension,
} from '../utils/analytics';

interface ProductsViewProps {
  records: SalesRecord[];
  filters: FilterState;
  onUpdateFilters: (next: FilterState) => void;
  darkMode: boolean;
}

type SortKey = 'revenue' | 'profit' | 'marginPct' | 'units' | 'sharePct';

export function ProductsView({
  records,
  filters,
  onUpdateFilters,
  darkMode,
}: ProductsViewProps) {
  const [sortKey, setSortKey] = useState<SortKey>('revenue');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const products = useMemo(() => {
    const raw = groupByDimension(records, 'product');
    return [...raw].sort((a, b) => {
      const diff = a[sortKey] - b[sortKey];
      return sortDir === 'desc' ? -diff : diff;
    });
  }, [records, sortKey, sortDir]);

  const categories = useMemo(() => groupByDimension(records, 'category'), [records]);

  // Pareto cumulative revenue share curve
  const paretoData = useMemo(() => {
    const sortedByRev = groupByDimension(records, 'product');
    let cumulative = 0;
    return sortedByRev.map((p) => {
      cumulative += p.sharePct;
      return {
        name: p.name.length > 16 ? `${p.name.slice(0, 15)}…` : p.name,
        fullName: p.name,
        revenue: p.revenue,
        cumulativePct: Math.min(100, Math.round(cumulative * 10) / 10),
      };
    });
  }, [records]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const toggleProduct = (name: string) => {
    const next = filters.products.includes(name) ? [] : [name];
    onUpdateFilters({ ...filters, products: next });
  };

  const axisColor = darkMode ? '#94a3b8' : '#64748b';
  const gridColor = darkMode ? '#1e293b' : '#e2e8f0';
  const tooltipBg = darkMode ? '#0f172a' : '#ffffff';
  const tooltipBorder = darkMode ? '#334155' : '#cbd5e1';
  const tooltipText = darkMode ? '#f1f5f9' : '#0f172a';

  return (
    <div className="space-y-6">
      {/* Row 1: Category comparison + Pareto curve */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <div className="pb-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Category Revenue & Gross Profit
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Compare sales volume against retained gross profit per line
            </p>
          </div>
          <div className="h-[290px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categories} margin={{ top: 8, right: 12, left: 4, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: axisColor }} stroke={gridColor} />
                <YAxis
                  tickFormatter={(v) => formatCurrency(v, true)}
                  tick={{ fontSize: 11, fill: axisColor }}
                  stroke={gridColor}
                  width={62}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    color: tooltipText,
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  formatter={(v: unknown, name: unknown) => [formatCurrency(Number(v)), String(name)]}
                />
                <Bar dataKey="revenue" name="Revenue" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="profit" name="Profit" fill="#0f766e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <div className="pb-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Revenue Concentration (Pareto)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Cumulative contribution share across top products
            </p>
          </div>
          <div className="h-[290px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={paretoData} margin={{ top: 8, right: 12, left: 4, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10, fill: axisColor }}
                  stroke={gridColor}
                  interval={0}
                  angle={-22}
                  textAnchor="end"
                  height={56}
                />
                <YAxis
                  yAxisId="left"
                  tickFormatter={(v) => formatCurrency(v, true)}
                  tick={{ fontSize: 11, fill: axisColor }}
                  stroke={gridColor}
                  width={58}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 11, fill: axisColor }}
                  stroke={gridColor}
                  width={44}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    color: tooltipText,
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  yAxisId="left"
                  dataKey="revenue"
                  name="Revenue"
                  fill="#2563eb"
                  radius={[4, 4, 0, 0]}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="cumulativePct"
                  name="Cumulative Share (%)"
                  stroke="#d97706"
                  strokeWidth={2.2}
                  dot={{ r: 3 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2: Units vs Margin Scatter Matrix */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <div className="pb-4">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Volume vs. Profit Margin Matrix
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Bubble size represents total revenue · Identify high-volume low-margin opportunities
          </p>
        </div>
        <div className="h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 10, right: 20, bottom: 10, left: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
              <XAxis
                type="number"
                dataKey="units"
                name="Units Sold"
                tick={{ fontSize: 11, fill: axisColor }}
                stroke={gridColor}
              />
              <YAxis
                type="number"
                dataKey="marginPct"
                name="Margin"
                unit="%"
                tick={{ fontSize: 11, fill: axisColor }}
                stroke={gridColor}
                width={52}
              />
              <ZAxis type="number" dataKey="revenue" range={[90, 900]} name="Revenue" />
              <Tooltip
                cursor={{ strokeDasharray: '3 3' }}
                contentStyle={{
                  backgroundColor: tooltipBg,
                  borderColor: tooltipBorder,
                  color: tooltipText,
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
                formatter={(val: unknown, name: unknown) => {
                  const n = String(name);
                  if (n === 'Revenue') return [formatCurrency(Number(val)), n];
                  if (n === 'Margin') return [formatPct(Number(val)), n];
                  return [formatNumber(Number(val)), n];
                }}
                labelFormatter={(_, payload) =>
                  payload?.[0]?.payload?.name ?? 'Product'
                }
              />
              <Scatter data={products} fill="#1d4ed8" fillOpacity={0.78}>
                {products.map((p) => (
                  <Cell
                    key={p.name}
                    fill={
                      p.marginPct >= 45
                        ? '#0f766e'
                        : p.marginPct >= 33
                          ? '#1d4ed8'
                          : '#d97706'
                    }
                  />
                ))}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Row 3: Sortable Product Performance Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Product Performance Breakdown
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Click any row to cross-filter the dashboard by that product
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {products.length} products
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-medium text-slate-600 dark:text-slate-400">
                <th className="py-3 px-6 text-left">Product</th>
                <th className="py-3 px-4 text-left">Category</th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('units')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100"
                  >
                    Units <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('revenue')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100"
                  >
                    Revenue <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('profit')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100"
                  >
                    Profit <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('marginPct')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100"
                  >
                    Margin <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-6 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('sharePct')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100"
                  >
                    Share <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {products.map((p) => {
                const selected = filters.products.includes(p.name);
                return (
                  <tr
                    key={p.name}
                    onClick={() => toggleProduct(p.name)}
                    className={`h-11 cursor-pointer transition-colors ${
                      selected
                        ? 'bg-blue-50 dark:bg-blue-950/40'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="px-6 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {p.name}
                    </td>
                    <td className="px-4 text-slate-500 dark:text-slate-400 text-xs whitespace-nowrap">
                      {p.category}
                    </td>
                    <td className="px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {formatNumber(p.units)}
                    </td>
                    <td className="px-4 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                      {formatCurrency(p.revenue)}
                    </td>
                    <td className="px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {formatCurrency(p.profit)}
                    </td>
                    <td
                      className={`px-4 text-right font-mono tabular-nums font-medium ${
                        p.marginPct >= 45
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : p.marginPct < 30
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {formatPct(p.marginPct)}
                    </td>
                    <td className="px-6 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {formatPct(p.sharePct)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
