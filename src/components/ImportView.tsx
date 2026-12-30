import { ChangeEvent, DragEvent, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  Globe,
  Trash2,
  Upload,
} from 'lucide-react';
import { SAMPLE_SQL_DUMP } from '../data/sampleDatasets';
import {
  ColumnMapping,
  DatasetSourceType,
  SalesDataset,
} from '../types/sales';
import {
  autoDetectMapping,
  exportToCsv,
  exportToExcel,
  extractSheetRows,
  mapRowsToSalesRecords,
  ParsedTableData,
  parseJsonText,
  parseSqlInserts,
  parseUploadedFile,
} from '../utils/fileParsers';

interface ImportViewProps {
  datasets: SalesDataset[];
  activeDatasetId: string;
  onImportDataset: (dataset: SalesDataset) => void;
  onSelectDataset: (id: string) => void;
  onDeleteDataset: (id: string) => void;
}

const MAPPING_FIELDS: { key: keyof ColumnMapping; label: string; required?: boolean }[] = [
  { key: 'date', label: 'Order Date', required: true },
  { key: 'product', label: 'Product Name', required: true },
  { key: 'revenue', label: 'Revenue / Sales', required: true },
  { key: 'category', label: 'Category' },
  { key: 'region', label: 'Region' },
  { key: 'country', label: 'Country' },
  { key: 'channel', label: 'Sales Channel' },
  { key: 'segment', label: 'Customer Segment' },
  { key: 'units', label: 'Units / Qty' },
  { key: 'unitPrice', label: 'Unit Price' },
  { key: 'cost', label: 'Cost / COGS' },
  { key: 'discountPct', label: 'Discount %' },
  { key: 'salesRep', label: 'Sales Rep' },
  { key: 'customer', label: 'Customer' },
  { key: 'orderId', label: 'Order ID' },
  { key: 'sku', label: 'SKU' },
  { key: 'status', label: 'Order Status' },
];

