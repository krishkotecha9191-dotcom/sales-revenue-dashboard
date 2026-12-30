import { OrderStatus, SalesDataset, SalesRecord } from '../types/sales';

// Deterministic PRNG so sample dashboards look realistic and reproducible across refreshes
function createRng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

interface CatalogProduct {
  product: string;
  sku: string;
  category: string;
  unitPrice: number;
  costRatio: number;
  weight: number;
}

const RETAIL_PRODUCTS: CatalogProduct[] = [
  { product: 'Apex Pro Laptop 16"', sku: 'EL-1041', category: 'Computers', unitPrice: 1899, costRatio: 0.62, weight: 1.4 },
  { product: 'Ultralight Notebook 14"', sku: 'EL-1048', category: 'Computers', unitPrice: 1249, costRatio: 0.64, weight: 1.6 },
  { product: '4K Studio Display 27"', sku: 'MN-2012', category: 'Displays', unitPrice: 799, costRatio: 0.59, weight: 1.3 },
  { product: 'Curved Ultrawide 34"', sku: 'MN-2035', category: 'Displays', unitPrice: 949, costRatio: 0.61, weight: 1.0 },
  { product: 'ANC Wireless Headset', sku: 'AU-3004', category: 'Audio', unitPrice: 349, costRatio: 0.44, weight: 2.0 },
  { product: 'Studio Reference Monitors', sku: 'AU-3029', category: 'Audio', unitPrice: 529, costRatio: 0.52, weight: 0.9 },
  { product: 'Mechanical Workstation KB', sku: 'AC-4010', category: 'Accessories', unitPrice: 189, costRatio: 0.39, weight: 2.2 },
  { product: 'Thunderbolt 4 Dock', sku: 'AC-4052', category: 'Accessories', unitPrice: 279, costRatio: 0.47, weight: 1.7 },
  { product: 'Smart Mesh Router Pro', sku: 'NW-5008', category: 'Networking', unitPrice: 419, costRatio: 0.51, weight: 1.2 },
  { product: 'Wi-Fi 7 Access Point', sku: 'NW-5022', category: 'Networking', unitPrice: 329, costRatio: 0.49, weight: 1.1 },
  { product: 'Ergonomic Desk Arm Dual', sku: 'AC-4088', category: 'Accessories', unitPrice: 229, costRatio: 0.43, weight: 1.4 },
  { product: 'CompactNAS 4-Bay Storage', sku: 'ST-6015', category: 'Storage', unitPrice: 689, costRatio: 0.60, weight: 0.9 },
];

const SAAS_PRODUCTS: CatalogProduct[] = [
  { product: 'Analytics Core Suite', sku: 'SW-101', category: 'Core Platform', unitPrice: 4900, costRatio: 0.21, weight: 1.8 },
  { product: 'Enterprise Data Warehouse', sku: 'SW-108', category: 'Data Infrastructure', unitPrice: 12400, costRatio: 0.28, weight: 1.1 },
  { product: 'Automated ETL Pipelines', sku: 'SW-204', category: 'Data Infrastructure', unitPrice: 6200, costRatio: 0.24, weight: 1.4 },
  { product: 'BI Reporting Seat Pack', sku: 'SW-312', category: 'Core Platform', unitPrice: 2400, costRatio: 0.16, weight: 2.1 },
  { product: 'Governance & Audit Add-on', sku: 'SW-405', category: 'Security', unitPrice: 3800, costRatio: 0.19, weight: 1.2 },
  { product: 'SSO & Identity Connector', sku: 'SW-419', category: 'Security', unitPrice: 1950, costRatio: 0.15, weight: 1.5 },
  { product: 'Forecasting Module', sku: 'SW-502', category: 'Advanced Analytics', unitPrice: 7500, costRatio: 0.26, weight: 0.9 },
  { product: 'Dedicated Support SLA', sku: 'SV-601', category: 'Services', unitPrice: 4200, costRatio: 0.46, weight: 1.0 },
];

const REGIONS: Record<string, string[]> = {
  'North America': ['United States', 'Canada'],
  Europe: ['United Kingdom', 'Germany', 'France', 'Netherlands'],
  'Asia-Pacific': ['Singapore', 'Japan', 'Australia', 'India'],
  'Latin America': ['Brazil', 'Mexico', 'Colombia'],
};

const REGION_WEIGHTS: Record<string, number> = {
  'North America': 0.39,
  Europe: 0.29,
  'Asia-Pacific': 0.22,
  'Latin America': 0.10,
};

