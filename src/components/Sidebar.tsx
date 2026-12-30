import {
  BarChart3,
  Database,
  Globe2,
  Package,
  Table2,
  Upload,
  X,
} from 'lucide-react';
import { NavTab, SalesDataset } from '../types/sales';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  datasets: SalesDataset[];
  activeDatasetId: string;
  onSelectDataset: (id: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof BarChart3 }[] = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'regions', label: 'Regions & Channels', icon: Globe2 },
  { id: 'explorer', label: 'Data Explorer', icon: Table2 },
  { id: 'import', label: 'Import Data', icon: Upload },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  datasets,
  activeDatasetId,
  onSelectDataset,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const activeDataset = datasets.find((d) => d.id === activeDatasetId) ?? datasets[0];

  const handleNav = (tab: NavTab) => {
    onSelectTab(tab);
    onCloseMobile();
  };

  const content = (
    <div className="flex h-full flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      {/* Brand header */}
      <div className="flex items-center justify-between px-5 h-16 border-b border-slate-200 dark:border-slate-800 shrink-0">
        <button
          type="button"
          onClick={() => handleNav('overview')}
          className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
        >
          RevenueLens
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Primary Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1" aria-label="Dashboard sections">
        <p className="px-3 pb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
          Analytics Views
        </p>
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleNav(id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                active
                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800/70'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}

        {/* Dataset switcher */}
        <div className="pt-6 mt-6 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between px-3 pb-2">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Active Dataset
            </p>
            <span className="text-xs font-mono tabular-nums text-slate-400 dark:text-slate-500">
              {datasets.length}
            </span>
          </div>
          <div className="px-2">
            <label htmlFor="sidebar-dataset-select" className="sr-only">
              Select active dataset
            </label>
            <select
              id="sidebar-dataset-select"
              value={activeDatasetId}
              onChange={(e) => onSelectDataset(e.target.value)}
              className="w-full h-9 px-2.5 text-xs font-medium rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              {datasets.map((ds) => (
                <option key={ds.id} value={ds.id}>
                  {ds.name}
                </option>
              ))}
            </select>
          </div>
          {activeDataset && (
            <div className="px-3 pt-3 space-y-1 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-medium">
                <Database className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                <span className="truncate">{activeDataset.sourceLabel}</span>
              </div>
              <p className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {activeDataset.records.length.toLocaleString()} rows · {activeDataset.sourceType.toUpperCase()}
              </p>
            </div>
          )}
        </div>
      </nav>

      {/* Quiet bottom utility */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
        <p className="leading-relaxed">
          Import Excel, CSV, JSON, or SQL snapshots to analyze custom revenue data locally.
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {content}
      </aside>

      {/* Mobile slide-over */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <button
            type="button"
            aria-label="Close overlay"
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">{content}</div>
        </div>
      )}
    </>
  );
}
