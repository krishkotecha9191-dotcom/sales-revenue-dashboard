import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { ColumnMapping, OrderStatus, SalesRecord } from '../types/sales';

export interface ParsedTableData {
  headers: string[];
  rows: Record<string, string | number | boolean | null>[];
  sheetNames?: string[];
  workbook?: XLSX.WorkBook;
  detectedType: 'excel' | 'csv' | 'json' | 'sql';
  fileName: string;
}

function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function autoDetectMapping(headers: string[]): ColumnMapping {
  const find = (candidates: string[]) => {
    for (const cand of candidates) {
      const exact = headers.find((h) => normalizeHeader(h) === cand);
      if (exact) return exact;
    }
    for (const cand of candidates) {
      const partial = headers.find((h) => normalizeHeader(h).includes(cand));
      if (partial) return partial;
    }
    return '';
  };

  return {
    date: find(['date', 'orderdate', 'transactiondate', 'saledate', 'createdat', 'period']),
    orderId: find(['orderid', 'invoiceid', 'transactionid', 'id', 'ordernumber', 'orderno']),
    product: find(['product', 'productname', 'item', 'itemname', 'title', 'plan']),
    sku: find(['sku', 'productcode', 'itemcode', 'code']),
    category: find(['category', 'productcategory', 'department', 'group', 'type', 'line']),
    region: find(['region', 'territory', 'area', 'market', 'zone']),
    country: find(['country', 'nation', 'location', 'city', 'state']),
    channel: find(['channel', 'saleschannel', 'source', 'platform', 'store']),
    segment: find(['segment', 'customersegment', 'tier', 'cohort']),
    salesRep: find(['salesrep', 'rep', 'owner', 'accountmanager', 'agent', 'seller']),
    customer: find(['customer', 'client', 'account', 'company', 'buyer']),
    units: find(['units', 'quantity', 'qty', 'volume', 'count', 'sold']),
    unitPrice: find(['unitprice', 'price', 'rate', 'listprice']),
    discountPct: find(['discountpct', 'discount', 'discountpercent', 'rebate']),
    revenue: find(['revenue', 'sales', 'totalsales', 'amount', 'total', 'gmv', 'netrevenue']),
    cost: find(['cost', 'cogs', 'totalcost', 'expense']),
    status: find(['status', 'orderstatus', 'state']),
  };
}

function toNumber(raw: unknown, fallback = 0): number {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : fallback;
  if (raw == null) return fallback;
  const cleaned = String(raw).replace(/[$,%\s,]/g, '');
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : fallback;
}

function normalizeDate(raw: unknown): string {
  if (raw == null || raw === '') return new Date().toISOString().slice(0, 10);
  // Excel serial date
  if (typeof raw === 'number' && raw > 20000 && raw < 80000) {
    const dt = new Date(Math.round((raw - 25569) * 86400 * 1000));
    if (!Number.isNaN(dt.getTime())) return dt.toISOString().slice(0, 10);
  }
  const str = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10);
  return new Date().toISOString().slice(0, 10);
}

function normalizeStatus(raw: unknown): OrderStatus {
  const s = String(raw ?? '').trim().toLowerCase();
  if (s.includes('refund') || s.includes('return') || s.includes('cancel')) return 'Refunded';
  if (s.includes('pend') || s.includes('open') || s.includes('hold')) return 'Pending';
  return 'Completed';
}

export function extractSheetRows(
  workbook: XLSX.WorkBook,
  sheetName: string
): { headers: string[]; rows: Record<string, string | number | boolean | null>[] } {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) return { headers: [], rows: [] };
  const rows = XLSX.utils.sheet_to_json<Record<string, string | number | boolean | null>>(sheet, {
    defval: '',
    raw: true,
  });
  const headerSet = new Set<string>();
  for (const r of rows.slice(0, 20)) {
    Object.keys(r).forEach((k) => headerSet.add(k));
  }
  return { headers: Array.from(headerSet), rows };
}