const CHANNELS = ['Online Store', 'Enterprise Direct', 'Retail Partner', 'Marketplace'];
const SEGMENTS = ['Consumer', 'SMB', 'Enterprise'];

const SALES_REPS: Record<string, string[]> = {
  'North America': ['Hannah Brooks', 'David Chen', 'Rachel Foster'],
  Europe: ['Lukas Meyer', 'Claire Dubois', 'Owen Patel'],
  'Asia-Pacific': ['Kenji Sato', 'Priya Nair', 'Mei Lin'],
  'Latin America': ['Mateo Silva', 'Sofia Reyes'],
};

const CUSTOMERS = [
  'Northwind Logistics',
  'Meridian Health Group',
  'Crestline Retail Corp',
  'Harborview Systems',
  'Summit Financial',
  'Redwood Manufacturing',
  'Clearwater Energy',
  'Vanguard Media Co',
  'Bayside Engineering',
  'Alder & Co Partners',
  'Silverline Telecom',
  'Orion BioLabs',
  'Bluepeak Commerce',
  'Evergreen Hospitality',
  'Keystone Architects',
  'Brightpath Education',
];

function pickWeighted<T>(items: T[], weights: number[], rng: () => number): T {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

function generateRecords(options: {
  seed: number;
  count: number;
  prefix: string;
  catalog: CatalogProduct[];
  year: number;
  channels: string[];
  channelWeights: number[];
  segments: string[];
  segmentWeights: number[];
  minUnits: number;
  maxUnits: number;
}): SalesRecord[] {
  const rng = createRng(options.seed);
  const regionNames = Object.keys(REGIONS);
  const regionWeightArr = regionNames.map((r) => REGION_WEIGHTS[r]);
  const monthWeights = [0.72, 0.76, 0.88, 0.84, 0.94, 1.02, 0.91, 0.97, 1.08, 1.15, 1.32, 1.46];
  const monthDays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  const records: SalesRecord[] = [];
  for (let i = 0; i < options.count; i++) {
    const monthIdx = pickWeighted(
      Array.from({ length: 12 }, (_, m) => m),
      monthWeights,
      rng
    );
    const day = Math.floor(rng() * monthDays[monthIdx]) + 1;
    const date = `${options.year}-${String(monthIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

    const prod = pickWeighted(
      options.catalog,
      options.catalog.map((p) => p.weight),
      rng
    );
    const region = pickWeighted(regionNames, regionWeightArr, rng);
    const countries = REGIONS[region];
    const country = countries[Math.floor(rng() * countries.length)];
    const reps = SALES_REPS[region];
    const salesRep = reps[Math.floor(rng() * reps.length)];
    const channel = pickWeighted(options.channels, options.channelWeights, rng);
    const segment = pickWeighted(options.segments, options.segmentWeights, rng);
    const customer = CUSTOMERS[Math.floor(rng() * CUSTOMERS.length)];

    const segmentMultiplier = segment === 'Enterprise' ? 1.85 : segment === 'SMB' ? 1.25 : 1;
    const rawUnits =
      options.minUnits + Math.floor(rng() * (options.maxUnits - options.minUnits + 1));
    const units = Math.max(1, Math.round(rawUnits * segmentMultiplier));

    // Slightly higher discounts in Q4 promotions & Enterprise Direct deals
    const baseDiscount =
      channel === 'Enterprise Direct' ? rng() * 14 : monthIdx >= 10 ? rng() * 12 : rng() * 8;
    const discountPct = Math.round(baseDiscount * 10) / 10;

    const gross = units * prod.unitPrice;
    const revenue = Math.round(gross * (1 - discountPct / 100) * 100) / 100;
    const costNoise = 0.94 + rng() * 0.12;
    const cost = Math.round(units * prod.unitPrice * prod.costRatio * costNoise * 100) / 100;
    const profit = Math.round((revenue - cost) * 100) / 100;

    const statusRoll = rng();
    const status: OrderStatus =
      statusRoll < 0.87 ? 'Completed' : statusRoll < 0.95 ? 'Pending' : 'Refunded';

    const orderNum = String(10001 + i);
    records.push({
      id: `${options.prefix}-${orderNum}`,
      orderId: `${options.prefix.toUpperCase()}-${orderNum}`,
      date,
      product: prod.product,
      sku: prod.sku,
      category: prod.category,
      region,
      country,
      channel,
      segment,
      salesRep,
      customer,
      units,
      unitPrice: prod.unitPrice,
      discountPct,
      revenue,
      cost,
      profit,
      status,
    });
  }

  return records.sort((a, b) => a.date.localeCompare(b.date));
}

export const RETAIL_DATASET: SalesDataset = {
  id: 'sample-retail-2026',
  name: 'Global Hardware & Retail (FY26)',
  description: '420 orders across 12 hardware products, 4 global regions, and 4 sales channels.',
  sourceType: 'sample',
  sourceLabel: 'Warehouse DB · retail_orders_2026',
  importedAt: '2026-12-28',
  isBuiltIn: true,
  records: generateRecords({
    seed: 202601,
    count: 420,
    prefix: 'ret',
    catalog: RETAIL_PRODUCTS,
    year: 2026,
    channels: CHANNELS,
    channelWeights: [0.38, 0.25, 0.22, 0.15],
    segments: SEGMENTS,
    segmentWeights: [0.42, 0.34, 0.24],
    minUnits: 1,
    maxUnits: 14,
  }),
};

export const SAAS_DATASET: SalesDataset = {
  id: 'sample-saas-2026',
  name: 'Enterprise Cloud Subscriptions (FY26)',
  description: '240 B2B software deals spanning core platform, data infrastructure, and security.',
  sourceType: 'sample',
  sourceLabel: 'CRM DB · saas_bookings_2026',
  importedAt: '2026-12-29',
  isBuiltIn: true,
  records: generateRecords({
    seed: 202688,
    count: 240,
    prefix: 'cld',
    catalog: SAAS_PRODUCTS,
    year: 2026,
    channels: ['Enterprise Direct', 'Online Store', 'Retail Partner', 'Marketplace'],
    channelWeights: [0.54, 0.22, 0.14, 0.10],
    segments: ['SMB', 'Enterprise', 'Consumer'],
    segmentWeights: [0.38, 0.56, 0.06],
    minUnits: 1,
    maxUnits: 4,
  }),
};

export const BUILT_IN_DATASETS: SalesDataset[] = [RETAIL_DATASET, SAAS_DATASET];

export const SAMPLE_SQL_DUMP = `INSERT INTO sales_orders (order_id, date, product, sku, category, region, country, channel, segment, sales_rep, customer, units, unit_price, discount_pct, revenue, cost, status) VALUES
('SQL-9001', '2026-10-04', 'Apex Pro Laptop 16"', 'EL-1041', 'Computers', 'North America', 'United States', 'Enterprise Direct', 'Enterprise', 'Hannah Brooks', 'Northwind Logistics', 12, 1899, 8, 20964.96, 14128.56, 'Completed'),
('SQL-9002', '2026-10-11', '4K Studio Display 27"', 'MN-2012', 'Displays', 'Europe', 'Germany', 'Online Store', 'SMB', 'Lukas Meyer', 'Meridian Health Group', 18, 799, 5, 13662.90, 8485.38, 'Completed'),
('SQL-9003', '2026-10-18', 'ANC Wireless Headset', 'AU-3004', 'Audio', 'Asia-Pacific', 'Japan', 'Marketplace', 'Consumer', 'Kenji Sato', 'Bluepeak Commerce', 42, 349, 4, 14071.68, 6449.52, 'Completed'),
('SQL-9004', '2026-11-02', 'Smart Mesh Router Pro', 'NW-5008', 'Networking', 'North America', 'Canada', 'Retail Partner', 'SMB', 'David Chen', 'Clearwater Energy', 16, 419, 6, 6301.76, 3419.04, 'Completed'),
('SQL-9005', '2026-11-15', 'Curved Ultrawide 34"', 'MN-2035', 'Displays', 'Europe', 'United Kingdom', 'Enterprise Direct', 'Enterprise', 'Claire Dubois', 'Summit Financial', 14, 949, 9, 12090.26, 8104.46, 'Completed'),
('SQL-9006', '2026-11-24', 'CompactNAS 4-Bay Storage', 'ST-6015', 'Storage', 'Latin America', 'Brazil', 'Online Store', 'SMB', 'Mateo Silva', 'Redwood Manufacturing', 9, 689, 5, 5890.95, 3720.60, 'Pending'),
('SQL-9007', '2026-12-03', 'Thunderbolt 4 Dock', 'AC-4052', 'Accessories', 'Asia-Pacific', 'Singapore', 'Retail Partner', 'Enterprise', 'Priya Nair', 'Silverline Telecom', 35, 279, 7, 9081.45, 4589.55, 'Completed'),
('SQL-9008', '2026-12-19', 'Ultralight Notebook 14"', 'EL-1048', 'Computers', 'North America', 'United States', 'Online Store', 'Consumer', 'Rachel Foster', 'Brightpath Education', 21, 1249, 10, 23606.10, 16786.56, 'Completed');`;
