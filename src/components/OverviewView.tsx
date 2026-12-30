import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowDownRight, ArrowUpRight, Minus, RotateCcw } from 'lucide-react';
import {
  FilterState,
  InsightItem,
  KpiSummary,
  SalesRecord,
  TimeGranularity,
} from '../types/sales';
import {
  buildTimeSeries,
  formatCurrency,
  formatNumber,
  formatPct,
  groupByDimension,
} from '../utils/analytics';

interface OverviewViewProps {
  records: SalesRecord[];
  kpis: KpiSummary;
  insights: InsightItem[];
  filters: FilterState;
  onUpdateFilters: (next: FilterState) => void;
  onResetFilters: () => void;
  onViewAllProducts: () => void;
  darkMode: boolean;
}

const CHART_COLORS = ['#1d4ed8', '#0284c7', '#0f766e', '#d97706', '#64748b'];

function DeltaBadge({
  value,
  suffix = '%',
  comparisonLabel,
}: {
  value: number | null;
  suffix?: string;
  comparisonLabel: string;
}) {
  if (value === null || !Number.isFinite(value)) {
    return (
      <span className="text-xs text-slate-400 dark:text-slate-500">No prior baseline</span>
    );
  }
  const isUp = value > 0.05;
  const isDown = value < -0.05;
  const Icon = isUp ? ArrowUpRight : isDown ? ArrowDownRight : Minus;
  const colorClass = isUp
    ? 'text-emerald-700 dark:text-emerald-400'
    : isDown
      ? 'text-rose-700 dark:text-rose-400'
      : 'text-slate-500 dark:text-slate-400';

  return (
    <div className="flex items-center gap-1.5 text-xs">
      <span className={`inline-flex items-center gap-0.5 font-mono tabular-nums font-medium ${colorClass}`}>
        <Icon className="w-3.5 h-3.5" />
        {value > 0 ? '+' : ''}
        {value.toFixed(1)}
        {suffix}
      </span>
      <span className="text-slate-400 dark:text-slate-500">{comparisonLabel}</span>
    </div>
  );
}