export async function parseUploadedFile(file: File): Promise<ParsedTableData> {
  const name = file.name.toLowerCase();

  if (name.endsWith('.xlsx') || name.endsWith('.xls') || name.endsWith('.ods')) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheet = workbook.SheetNames[0];
    const { headers, rows } = extractSheetRows(workbook, firstSheet);
    return {
      headers,
      rows,
      sheetNames: workbook.SheetNames,
      workbook,
      detectedType: 'excel',
      fileName: file.name,
    };
  }

  if (name.endsWith('.json')) {
    const text = await file.text();
    return parseJsonText(text, file.name);
  }

  if (name.endsWith('.sql')) {
    const text = await file.text();
    return parseSqlInserts(text, file.name);
  }

  // CSV / TSV fallback
  const text = await file.text();
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string | number | boolean | null>>(text, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: true,
      complete: (results) => {
        const headers = results.meta.fields ?? [];
        if (headers.length === 0 || results.data.length === 0) {
          reject(new Error('No valid header row or data rows found in the file.'));
          return;
        }
        resolve({
          headers,
          rows: results.data,
          detectedType: 'csv',
          fileName: file.name,
        });
      },
      error: (err: Error) => reject(err),
    });
  });
}

export function parseJsonText(text: string, fileName = 'data.json'): ParsedTableData {
  const parsed = JSON.parse(text);
  let arr: unknown[] = [];
  if (Array.isArray(parsed)) {
    arr = parsed;
  } else if (parsed && typeof parsed === 'object') {
    const candidate = Object.values(parsed as Record<string, unknown>).find((v) => Array.isArray(v));
    if (candidate && Array.isArray(candidate)) arr = candidate;
  }
  if (arr.length === 0) {
    throw new Error('JSON must contain an array of record objects (or an object wrapping an array).');
  }
  const rows = arr.filter((item): item is Record<string, string | number | boolean | null> =>
    Boolean(item && typeof item === 'object' && !Array.isArray(item))
  );
  const headerSet = new Set<string>();
  rows.slice(0, 30).forEach((row) => Object.keys(row).forEach((k) => headerSet.add(k)));
  return {
    headers: Array.from(headerSet),
    rows,
    detectedType: 'json',
    fileName,
  };
}

function splitSqlTuples(valuesBlock: string): string[] {
  const tuples: string[] = [];
  let depth = 0;
  let inSingleQuote = false;
  let start = -1;

  for (let i = 0; i < valuesBlock.length; i++) {
    const ch = valuesBlock[i];
    const prev = valuesBlock[i - 1];
    if (ch === "'" && prev !== '\\') {
      if (inSingleQuote && valuesBlock[i + 1] === "'") {
        i++; // escaped quote ''
        continue;
      }
      inSingleQuote = !inSingleQuote;
    } else if (!inSingleQuote) {
      if (ch === '(') {
        if (depth === 0) start = i + 1;
        depth++;
      } else if (ch === ')') {
        depth--;
        if (depth === 0 && start >= 0) {
          tuples.push(valuesBlock.slice(start, i));
          start = -1;
        }
      }
    }
  }
  return tuples;
}

