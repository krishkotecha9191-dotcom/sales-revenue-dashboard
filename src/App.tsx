/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { DataExplorerView } from './components/DataExplorerView';
import { ImportView } from './components/ImportView';
import { OverviewView } from './components/OverviewView';
import { ProductsView } from './components/ProductsView';
import { RegionsView } from './components/RegionsView';
import { Sidebar } from './components/Sidebar';
import { SlicerBar } from './components/SlicerBar';
import { TopBar } from './components/TopBar';
import { BUILT_IN_DATASETS } from './data/sampleDatasets';
import { FilterState, NavTab, SalesDataset } from './types/sales';
import {
  computeKpis,
  filterRecords,
  generateInsights,
  getDateBounds,
  getUniqueValues,
} from './utils/analytics';
import { exportToCsv } from './utils/fileParsers';

const STORAGE_KEY_DATASETS = 'revenuelens_custom_datasets_v1';
const STORAGE_KEY_THEME = 'revenuelens_theme_v1';

const EMPTY_FILTERS: FilterState = {
  datePreset: 'all',
  startDate: '',
  endDate: '',
  regions: [],
  categories: [],
  channels: [],
  segments: [],
  statuses: [],
  products: [],
  salesReps: [],
  search: '',
};

function loadCustomDatasets(): SalesDataset[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_DATASETS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [customDatasets, setCustomDatasets] = useState<SalesDataset[]>(() => loadCustomDatasets());
  const allDatasets = useMemo(
    () => [...BUILT_IN_DATASETS, ...customDatasets],
    [customDatasets]
  );

  const [activeDatasetId, setActiveDatasetId] = useState<string>(BUILT_IN_DATASETS[0].id);
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_THEME) === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem(STORAGE_KEY_THEME, darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage quota errors
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_DATASETS, JSON.stringify(customDatasets));
    } catch {
      // ignore storage quota errors
    }
  }, [customDatasets]);

  const activeDataset = useMemo(
    () => allDatasets.find((d) => d.id === activeDatasetId) ?? allDatasets[0],
    [allDatasets, activeDatasetId]
  );

  const allRecords = activeDataset.records;
  const { minDate, maxDate } = useMemo(() => getDateBounds(allRecords), [allRecords]);

  const regionOptions = useMemo(() => getUniqueValues(allRecords, 'region'), [allRecords]);
  const categoryOptions = useMemo(() => getUniqueValues(allRecords, 'category'), [allRecords]);
  const channelOptions = useMemo(() => getUniqueValues(allRecords, 'channel'), [allRecords]);
  const segmentOptions = useMemo(() => getUniqueValues(allRecords, 'segment'), [allRecords]);

  const filteredRecords = useMemo(
    () => filterRecords(allRecords, filters),
    [allRecords, filters]
  );

  const kpis = useMemo(
    () => computeKpis(filteredRecords, allRecords, filters),
    [filteredRecords, allRecords, filters]
  );

  const insights = useMemo(() => generateInsights(filteredRecords), [filteredRecords]);

  const handleSelectDataset = (id: string) => {
    setActiveDatasetId(id);
    setFilters(EMPTY_FILTERS);
    if (activeTab === 'import') {
      setActiveTab('overview');
    }
  };

  const handleImportDataset = (dataset: SalesDataset) => {
    setCustomDatasets((prev) => [dataset, ...prev]);
    setActiveDatasetId(dataset.id);
    setFilters(EMPTY_FILTERS);
    setActiveTab('overview');
  };

  const handleDeleteDataset = (id: string) => {
    setCustomDatasets((prev) => prev.filter((d) => d.id !== id));
    if (activeDatasetId === id) {
      setActiveDatasetId(BUILT_IN_DATASETS[0].id);
      setFilters(EMPTY_FILTERS);
    }
  };

  const handleExportCsv = () => {
    const slug = activeDataset.name.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    exportToCsv(filteredRecords, `${slug}_filtered.csv`);
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        datasets={allDatasets}
        activeDatasetId={activeDataset.id}
        onSelectDataset={handleSelectDataset}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          activeTab={activeTab}
          datasetName={activeDataset.name}
          filteredCount={filteredRecords.length}
          totalCount={allRecords.length}
          darkMode={darkMode}
          onToggleDark={() => setDarkMode((d) => !d)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onExportCsv={handleExportCsv}
          onOpenImport={() => setActiveTab('import')}
        />

        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
          {activeTab !== 'import' && (
            <SlicerBar
              filters={filters}
              onChange={setFilters}
              onReset={() => setFilters(EMPTY_FILTERS)}
              regionOptions={regionOptions}
              categoryOptions={categoryOptions}
              channelOptions={channelOptions}
              segmentOptions={segmentOptions}
              minDate={minDate}
              maxDate={maxDate}
            />
          )}

          {activeTab === 'overview' && (
            <OverviewView
              records={filteredRecords}
              kpis={kpis}
              insights={insights}
              filters={filters}
              onUpdateFilters={setFilters}
              onResetFilters={() => setFilters(EMPTY_FILTERS)}
              onViewAllProducts={() => setActiveTab('products')}
              darkMode={darkMode}
            />
          )}

          {activeTab === 'products' && (
            <ProductsView
              records={filteredRecords}
              filters={filters}
              onUpdateFilters={setFilters}
              darkMode={darkMode}
            />
          )}

          {activeTab === 'regions' && (
            <RegionsView
              records={filteredRecords}
              filters={filters}
              onUpdateFilters={setFilters}
              darkMode={darkMode}
            />
          )}

          {activeTab === 'explorer' && (
            <DataExplorerView
              records={filteredRecords}
              datasetName={activeDataset.name}
            />
          )}

          {activeTab === 'import' && (
            <ImportView
              datasets={allDatasets}
              activeDatasetId={activeDataset.id}
              onImportDataset={handleImportDataset}
              onSelectDataset={handleSelectDataset}
              onDeleteDataset={handleDeleteDataset}
            />
          )}
        </main>
      </div>
    </div>
  );
}
