import {
  DimensionMetric,
  FilterState,
  InsightItem,
  KpiSummary,
  SalesRecord,
  TimeGranularity,
  TimeSeriesPoint,
} from '../types/sales';

export function formatCurrency(value: number, compact = false): string {
  if (!Number.isFinite(value)) return '$0';
  if (compact) {
    const abs = Math.abs(value);
    if (abs >= 1_000_000) return `${value < 0 ? '-' : ''}$${(abs / 1_000_000).toFixed(2)}M`;
    if (abs >= 1_000) return `${value < 0 ? '-' : ''}$${(abs / 1_000).toFixed(1)}K`;
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: Math.abs(value) >= 1000 ? 0 : 2,
  }).format(value);
}

export function formatNumber(value: number, compact = false): string {
  if (!Number.isFinite(value)) return '0';
  if (compact) {
    return new Intl.NumberFormat('en-US', {
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(value);
  }
  return new Intl.NumberFormat('en-US').format(Math.round(value));
}

export function formatPct(value: number, includeSign = false): string {
  if (!Number.isFinite(value)) return '0.0%';
  const prefix = includeSign && value > 0 ? '+' : '';
  return `${prefix}${value.toFixed(1)}%`;
}

export function getDateBounds(records: SalesRecord[]): { minDate: string; maxDate: string } {
  if (records.length === 0) return { minDate: '2026-01-01', maxDate: '2026-12-31' };
  let min = records[0].date;
  let max = records[0].date;
  for (const r of records) {
    if (r.date < min) min = r.date;
    if (r.date > max) max = r.date;
  }
  return { minDate: min, maxDate: max };
}

export function resolvePresetDates(
  preset: FilterState['datePreset'],
  records: SalesRecord[],
  customStart: string,
  customEnd: string
): { startDate: string; endDate: string } {
  const { minDate, maxDate } = getDateBounds(records);
  const year = maxDate.slice(0, 4);

  switch (preset) {
    case 'q1':
      return { startDate: `${year}-01-01`, endDate: `${year}-03-31` };
    case 'q2':
      return { startDate: `${year}-04-01`, endDate: `${year}-06-30` };
    case 'q3':
      return { startDate: `${year}-07-01`, endDate: `${year}-09-30` };
    case 'q4':
      return { startDate: `${year}-10-01`, endDate: `${year}-12-31` };
    case 'last90': {
      const end = new Date(`${maxDate}T00:00:00Z`);
      const start = new Date(end.getTime() - 89 * 24 * 60 * 60 * 1000);
      return { startDate: start.toISOString().slice(0, 10), endDate: maxDate };
    }
    case 'custom':
      return { startDate: customStart || minDate, endDate: customEnd || maxDate };
    case 'all':
    default:
      return { startDate: minDate, endDate: maxDate };
  }
}

export function filterRecords(records: SalesRecord[], filters: FilterState): SalesRecord[] {
  const { startDate, endDate } = resolvePresetDates(
    filters.datePreset,
    records,
    filters.startDate,
    filters.endDate
  );
  const q = filters.search.trim().toLowerCase();

  return records.filter((r) => {
    if (startDate && r.date < startDate) return false;
    if (endDate && r.date > endDate) return false;
    if (filters.regions.length > 0 && !filters.regions.includes(r.region)) return false;
    if (filters.categories.length > 0 && !filters.categories.includes(r.category)) return false;
    if (filters.channels.length > 0 && !filters.channels.includes(r.channel)) return false;
    if (filters.segments.length > 0 && !filters.segments.includes(r.segment)) return false;
    if (filters.statuses.length > 0 && !filters.statuses.includes(r.status)) return false;
    if (filters.products.length > 0 && !filters.products.includes(r.product)) return false;
    if (filters.salesReps.length > 0 && !filters.salesReps.includes(r.salesRep)) return false;
    if (q) {
      const haystack = `${r.orderId} ${r.product} ${r.sku} ${r.category} ${r.region} ${r.country} ${r.channel} ${r.customer} ${r.salesRep}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

function getPreviousPeriodRecords(
  allRecords: SalesRecord[],
  filters: FilterState
): { prevRecords: SalesRecord[]; label: string } {
  const nonDateRecords = filterRecords(allRecords, {
    ...filters,
    datePreset: 'all',
    startDate: '',
    endDate: '',
  });
  const { startDate, endDate } = resolvePresetDates(
    filters.datePreset,
    allRecords,
    filters.startDate,
    filters.endDate
  );

  if (filters.datePreset === 'all') {
    // Compare H2 vs H1 inside the selected dataset when showing the full period
    const { minDate, maxDate } = getDateBounds(nonDateRecords);
    const minTs = new Date(`${minDate}T00:00:00Z`).getTime();
    const maxTs = new Date(`${maxDate}T00:00:00Z`).getTime();
    const midTs = minTs + (maxTs - minTs) / 2;
    const prev = nonDateRecords.filter((r) => new Date(`${r.date}T00:00:00Z`).getTime() < midTs);
    return { prevRecords: prev, label: 'H2 vs H1' };
  }

  const startMs = new Date(`${startDate}T00:00:00Z`).getTime();
  const endMs = new Date(`${endDate}T00:00:00Z`).getTime();
  const span = Math.max(24 * 60 * 60 * 1000, endMs - startMs + 24 * 60 * 60 * 1000);
  const prevEnd = new Date(startMs - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const prevStart = new Date(startMs - span).toISOString().slice(0, 10);

  const prev = nonDateRecords.filter((r) => r.date >= prevStart && r.date <= prevEnd);
  return { prevRecords: prev, label: 'vs prior period' };
}

function pctChange(current: number, previous: number): number | null {
  if (!Number.isFinite(previous) || previous <= 0) return null;
  return ((current - previous) / previous) * 100;
}

export function computeKpis(
  filteredRecords: SalesRecord[],
  allRecords: SalesRecord[],
  filters: FilterState
): KpiSummary {
  const recognized = filteredRecords.filter((r) => r.status !== 'Refunded');
  const totalRevenue = recognized.reduce((sum, r) => sum + r.revenue, 0);
  const totalCost = recognized.reduce((sum, r) => sum + r.cost, 0);
  const totalProfit = totalRevenue - totalCost;
  const totalUnits = recognized.reduce((sum, r) => sum + r.units, 0);
  const orderCount = filteredRecords.length;
  const completedOrders = filteredRecords.filter((r) => r.status === 'Completed').length;
  const refundedOrders = filteredRecords.filter((r) => r.status === 'Refunded').length;
  const avgOrderValue = recognized.length > 0 ? totalRevenue / recognized.length : 0;
  const profitMarginPct = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;
  const avgDiscountPct =
    recognized.length > 0
      ? recognized.reduce((sum, r) => sum + r.discountPct, 0) / recognized.length
      : 0;

  let revenueDeltaPct: number | null = null;
  let profitDeltaPct: number | null = null;
  let unitsDeltaPct: number | null = null;
  let aovDeltaPct: number | null = null;
  let marginDeltaPts: number | null = null;
  let comparisonLabel = 'vs prior period';

  if (filters.datePreset === 'all') {
    const nonRefunded = recognized;
    if (nonRefunded.length >= 4) {
      const { minDate, maxDate } = getDateBounds(nonRefunded);
      const minTs = new Date(`${minDate}T00:00:00Z`).getTime();
      const maxTs = new Date(`${maxDate}T00:00:00Z`).getTime();
      const midTs = minTs + (maxTs - minTs) / 2;
      const firstHalf = nonRefunded.filter(
        (r) => new Date(`${r.date}T00:00:00Z`).getTime() < midTs
      );
      const secondHalf = nonRefunded.filter(
        (r) => new Date(`${r.date}T00:00:00Z`).getTime() >= midTs
      );

      if (firstHalf.length > 0 && secondHalf.length > 0) {
        const rev1 = firstHalf.reduce((s, r) => s + r.revenue, 0);
        const rev2 = secondHalf.reduce((s, r) => s + r.revenue, 0);
        const prof1 = rev1 - firstHalf.reduce((s, r) => s + r.cost, 0);
        const prof2 = rev2 - secondHalf.reduce((s, r) => s + r.cost, 0);
        const units1 = firstHalf.reduce((s, r) => s + r.units, 0);
        const units2 = secondHalf.reduce((s, r) => s + r.units, 0);
        const aov1 = rev1 / firstHalf.length;
        const aov2 = rev2 / secondHalf.length;
        const m1 = rev1 > 0 ? (prof1 / rev1) * 100 : 0;
        const m2 = rev2 > 0 ? (prof2 / rev2) * 100 : 0;

        revenueDeltaPct = pctChange(rev2, rev1);
        profitDeltaPct = pctChange(prof2, prof1);
        unitsDeltaPct = pctChange(units2, units1);
        aovDeltaPct = pctChange(aov2, aov1);
        marginDeltaPts = m2 - m1;
        comparisonLabel = 'H2 vs H1';
      }
    }
  } else {
    const { prevRecords, label } = getPreviousPeriodRecords(allRecords, filters);
    comparisonLabel = label;
    const prevRec = prevRecords.filter((r) => r.status !== 'Refunded');
    if (prevRec.length > 0) {
      const prevRev = prevRec.reduce((s, r) => s + r.revenue, 0);
      const prevCost = prevRec.reduce((s, r) => s + r.cost, 0);
      const prevProfit = prevRev - prevCost;
      const prevUnits = prevRec.reduce((s, r) => s + r.units, 0);
      const prevAov = prevRev / prevRec.length;
      const prevMargin = prevRev > 0 ? (prevProfit / prevRev) * 100 : 0;

      revenueDeltaPct = pctChange(totalRevenue, prevRev);
      profitDeltaPct = pctChange(totalProfit, prevProfit);
      unitsDeltaPct = pctChange(totalUnits, prevUnits);
      aovDeltaPct = pctChange(avgOrderValue, prevAov);
      marginDeltaPts = profitMarginPct - prevMargin;
    }
  }

  return {
    totalRevenue,
    totalCost,
    totalProfit,
    profitMarginPct,
    totalUnits,
    orderCount,
    completedOrders,
    refundedOrders,
    avgOrderValue,
    avgDiscountPct,
    revenueDeltaPct,
    profitDeltaPct,
    unitsDeltaPct,
    aovDeltaPct,
    marginDeltaPts,
    comparisonLabel,
  };
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function buildTimeSeries(
  records: SalesRecord[],
  granularity: TimeGranularity
): TimeSeriesPoint[] {
  const recognized = records.filter((r) => r.status !== 'Refunded');
  const buckets = new Map<
    string,
    { label: string; revenue: number; cost: number; profit: number; units: number; orders: number }
  >();

  for (const r of recognized) {
    const [yStr, mStr, dStr] = r.date.split('-');
    const year = Number(yStr);
    const month = Number(mStr) - 1;
    const day = Number(dStr);

    let key = '';
    let label = '';

    if (granularity === 'quarter') {
      const q = Math.floor(month / 3) + 1;
      key = `${year}-Q${q}`;
      label = `Q${q} ${String(year).slice(2)}`;
    } else if (granularity === 'week') {
      const dt = new Date(Date.UTC(year, month, day));
      const startOfYear = new Date(Date.UTC(year, 0, 1));
      const weekNum = Math.ceil(((dt.getTime() - startOfYear.getTime()) / 86400000 + startOfYear.getUTCDay() + 1) / 7);
      key = `${year}-W${String(weekNum).padStart(2, '0')}`;
      label = `W${weekNum}`;
    } else {
      key = `${year}-${String(month + 1).padStart(2, '0')}`;
      label = `${MONTH_NAMES[month]} ${String(year).slice(2)}`;
    }

    const existing = buckets.get(key) ?? {
      label,
      revenue: 0,
      cost: 0,
      profit: 0,
      units: 0,
      orders: 0,
    };
    existing.revenue += r.revenue;
    existing.cost += r.cost;
    existing.profit += r.revenue - r.cost;
    existing.units += r.units;
    existing.orders += 1;
    buckets.set(key, existing);
  }

  const sorted = Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([periodKey, val]) => ({
      periodKey,
      label: val.label,
      revenue: Math.round(val.revenue * 100) / 100,
      profit: Math.round(val.profit * 100) / 100,
      cost: Math.round(val.cost * 100) / 100,
      units: val.units,
      orders: val.orders,
      avgOrderValue: val.orders > 0 ? val.revenue / val.orders : 0,
      movingAvgRevenue: 0,
    }));

  // 3-period moving average
  for (let i = 0; i < sorted.length; i++) {
    const start = Math.max(0, i - 2);
    const slice = sorted.slice(start, i + 1);
    sorted[i].movingAvgRevenue =
      Math.round((slice.reduce((s, p) => s + p.revenue, 0) / slice.length) * 100) / 100;
  }

  return sorted;
}

export function groupByDimension(
  records: SalesRecord[],
  key: 'product' | 'category' | 'region' | 'channel' | 'segment' | 'salesRep' | 'country'
): DimensionMetric[] {
  const recognized = records.filter((r) => r.status !== 'Refunded');
  const totalRevenue = recognized.reduce((s, r) => s + r.revenue, 0);
  const map = new Map<
    string,
    {
      revenue: number;
      cost: number;
      units: number;
      orders: number;
      category?: string;
      region?: string;
      sku?: string;
    }
  >();

  for (const r of recognized) {
    const dim = r[key] || 'Unspecified';
    const curr = map.get(dim) ?? {
      revenue: 0,
      cost: 0,
      units: 0,
      orders: 0,
      category: r.category,
      region: r.region,
      sku: r.sku,
    };
    curr.revenue += r.revenue;
    curr.cost += r.cost;
    curr.units += r.units;
    curr.orders += 1;
    map.set(dim, curr);
  }

  return Array.from(map.entries())
    .map(([name, val]) => {
      const profit = val.revenue - val.cost;
      return {
        name,
        revenue: Math.round(val.revenue * 100) / 100,
        profit: Math.round(profit * 100) / 100,
        cost: Math.round(val.cost * 100) / 100,
        units: val.units,
        orders: val.orders,
        marginPct: val.revenue > 0 ? (profit / val.revenue) * 100 : 0,
        sharePct: totalRevenue > 0 ? (val.revenue / totalRevenue) * 100 : 0,
        avgOrderValue: val.orders > 0 ? val.revenue / val.orders : 0,
        category: val.category,
        region: val.region,
        sku: val.sku,
      };
    })
    .sort((a, b) => b.revenue - a.revenue);
}

export function generateInsights(records: SalesRecord[]): InsightItem[] {
  const recognized = records.filter((r) => r.status !== 'Refunded');
  if (recognized.length === 0) return [];

  const insights: InsightItem[] = [];
  const totalRevenue = recognized.reduce((s, r) => s + r.revenue, 0);
  const monthly = buildTimeSeries(recognized, 'month');
  const products = groupByDimension(recognized, 'product');
  const regions = groupByDimension(recognized, 'region');
  const channels = groupByDimension(recognized, 'channel');
  const categories = groupByDimension(recognized, 'category');

  if (monthly.length > 0) {
    const peak = [...monthly].sort((a, b) => b.revenue - a.revenue)[0];
    const avgMonthly = totalRevenue / monthly.length;
    const aboveAvg = avgMonthly > 0 ? ((peak.revenue - avgMonthly) / avgMonthly) * 100 : 0;
    insights.push({
      id: 'peak-period',
      tone: 'positive',
      category: 'Seasonality',
      title: `${peak.label} was the strongest revenue period`,
      detail: `Generated ${formatCurrency(peak.revenue, true)} across ${peak.orders} orders, running ${formatPct(aboveAvg, true)} above the monthly average.`,
      metricValue: formatCurrency(peak.revenue, true),
    });
  }

  if (products.length > 0) {
    const top = products[0];
    const top3Share = products.slice(0, 3).reduce((s, p) => s + p.sharePct, 0);
    insights.push({
      id: 'top-product',
      tone: 'neutral',
      category: 'Product Mix',
      title: `${top.name} leads sales volume`,
      detail: `Accounts for ${formatPct(top.sharePct)} of total revenue with ${formatPct(top.marginPct)} gross margin. Top 3 products represent ${formatPct(top3Share)}.`,
      metricValue: formatPct(top.sharePct),
    });
  }

  if (regions.length >= 2) {
    const leader = regions[0];
    const runnerUp = regions[1];
    insights.push({
      id: 'top-region',
      tone: 'neutral',
      category: 'Geography',
      title: `${leader.name} outperforms ${runnerUp.name}`,
      detail: `Delivered ${formatCurrency(leader.revenue, true)} (${formatPct(leader.sharePct)} share) versus ${formatCurrency(runnerUp.revenue, true)} in ${runnerUp.name}.`,
      metricValue: formatCurrency(leader.revenue, true),
    });
  }

  if (channels.length > 0) {
    const highestAov = [...channels].sort((a, b) => b.avgOrderValue - a.avgOrderValue)[0];
    insights.push({
      id: 'best-channel',
      tone: 'positive',
      category: 'Channels',
      title: `${highestAov.name} drives highest order value`,
      detail: `Average order size reaches ${formatCurrency(highestAov.avgOrderValue)} with a ${formatPct(highestAov.marginPct)} margin across ${highestAov.orders} orders.`,
      metricValue: formatCurrency(highestAov.avgOrderValue),
    });
  }

  if (categories.length >= 2) {
    const lowestMargin = [...categories].sort((a, b) => a.marginPct - b.marginPct)[0];
    const highestMargin = [...categories].sort((a, b) => b.marginPct - a.marginPct)[0];
    const spread = highestMargin.marginPct - lowestMargin.marginPct;
    insights.push({
      id: 'margin-watch',
      tone: lowestMargin.marginPct < 35 ? 'warning' : 'neutral',
      category: 'Profitability',
      title: `${lowestMargin.name} carries the lowest margin`,
      detail: `Margin sits at ${formatPct(lowestMargin.marginPct)}, trailing ${highestMargin.name} (${formatPct(highestMargin.marginPct)}) by ${spread.toFixed(1)} pts.`,
      metricValue: formatPct(lowestMargin.marginPct),
    });
  }

  return insights;
}

export function getUniqueValues(records: SalesRecord[], key: keyof SalesRecord): string[] {
  const set = new Set<string>();
  for (const r of records) {
    const val = String(r[key] ?? '').trim();
    if (val) set.add(val);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}
