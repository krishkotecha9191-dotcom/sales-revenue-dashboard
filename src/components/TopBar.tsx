import { Download, Menu, Moon, Sun, Upload } from 'lucide-react';
import { NavTab } from '../types/sales';

interface TopBarProps {
  activeTab: NavTab;
  datasetName: string;
  filteredCount: number;
  totalCount: number;
  darkMode: boolean;
  onToggleDark: () => void;
  onOpenMobileMenu: () => void;
  onExportCsv: () => void;
  onOpenImport: () => void;
}

const TAB_LABELS: Record<NavTab, string> = {
  overview: 'Overview',
  products: 'Products',
  regions: 'Regions & Channels',
  explorer: 'Data Explorer',
  import: 'Import Data',
};

export function TopBar({
  activeTab,
  datasetName,
  filteredCount,
  totalCount,
  darkMode,
  onToggleDark,
  onOpenMobileMenu,
  onExportCsv,
  onOpenImport,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="text-slate-500 dark:text-slate-400 truncate hidden sm:inline">
            {datasetName}
          </span>
          <span className="text-slate-300 dark:text-slate-700 hidden sm:inline" aria-hidden="true">
            /
          </span>
          <span className="font-display font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
            {TAB_LABELS[activeTab]}
          </span>
          <span className="hidden md:inline text-slate-300 dark:text-slate-700" aria-hidden="true">
            ·
          </span>
          <span className="hidden md:inline text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
            {filteredCount.toLocaleString()} of {totalCount.toLocaleString()} rows
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onToggleDark}
          aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
          className="h-9 w-9 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {activeTab !== 'import' && (
          <button
            type="button"
            onClick={onExportCsv}
            className="hidden sm:inline-flex items-center gap-2 h-9 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenImport}
          className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>Import Data</span>
        </button>
      </div>
    </header>
  );
}
