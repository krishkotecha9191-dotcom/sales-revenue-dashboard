export type OrderStatus = 'Completed' | 'Pending' | 'Refunded';

export type CustomerSegment = 'Consumer' | 'SMB' | 'Enterprise';

export type SalesChannel =
  | 'Online Store'
  | 'Enterprise Direct'
  | 'Retail Partner'
  | 'Marketplace';

export interface SalesRecord {
  id: string;
  orderId: string;
  date: string; // YYYY-MM-DD
  product: string;
  sku: string;
  category: string;
  region: string;
  country: string;
  channel: string;
  segment: string;
  salesRep: string;
  customer: string;
  units: number;
  unitPrice: number;
  discountPct: number; // 0 to 100
  revenue: number;
  cost: number;
  profit: number;
  status: OrderStatus;
}

export type DatasetSourceType = 'sample' | 'excel' | 'csv' | 'json' | 'sql' | 'api';

export interface SalesDataset {
  id: string;
  name: string;
  description: string;
  sourceType: DatasetSourceType;
  sourceLabel: string;
  importedAt: string;
  records: SalesRecord[];
  isBuiltIn?: boolean;
}

export type DatePreset = 'all' | 'q1' | 'q2' | 'q3' | 'q4' | 'last90' | 'custom';

export interface FilterState {
  datePreset: DatePreset;
  startDate: string;
  endDate: string;
  regions: string[];
  categories: string[];
  channels: string[];
  segments: string[];
  statuses: OrderStatus[];
  products: string[];
  salesReps: string[];
  search: string;
}

export type NavTab = 'overview' | 'products' | 'regions' | 'explorer' | 'import';

export type TimeGranularity = 'month' | 'quarter' | 'week';

export interface ColumnMapping {
  date: string;
  orderId: string;
  product: string;
  sku: string;
  category: string;
  region: string;
  country: string;
  channel: string;
  segment: string;
  salesRep: string;
  customer: string;
  units: string;
  unitPrice: string;
  discountPct: string;
  revenue: string;
  cost: string;
  status: string;
}

export interface KpiSummary {
  totalRevenue: number;
  totalCost: number;
  totalProfit: number;
  profitMarginPct: number;
  totalUnits: number;
  orderCount: number;
  completedOrders: number;
  refundedOrders: number;
  avgOrderValue: number;
  avgDiscountPct: number;
  revenueDeltaPct: number | null;
  profitDeltaPct: number | null;
  unitsDeltaPct: number | null;
  aovDeltaPct: number | null;
  marginDeltaPts: number | null;
  comparisonLabel: string;
}

export interface TimeSeriesPoint {
  periodKey: string;
  label: string;
  revenue: number;
  profit: number;
  cost: number;
  units: number;
  orders: number;
  avgOrderValue: number;
  movingAvgRevenue: number;
}

export interface DimensionMetric {
  name: string;
  revenue: number;
  profit: number;
  cost: number;
  units: number;
  orders: number;
  marginPct: number;
  sharePct: number;
  avgOrderValue: number;
  category?: string;
  region?: string;
  sku?: string;
}

export interface InsightItem {
  id: string;
  tone: 'positive' | 'neutral' | 'warning';
  category: string;
  title: string;
  detail: string;
  metricValue: string;
}

export interface SortConfig {
  key: keyof SalesRecord;
  direction: 'asc' | 'desc';
}
