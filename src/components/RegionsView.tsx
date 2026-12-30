import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { FilterState, SalesRecord } from '../types/sales';
import {
  formatCurrency,
  formatNumber,
  formatPct,
  groupByDimension,
} from '../utils/analytics';

interface RegionsViewProps {
  records: SalesRecord[];
  filters: FilterState;
  onUpdateFilters: (next: FilterState) => void;
  darkMode: boolean;
}

const COLORS = ['#1d4ed8', '#0284c7', '#0f766e', '#d97706', '#64748b'];

export function RegionsView({
  records,
  filters,
  onUpdateFilters,
  darkMode,
}: RegionsViewProps) {
  const regions = useMemo(() => groupByDimension(records, 'region'), [records]);
  const countries = useMemo(() => groupByDimension(records, 'country').slice(0, 10), [records]);
  const channels = useMemo(() => groupByDimension(records, 'channel'), [records]);
  const segments = useMemo(() => groupByDimension(records, 'segment'), [records]);
  const reps = useMemo(() => groupByDimension(records, 'salesRep'), [records]);

  const maxRepRev = reps[0]?.revenue ?? 1;

  const axisColor = darkMode ? '#94a3b8' : '#64748b';
  const gridColor = darkMode ? '#1e293b' : '#e2e8f0';
  const tooltipBg = darkMode ? '#0f172a' : '#ffffff';
  const tooltipBorder = darkMode ? '#334155' : '#cbd5e1';
  const tooltipText = darkMode ? '#f1f5f9' : '#0f172a';

  const toggleRep = (name: string) => {
    const next = filters.salesReps.includes(name) ? [] : [name];
    onUpdateFilters({ ...filters, salesReps: next });
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <div className="pb-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Regional Revenue & Profit
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Gross sales and profit contribution across active territories
            </p>
          </div>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={regions} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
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
              Top Markets by Country
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Highest-grossing country markets in selected period
            </p>
          </div>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={countries}
                layout="vertical"
                margin={{ top: 0, right: 18, left: 4, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={(v) => formatCurrency(v, true)}
                  tick={{ fontSize: 11, fill: axisColor }}
                  stroke={gridColor}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={108}
                  tick={{ fontSize: 11, fill: axisColor }}
                  stroke={gridColor}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    color: tooltipText,
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  formatter={(v: unknown) => [formatCurrency(Number(valOrNum(v))), 'Revenue']}
                />
                <Bar dataKey="revenue" radius={[0, 4, 4, 0]}>
                  {countries.map((c, idx) => (
                    <Cell
                      key={c.name}
                      fill={COLORS[idx % COLORS.length]}
                      fillOpacity={0.88}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Channels & Customer Segments */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Channel Efficiency
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
            Order count, average order value, and margin comparison
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-2 text-left">Channel</th>
                  <th className="py-2 text-right">Orders</th>
                  <th className="py-2 text-right">AOV</th>
                  <th className="py-2 text-right">Margin</th>
                  <th className="py-2 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {channels.map((ch) => (
                  <tr key={ch.name} className="h-10">
                    <td className="font-medium text-slate-900 dark:text-slate-100">{ch.name}</td>
                    <td className="text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {formatNumber(ch.orders)}
                    </td>
                    <td className="text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {formatCurrency(ch.avgOrderValue)}
                    </td>
                    <td className="text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {formatPct(ch.marginPct)}
                    </td>
                    <td className="text-right font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                      {formatCurrency(ch.revenue, true)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Customer Segment Contribution
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
            Revenue concentration across buyer segments
          </p>
          <div className="space-y-4">
            {segments.map((seg, i) => (
              <div key={seg.name} className="space-y-1.5">
                <div className="flex items-baseline justify-between text-sm">
                  <span className="font-medium text-slate-900 dark:text-slate-100">{seg.name}</span>
                  <span className="font-mono tabular-nums text-xs text-slate-600 dark:text-slate-400">
                    {formatCurrency(seg.revenue)} · {formatPct(seg.sharePct)}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.max(3, seg.sharePct)}%`,
                      backgroundColor: COLORS[i % COLORS.length],
                    }}
                  />
                </div>
                <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {seg.orders} orders · Avg deal {formatCurrency(seg.avgOrderValue)} · {formatPct(seg.marginPct)} margin
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Sales Rep Leaderboard */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Sales Representative Leaderboard
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Click a representative to isolate their orders across all charts
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-medium text-slate-600 dark:text-slate-400">
                <th className="py-3 px-6 text-left">Representative</th>
                <th className="py-3 px-4 text-left">Region</th>
                <th className="py-3 px-4 text-right">Orders</th>
                <th className="py-3 px-4 text-right">Units</th>
                <th className="py-3 px-4 text-right">Margin</th>
                <th className="py-3 px-4 text-left w-48">Relative Volume</th>
                <th className="py-3 px-6 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {reps.map((rep) => {
                const selected = filters.salesReps.includes(rep.name);
                return (
                  <tr
                    key={rep.name}
                    onClick={() => toggleRep(rep.name)}
                    className={`h-11 cursor-pointer transition-colors ${
                      selected
                        ? 'bg-blue-50 dark:bg-blue-950/40'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="px-6 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {rep.name}
                    </td>
                    <td className="px-4 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {rep.region}
                    </td>
                    <td className="px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {formatNumber(rep.orders)}
                    </td>
                    <td className="px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {formatNumber(rep.units)}
                    </td>
                    <td className="px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {formatPct(rep.marginPct)}
                    </td>
                    <td className="px-4">
                      <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-blue-700"
                          style={{ width: `${Math.max(4, (rep.revenue / maxRepRev) * 100)}%` }}
                        />
                      </div>
                    </td>
                    <td className="px-6 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                      {formatCurrency(rep.revenue)}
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

function valOrNum(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}