export function OverviewView({
  records,
  kpis,
  insights,
  filters,
  onUpdateFilters,
  onResetFilters,
  onViewAllProducts,
  darkMode,
}: OverviewViewProps) {
  const [granularity, setGranularity] = useState<TimeGranularity>('month');
  const [chartType, setChartType] = useState<'area' | 'bar' | 'line'>('area');
  const [showMovingAvg, setShowMovingAvg] = useState(true);

  const timeSeries = useMemo(() => buildTimeSeries(records, granularity), [records, granularity]);
  const topProducts = useMemo(() => groupByDimension(records, 'product').slice(0, 7), [records]);
  const regions = useMemo(() => groupByDimension(records, 'region'), [records]);
  const channels = useMemo(() => groupByDimension(records, 'channel'), [records]);

  const axisColor = darkMode ? '#94a3b8' : '#64748b';
  const gridColor = darkMode ? '#1e293b' : '#e2e8f0';
  const tooltipBg = darkMode ? '#0f172a' : '#ffffff';
  const tooltipBorder = darkMode ? '#334155' : '#cbd5e1';
  const tooltipText = darkMode ? '#f1f5f9' : '#0f172a';

  const toggleFilterValue = (key: 'regions' | 'channels' | 'products', value: string) => {
    const current = filters[key];
    const next = current.includes(value) ? current.filter((v) => v !== value) : [value];
    onUpdateFilters({ ...filters, [key]: next });
  };

  if (records.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
          No orders match your current slicers
        </h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          Adjust the date window, search query, or active region/category slices to restore revenue analytics.
        </p>
        <button
          type="button"
          onClick={onResetFilters}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
          Reset All Filters
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Strip — flat single-elevation row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium">Total Sales (Revenue)</span>
            <span className="font-mono tabular-nums">{kpis.orderCount} orders</span>
          </div>
          <p className="font-mono tabular-nums text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {formatCurrency(kpis.totalRevenue, kpis.totalRevenue >= 1_000_000)}
          </p>
          <DeltaBadge value={kpis.revenueDeltaPct} comparisonLabel={kpis.comparisonLabel} />
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium">Gross Profit</span>
            <span className="font-mono tabular-nums">Excl. refunds</span>
          </div>
          <p className="font-mono tabular-nums text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {formatCurrency(kpis.totalProfit, kpis.totalProfit >= 1_000_000)}
          </p>
          <DeltaBadge value={kpis.profitDeltaPct} comparisonLabel={kpis.comparisonLabel} />
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium">Profit Margin</span>
            <span className="font-mono tabular-nums">Avg disc {formatPct(kpis.avgDiscountPct)}</span>
          </div>
          <p className="font-mono tabular-nums text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {formatPct(kpis.profitMarginPct)}
          </p>
          <DeltaBadge
            value={kpis.marginDeltaPts}
            suffix=" pts"
            comparisonLabel={kpis.comparisonLabel}
          />
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium">Units Sold</span>
            <span className="font-mono tabular-nums">{kpis.completedOrders} completed</span>
          </div>
          <p className="font-mono tabular-nums text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {formatNumber(kpis.totalUnits)}
          </p>
          <DeltaBadge value={kpis.unitsDeltaPct} comparisonLabel={kpis.comparisonLabel} />
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-3 sm:col-span-2 xl:col-span-1">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium">Avg Order Value</span>
            <span className="font-mono tabular-nums">{kpis.refundedOrders} refunded</span>
          </div>
          <p className="font-mono tabular-nums text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {formatCurrency(kpis.avgOrderValue)}
          </p>
          <DeltaBadge value={kpis.aovDeltaPct} comparisonLabel={kpis.comparisonLabel} />
        </div>
      </div>

      {/* Main Revenue Trend Chart + Business Insights */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-stretch">
        <div className="xl:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Revenue & Profit Trend
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {timeSeries.length} periods · Recognized revenue excluding refunded orders
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                {(['week', 'month', 'quarter'] as TimeGranularity[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGranularity(g)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize transition-colors ${
                      granularity === g
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
              <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                {(['area', 'bar', 'line'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setChartType(t)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize transition-colors ${
                      chartType === t
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setShowMovingAvg((prev) => !prev)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  showMovingAvg
                    ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700/70 dark:bg-amber-950/50 dark:text-amber-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                3P Avg
              </button>
            </div>
          </div>

          <div className="h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              {chartType === 'bar' ? (
                <BarChart data={timeSeries} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: axisColor }} stroke={gridColor} />
                  <YAxis
                    tickFormatter={(v) => formatCurrency(v, true)}
                    tick={{ fontSize: 11, fill: axisColor }}
                    stroke={gridColor}
                    width={64}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: tooltipBg,
                      borderColor: tooltipBorder,
                      color: tooltipText,
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    formatter={(val: unknown, name: unknown) => [
                      formatCurrency(Number(val)),
                      String(name),
                    ]}
                  />
                  <Bar dataKey="revenue" name="Revenue" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="profit" name="Gross Profit" fill="#0f766e" radius={[4, 4, 0, 0]} />
                </BarChart>
              ) : chartType === 'line' ? (
                <ComposedChart data={timeSeries} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: axisColor }} stroke={gridColor} />
                  <YAxis
                    tickFormatter={(v) => formatCurrency(v, true)}
                    tick={{ fontSize: 11, fill: axisColor }}
                    stroke={gridColor}
                    width={64}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: tooltipBg,
                      borderColor: tooltipBorder,
                      color: tooltipText,
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    formatter={(val: unknown, name: unknown) => [
                      formatCurrency(Number(val)),
                      String(name),
                    ]}
                  />
                  <Line
                    type="monotone"
                    dataKey="revenue"
                    name="Revenue"
                    stroke="#1d4ed8"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="profit"
                    name="Gross Profit"
                    stroke="#0f766e"
                    strokeWidth={2}
                    dot={{ r: 2.5 }}
                  />
                  {showMovingAvg && (
                    <Line
                      type="monotone"
                      dataKey="movingAvgRevenue"
                      name="3-Period Avg"
                      stroke="#d97706"
                      strokeWidth={1.75}
                      strokeDasharray="5 4"
                      dot={false}
                    />
                  )}
                </ComposedChart>
              ) : (
                <AreaChart data={timeSeries} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1d4ed8" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#1d4ed8" stopOpacity={0.01} />
                    </linearGradient>
                    <linearGradient id="profitFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0f766e" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#0f766e" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: axisColor }} stroke={gridColor} />
                  <YAxis
                    tickFormatter={(v) => formatCurrency(v, true)}
                    tick={{ fontSize: 11, fill: axisColor }}
                    stroke={gridColor}
                    width={64}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: tooltipBg,
                      borderColor: tooltipBorder,
                      color: tooltipText,
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    formatter={(val: unknown, name: unknown) => [
                      formatCurrency(Number(val)),
                      String(name),
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    name="Revenue"
                    stroke="#1d4ed8"
                    strokeWidth={2}
                    fill="url(#revFill)"
                  />
                  <Area
                    type="monotone"
                    dataKey="profit"
                    name="Gross Profit"
                    stroke="#0f766e"
                    strokeWidth={2}
                    fill="url(#profitFill)"
                  />
                  {showMovingAvg && (
                    <Line
                      type="monotone"
                      dataKey="movingAvgRevenue"
                      name="3-Period Avg"
                      stroke="#d97706"
                      strokeWidth={1.75}
                      strokeDasharray="5 4"
                      dot={false}
                    />
                  )}
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap items-center gap-5 pt-4 mt-auto text-xs text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-0.5 bg-blue-700 inline-block" />
              Revenue
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-0.5 bg-teal-700 inline-block" />
              Gross Profit
            </span>
            {showMovingAvg && chartType !== 'bar' && (
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-0.5 border-t-2 border-dashed border-amber-600 inline-block" />
                3-Period Moving Average
              </span>
            )}
          </div>
        </div>

        {/* Computed Business Insights Panel */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col">
          <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Key Business Insights
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Computed automatically from active filters
            </p>
          </div>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800 flex-1">
            {insights.map((item) => (
              <li key={item.id} className="py-3.5 first:pt-4 last:pb-0">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {item.category}
                  </span>
                  <span
                    className={`font-mono tabular-nums text-xs font-semibold ${
                      item.tone === 'positive'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : item.tone === 'warning'
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {item.metricValue}
                  </span>
                </div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100 mt-1">
                  {item.title}
                </p>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 mt-1">
                  {item.detail}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Bottom 3-column Interactive Breakdown Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Top Performing Products */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <div className="flex items-center justify-between gap-3 pb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Top-Performing Products
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Click a bar to slice dashboard by product
              </p>
            </div>
            <button
              type="button"
              onClick={onViewAllProducts}
              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
            >
              View all
            </button>
          </div>
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topProducts}
                layout="vertical"
                margin={{ top: 0, right: 18, left: 6, bottom: 0 }}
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
                  width={145}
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
                  formatter={(val: unknown) => [formatCurrency(Number(val)), 'Revenue']}
                />
                <Bar
                  dataKey="revenue"
                  radius={[0, 4, 4, 0]}
                  cursor="pointer"
                  onClick={(_data, index) => {
                    const prod = topProducts[index];
                    if (prod?.name) toggleFilterValue('products', prod.name);
                  }}
                >
                  {topProducts.map((entry, idx) => {
                    const selected =
                      filters.products.length === 0 || filters.products.includes(entry.name);
                    return (
                      <Cell
                        key={entry.name}
                        fill={idx === 0 ? '#1d4ed8' : '#2563eb'}
                        fillOpacity={selected ? (idx === 0 ? 1 : 0.78) : 0.25}
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Regional Share Donut */}
        <div className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col">
          <div className="pb-2">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Revenue by Region
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Click a region to filter
            </p>
          </div>
          <div className="h-[190px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={regions}
                  dataKey="revenue"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={2}
                  cursor="pointer"
                  onClick={(_data, index) => {
                    const reg = regions[index];
                    if (reg?.name) toggleFilterValue('regions', reg.name);
                  }}
                >
                  {regions.map((r, i) => (
                    <Cell
                      key={r.name}
                      fill={CHART_COLORS[i % CHART_COLORS.length]}
                      fillOpacity={
                        filters.regions.length === 0 || filters.regions.includes(r.name) ? 1 : 0.25
                      }
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    color: tooltipText,
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  formatter={(val: unknown) => [formatCurrency(Number(val)), 'Revenue']}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2 mt-auto pt-2">
            {regions.map((r, i) => {
              const active = filters.regions.includes(r.name);
              return (
                <button
                  key={r.name}
                  type="button"
                  onClick={() => toggleFilterValue('regions', r.name)}
                  className={`w-full flex items-center justify-between text-xs px-2 py-1.5 rounded-md transition-colors ${
                    active
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }}
                    />
                    <span className="truncate">{r.name}</span>
                  </span>
                  <span className="font-mono tabular-nums font-medium shrink-0 ml-2">
                    {formatPct(r.sharePct)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Channel Mix Bars */}
        <div className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col">
          <div className="pb-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Channel Mix
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Revenue share & margin by channel
            </p>
          </div>
          <div className="space-y-4 flex-1">
            {channels.map((ch, i) => {
              const active = filters.channels.includes(ch.name);
              return (
                <button
                  key={ch.name}
                  type="button"
                  onClick={() => toggleFilterValue('channels', ch.name)}
                  className={`w-full text-left p-2 -mx-2 rounded-lg transition-colors ${
                    active
                      ? 'bg-blue-50 dark:bg-blue-950/50'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                      {ch.name}
                    </span>
                    <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100 shrink-0">
                      {formatCurrency(ch.revenue, true)}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.max(2, ch.sharePct)}%`,
                        backgroundColor: CHART_COLORS[i % CHART_COLORS.length],
                      }}
                    />
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    <span>{formatPct(ch.sharePct)} share</span>
                    <span>{formatPct(ch.marginPct)} margin</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