export function ImportView({
  datasets,
  activeDatasetId,
  onImportDataset,
  onSelectDataset,
  onDeleteDataset,
}: ImportViewProps) {
  const [sourceTab, setSourceTab] = useState<'file' | 'sql' | 'api'>('file');
  const [dragActive, setDragActive] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [parsed, setParsed] = useState<ParsedTableData | null>(null);
  const [selectedSheet, setSelectedSheet] = useState<string>('');
  const [mapping, setMapping] = useState<ColumnMapping | null>(null);
  const [datasetName, setDatasetName] = useState('');
  const [sqlText, setSqlText] = useState(SAMPLE_SQL_DUMP);
  const [apiUrl, setApiUrl] = useState('');
  const [apiToken, setApiToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const loadParsedData = (data: ParsedTableData) => {
    setParsed(data);
    setSelectedSheet(data.sheetNames?.[0] ?? '');
    setMapping(autoDetectMapping(data.headers));
    const baseName = data.fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
    setDatasetName(baseName.charAt(0).toUpperCase() + baseName.slice(1));
    setErrorMsg(null);
    setStatusNote(null);
  };

  const handleFile = async (file: File) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await parseUploadedFile(file);
      loadParsedData(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to parse the selected file.');
    } finally {
      setLoading(false);
    }
  };

  const handleFileInput = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void handleFile(file);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  };

  const handleSheetChange = (sheetName: string) => {
    if (!parsed?.workbook) return;
    setSelectedSheet(sheetName);
    const { headers, rows } = extractSheetRows(parsed.workbook, sheetName);
    setParsed({ ...parsed, headers, rows });
    setMapping(autoDetectMapping(headers));
  };

  const handleParseSqlOrJson = () => {
    setErrorMsg(null);
    const trimmed = sqlText.trim();
    if (!trimmed) {
      setErrorMsg('Paste SQL INSERT statements or a JSON array before parsing.');
      return;
    }
    try {
      const data =
        trimmed.startsWith('[') || trimmed.startsWith('{')
          ? parseJsonText(trimmed, 'database_snapshot.json')
          : parseSqlInserts(trimmed, 'database_export.sql');
      loadParsedData(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not parse SQL/JSON input.');
    }
  };

  const handleFetchApi = async () => {
    setErrorMsg(null);
    const url = apiUrl.trim();
    if (!url || !/^https?:\/\//i.test(url)) {
      setErrorMsg('Enter a valid http:// or https:// JSON API endpoint URL.');
      return;
    }
    setLoading(true);
    try {
      const headers: Record<string, string> = { Accept: 'application/json' };
      if (apiToken.trim()) {
        headers.Authorization = `Bearer ${apiToken.trim()}`;
      }
      const res = await fetch(url, { headers });
      if (!res.ok) {
        throw new Error(`Endpoint responded with status ${res.status} (${res.statusText}).`);
      }
      const text = await res.text();
      const data = parseJsonText(text, new URL(url).hostname);
      loadParsedData({ ...data, detectedType: 'json' });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `${err.message} Confirm the endpoint enables CORS for browser requests.`
          : 'Failed to fetch data from endpoint.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmImport = () => {
    if (!parsed || !mapping) return;
    const records = mapRowsToSalesRecords(
      parsed.rows,
      mapping,
      `ds${Date.now().toString().slice(-5)}`
    );
    const sourceType: DatasetSourceType =
      sourceTab === 'api' ? 'api' : parsed.detectedType;
    const newDataset: SalesDataset = {
      id: `custom-${Date.now()}`,
      name: datasetName.trim() || parsed.fileName,
      description: `Imported from ${parsed.fileName} (${records.length} rows).`,
      sourceType,
      sourceLabel:
        sourceTab === 'api'
          ? `REST API · ${apiUrl.trim().replace(/^https?:\/\//, '').slice(0, 42)}`
          : selectedSheet
            ? `${parsed.fileName} · ${selectedSheet}`
            : parsed.fileName,
      importedAt: new Date().toISOString().slice(0, 10),
      records,
    };
    onImportDataset(newDataset);
    setParsed(null);
    setMapping(null);
    setStatusNote(`Imported "${newDataset.name}" with ${records.length} records.`);
  };

  const handleDownloadSampleCsv = () => {
    const firstBuiltIn = datasets.find((d) => d.isBuiltIn);
    if (firstBuiltIn) {
      exportToCsv(firstBuiltIn.records.slice(0, 60), 'sample_sales_template.csv');
    }
  };

  const handleDownloadSampleExcel = () => {
    const firstBuiltIn = datasets.find((d) => d.isBuiltIn);
    if (firstBuiltIn) {
      exportToExcel(firstBuiltIn.records.slice(0, 60), 'sample_sales_template.xlsx');
    }
  };

  return (
    <div className="space-y-6">
      {/* Importer Panel */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Import Sales & Revenue Data
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Bring in Excel workbooks, CSV exports, SQL dumps, or live JSON database endpoints.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 shrink-0">
            {[
              { id: 'file' as const, label: 'Excel / CSV', icon: FileSpreadsheet },
              { id: 'sql' as const, label: 'SQL / JSON', icon: Database },
              { id: 'api' as const, label: 'REST Database', icon: Globe },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setSourceTab(id);
                  setErrorMsg(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  sourceTab === id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>

        {statusNote && (
          <div className="flex items-center gap-2 px-4 py-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs font-medium text-emerald-800 dark:text-emerald-300">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusNote}</span>
          </div>
        )}

        {errorMsg && (
          <div className="px-4 py-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs font-medium text-rose-800 dark:text-rose-300">
            {errorMsg}
          </div>
        )}

        {/* Source 1: File Upload */}
        {sourceTab === 'file' && (
          <div className="space-y-4">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl p-10 text-center transition-colors ${
                dragActive
                  ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30'
                  : 'border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-950/40'
              }`}
            >
              <Upload className="w-7 h-7 mx-auto text-slate-400 dark:text-slate-500" />
              <p className="mt-3 text-sm font-medium text-slate-900 dark:text-slate-100">
                Drop an Excel, CSV, JSON, or SQL file here
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Supports .xlsx, .xls, .ods, .csv, .tsv, .json, and .sql dumps · Parsed locally in your browser
              </p>
              <label className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium cursor-pointer transition-colors">
                <span>{loading ? 'Parsing file...' : 'Choose File'}</span>
                <input
                  type="file"
                  accept=".xlsx,.xls,.ods,.csv,.tsv,.json,.sql"
                  onChange={handleFileInput}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-slate-600 dark:text-slate-400">
              <span>Need a starter spreadsheet to test importing?</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadSampleCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium"
                >
                  <Download className="w-3.5 h-3.5" />
                  Sample CSV
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSampleExcel}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Sample Excel (.xlsx)
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Source 2: SQL / JSON Paste */}
        {sourceTab === 'sql' && (
          <div className="space-y-3">
            <label
              htmlFor="sql-json-textarea"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Paste SQL <code className="font-mono">INSERT INTO ... VALUES (...)</code> statements or a JSON array
            </label>
            <textarea
              id="sql-json-textarea"
              rows={9}
              value={sqlText}
              onChange={(e) => setSqlText(e.target.value)}
              spellCheck={false}
              className="w-full p-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-xs text-slate-800 dark:text-slate-200 leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            />
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setSqlText(SAMPLE_SQL_DUMP)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              >
                Load sample SQL script
              </button>
              <button
                type="button"
                onClick={handleParseSqlOrJson}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium transition-colors"
              >
                Parse & Preview Data
              </button>
            </div>
          </div>
        )}

        {/* Source 3: REST / JSON Database Endpoint */}
        {sourceTab === 'api' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label
                  htmlFor="api-endpoint-url"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Database REST / JSON Endpoint URL
                </label>
                <input
                  id="api-endpoint-url"
                  type="url"
                  value={apiUrl}
                  onChange={(e) => setApiUrl(e.target.value)}
                  placeholder="https://api.example.com/v1/sales-orders"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                />
              </div>
              <div>
                <label
                  htmlFor="api-bearer-token"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Bearer Token (optional)
                </label>
                <input
                  id="api-bearer-token"
                  type="password"
                  value={apiToken}
                  onChange={(e) => setApiToken(e.target.value)}
                  placeholder="Used for this request only"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                />
              </div>
            </div>
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Expects a JSON array of records or an object containing an array field.
              </p>
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleFetchApi()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-medium transition-colors"
              >
                {loading ? 'Connecting...' : 'Fetch & Preview'}
              </button>
            </div>
          </div>
        )}

        {/* Column Mapping & Preview Step */}
        {parsed && mapping && (
          <div className="pt-5 mt-5 border-t border-slate-200 dark:border-slate-800 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <div className="md:col-span-2">
                <label
                  htmlFor="import-dataset-name"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Dataset Display Name
                </label>
                <input
                  id="import-dataset-name"
                  type="text"
                  value={datasetName}
                  onChange={(e) => setDatasetName(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                />
              </div>
              {parsed.sheetNames && parsed.sheetNames.length > 1 && (
                <div>
                  <label
                    htmlFor="excel-sheet-select"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Excel Sheet
                  </label>
                  <select
                    id="excel-sheet-select"
                    value={selectedSheet}
                    onChange={(e) => handleSheetChange(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
                  >
                    {parsed.sheetNames.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">
                Map Columns ({parsed.rows.length} rows detected)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                Matching columns were auto-detected. Adjust any field before importing.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {MAPPING_FIELDS.map((field) => (
                  <div key={field.key}>
                    <label
                      htmlFor={`map-${field.key}`}
                      className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1"
                    >
                      {field.label}
                      {field.required ? ' *' : ''}
                    </label>
                    <select
                      id={`map-${field.key}`}
                      value={mapping[field.key]}
                      onChange={(e) =>
                        setMapping({ ...mapping, [field.key]: e.target.value })
                      }
                      className="w-full h-8 px-2 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    >
                      <option value="">— Ignore / default —</option>
                      {parsed.headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>

            {/* 5-row preview */}
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
                    {parsed.headers.slice(0, 8).map((h) => (
                      <th key={h} className="py-2 px-3 text-left font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {parsed.rows.slice(0, 5).map((row, idx) => (
                    <tr key={idx} className="h-9">
                      {parsed.headers.slice(0, 8).map((h) => (
                        <td
                          key={h}
                          className="px-3 text-slate-700 dark:text-slate-300 font-mono tabular-nums whitespace-nowrap max-w-[160px] truncate"
                        >
                          {String(row[h] ?? '')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setParsed(null);
                  setMapping(null);
                }}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmImport}
                className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium transition-colors"
              >
                Import {parsed.rows.length} Records & Analyze
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Saved Datasets Manager */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Available Datasets
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Custom imports persist locally in your browser storage across reloads
          </p>
        </div>
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {datasets.map((ds) => {
            const isActive = ds.id === activeDatasetId;
            return (
              <li
                key={ds.id}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {ds.name}
                    </span>
                    {isActive && (
                      <span className="text-xs font-medium text-blue-700 dark:text-blue-400">
                        · Active
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {ds.sourceLabel} · {ds.records.length.toLocaleString()} rows · Added {ds.importedAt}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {!isActive && (
                    <button
                      type="button"
                      onClick={() => onSelectDataset(ds.id)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      Load Dataset
                    </button>
                  )}
                  {!ds.isBuiltIn && (
                    <button
                      type="button"
                      onClick={() => onDeleteDataset(ds.id)}
                      aria-label={`Delete ${ds.name}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
