# Sales & Revenue Analysis Dashboard (RevenueLens)

An interactive business intelligence dashboard built with React, TypeScript, Tailwind CSS, Recharts, SheetJS (`xlsx`), and PapaParse for analyzing sales and revenue performance across Excel, CSV, SQL, and REST/JSON database sources.

## Key Features

- **Multi-Source Data Import**
  - **Excel Workbooks (`.xlsx`, `.xls`, `.ods`)**: Multi-sheet selection and automatic column detection parsed client-side.
  - **CSV / TSV Exports**: Fast streaming parse via PapaParse with live 5-row preview and field mapping.
  - **Database Sources**: Parse SQL `INSERT INTO ... VALUES (...)` scripts, paste JSON arrays, or fetch directly from a REST/JSON database endpoint (with optional Bearer auth).
  - **Starter Templates & Persistence**: Download sample CSV/Excel templates and persist imported custom datasets locally in `localStorage`.
- **Executive KPI Tracking**
  - Total Revenue, Gross Profit, Profit Margin, Units Sold, and Average Order Value (AOV) with period-over-period delta comparisons (H2 vs H1 or selected window vs prior equal period).
  - Automated statistical business insights covering peak seasonality, product concentration, regional leadership, channel efficiency, and margin watchlists.
- **Interactive Visualizations & Slicers**
  - Revenue & Profit Trend chart with **Area / Bar / Line** toggles, **Week / Month / Quarter** aggregation, and **3-Period Moving Average** overlay.
  - Top-Performing Products horizontal bar chart, Pareto cumulative concentration curve, and Volume vs. Margin scatter matrix.
  - Regional Revenue donut, Top Markets by Country bar chart, Channel Efficiency table, Segment Contribution bars, and Sales Rep Leaderboard.
  - Cross-filtering slicers for Date Presets (`All`, `Q1`–`Q4`, `Last 90d`, custom dates), Region, Category, Channel, Customer Segment, Order Status, and live search.
- **Data Explorer & Export**
  - Sortable, paginated transaction table with row-level inspection drawer.
  - One-click export of filtered records to **CSV** or **Excel (`.xlsx`)**.
- **Light & Dark Mode**
  - Crisp neutral light theme with full Tailwind v4 `.dark` mode support.

## Built-In Sample Datasets

1. **Global Hardware & Retail (FY26)** — 420 orders across 12 hardware products, 4 regions, and 4 channels.
2. **Enterprise Cloud Subscriptions (FY26)** — 240 B2B software deals spanning core platform, data infrastructure, and security.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4
- **Charts**: Recharts
- **Data Parsing & Export**: `xlsx` (SheetJS), `papaparse`
- **Icons**: `lucide-react`

## Local Setup

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## Project Structure

```text
src/
├── App.tsx                       # App shell, dataset state, theme, routing
├── index.css                     # Tailwind v4 tokens and typography setup
├── types/
│   └── sales.ts                  # TypeScript interfaces
├── data/
│   └── sampleDatasets.ts         # Seeded Retail & SaaS datasets + SQL sample
├── utils/
│   ├── analytics.ts              # Filtering, KPIs, time series, insights
│   └── fileParsers.ts            # Excel, CSV, JSON, SQL parsers & exporters
└── components/
    ├── Sidebar.tsx               # Navigation & dataset switcher
    ├── TopBar.tsx                # Breadcrumbs, theme switch, export & import
    ├── SlicerBar.tsx             # Date range presets & dimension slicers
    ├── OverviewView.tsx          # KPIs, trend chart, insights, breakdowns
    ├── ProductsView.tsx          # Category, Pareto, scatter matrix, table
    ├── RegionsView.tsx           # Regions, countries, channels, rep leaderboard
    ├── DataExplorerView.tsx      # High-density table & detail drawer
    └── ImportView.tsx            # Excel/CSV/SQL/API importer & column mapper
```

## License

Apache-2.0