function splitSqlValues(tuple: string): string[] {
  const result: string[] = [];
  let current = '';
  let inSingleQuote = false;

  for (let i = 0; i < tuple.length; i++) {
    const ch = tuple[i];
    if (ch === "'") {
      if (inSingleQuote && tuple[i + 1] === "'") {
        current += "'";
        i++;
        continue;
      }
      inSingleQuote = !inSingleQuote;
    } else if (ch === ',' && !inSingleQuote) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseSqlInserts(sql: string, fileName = 'database_export.sql'): ParsedTableData {
  const insertRegex = /INSERT\s+INTO\s+[`"\[]?[\w.]+[`"\]]?\s*\(([^)]+)\)\s*VALUES\s*([\s\S]*?);/gi;
  const rows: Record<string, string | number | boolean | null>[] = [];
  let headers: string[] = [];

  let match: RegExpExecArray | null;
  while ((match = insertRegex.exec(sql)) !== null) {
    const cols = match[1].split(',').map((c) => c.trim().replace(/^[`"']|[`"']$/g, ''));
    if (headers.length === 0) headers = cols;
    const tuples = splitSqlTuples(match[2]);
    for (const tuple of tuples) {
      const vals = splitSqlValues(tuple);
      const row: Record<string, string | number | boolean | null> = {};
      cols.forEach((col, idx) => {
        const raw = vals[idx] ?? '';
        if (raw.toUpperCase() === 'NULL') {
          row[col] = null;
        } else if (raw !== '' && !Number.isNaN(Number(raw))) {
          row[col] = Number(raw);
        } else {
          row[col] = raw;
        }
      });
      rows.push(row);
    }
  }

  if (rows.length === 0) {
    throw new Error(
      'No valid INSERT INTO table (col1, col2) VALUES (...); statements were detected.'
    );
  }

  return {
    headers,
    rows,
    detectedType: 'sql',
    fileName,
  };
}

export function mapRowsToSalesRecords(
  rows: Record<string, string | number | boolean | null>[],
  mapping: ColumnMapping,
  prefix = 'imp'
): SalesRecord[] {
  return rows.map((row, idx) => {
    const units = mapping.units ? Math.max(1, toNumber(row[mapping.units], 1)) : 1;
    const unitPriceRaw = mapping.unitPrice ? toNumber(row[mapping.unitPrice], 0) : 0;
    const discountPct = mapping.discountPct ? Math.min(100, Math.max(0, toNumber(row[mapping.discountPct], 0))) : 0;
    const revenueRaw = mapping.revenue ? toNumber(row[mapping.revenue], 0) : 0;
    const revenue =
      revenueRaw > 0
        ? Math.round(revenueRaw * 100) / 100
        : Math.round(units * unitPriceRaw * (1 - discountPct / 100) * 100) / 100;
    const unitPrice = unitPriceRaw > 0 ? unitPriceRaw : units > 0 ? Math.round((revenue / units) * 100) / 100 : 0;
    const costRaw = mapping.cost ? toNumber(row[mapping.cost], 0) : 0;
    // Estimate cost conservatively at 62% of revenue only when user data omits a cost column
    const cost = costRaw > 0 ? Math.round(costRaw * 100) / 100 : Math.round(revenue * 0.62 * 100) / 100;
    const profit = Math.round((revenue - cost) * 100) / 100;

    return {
      id: `${prefix}-${idx + 1}`,
      orderId: mapping.orderId && row[mapping.orderId]
        ? String(row[mapping.orderId])
        : `ORD-${String(1001 + idx)}`,
      date: normalizeDate(mapping.date ? row[mapping.date] : undefined),
      product: mapping.product && row[mapping.product] ? String(row[mapping.product]) : `Product ${idx + 1}`,
      sku: mapping.sku && row[mapping.sku] ? String(row[mapping.sku]) : `SKU-${100 + idx}`,
      category: mapping.category && row[mapping.category] ? String(row[mapping.category]) : 'General',
      region: mapping.region && row[mapping.region] ? String(row[mapping.region]) : 'Global',
      country: mapping.country && row[mapping.country] ? String(row[mapping.country]) : 'International',
      channel: mapping.channel && row[mapping.channel] ? String(row[mapping.channel]) : 'Direct',
      segment: mapping.segment && row[mapping.segment] ? String(row[mapping.segment]) : 'Standard',
      salesRep: mapping.salesRep && row[mapping.salesRep] ? String(row[mapping.salesRep]) : 'Unassigned',
      customer: mapping.customer && row[mapping.customer] ? String(row[mapping.customer]) : 'Customer',
      units,
      unitPrice,
      discountPct,
      revenue,
      cost,
      profit,
      status: normalizeStatus(mapping.status ? row[mapping.status] : 'Completed'),
    };
  });
}

export function exportToCsv(records: SalesRecord[], fileName = 'sales_export.csv') {
  const csv = Papa.unparse(
    records.map((r) => ({
      OrderID: r.orderId,
      Date: r.date,
      Product: r.product,
      SKU: r.sku,
      Category: r.category,
      Region: r.region,
      Country: r.country,
      Channel: r.channel,
      Segment: r.segment,
      SalesRep: r.salesRep,
      Customer: r.customer,
      Units: r.units,
      UnitPrice: r.unitPrice,
      DiscountPct: r.discountPct,
      Revenue: r.revenue,
      Cost: r.cost,
      Profit: r.profit,
      Status: r.status,
    }))
  );
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportToExcel(records: SalesRecord[], fileName = 'sales_export.xlsx') {
  const ws = XLSX.utils.json_to_sheet(
    records.map((r) => ({
      OrderID: r.orderId,
      Date: r.date,
      Product: r.product,
      SKU: r.sku,
      Category: r.category,
      Region: r.region,
      Country: r.country,
      Channel: r.channel,
      Segment: r.segment,
      SalesRep: r.salesRep,
      Customer: r.customer,
      Units: r.units,
      UnitPrice: r.unitPrice,
      DiscountPct: r.discountPct,
      Revenue: r.revenue,
      Cost: r.cost,
      Profit: r.profit,
      Status: r.status,
    }))
  );
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Sales Data');
  XLSX.writeFile(wb, fileName);
}
