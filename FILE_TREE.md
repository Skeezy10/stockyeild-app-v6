redmeat-os/
├── PRODUCT_SPEC.md
├── README.md
├── TROUBLESHOOTING.md
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── postcss.config.js
├── next.config.js
├── .env.example
├── .gitignore
├── vercel.json
│
├── public/
│   └── favicon.ico
│
├── templates/                    # CSV templates for users
│   ├── grid_template.csv
│   ├── saleyard_template.csv
│   └── lamb_grid_template.csv
│
├── src/
│   ├── app/
│   │   ├── layout.tsx           # Root layout with providers
│   │   ├── page.tsx             # Today Dashboard (home)
│   │   ├── globals.css
│   │   │
│   │   ├── scanner/
│   │   │   └── page.tsx         # Channel Scanner
│   │   │
│   │   ├── grids/
│   │   │   └── page.tsx         # Grid Manager
│   │   │
│   │   ├── alerts/
│   │   │   └── page.tsx         # Alerts page
│   │   │
│   │   ├── admin/
│   │   │   └── page.tsx         # Admin settings
│   │   │
│   │   ├── login/
│   │   │   └── page.tsx         # Magic link login
│   │   │
│   │   └── api/
│   │       ├── ingest/
│   │       │   └── route.ts     # Cron endpoint for data ingestion
│   │       ├── upload/
│   │       │   └── route.ts     # CSV upload handler
│   │       ├── prices/
│   │       │   └── route.ts     # Get current prices
│   │       ├── alerts/
│   │       │   └── route.ts     # Get/manage alerts
│   │       └── mock/
│   │           └── route.ts     # Generate mock data
│   │
│   ├── components/
│   │   ├── ui/                  # shadcn/ui components
│   │   │   ├── button.tsx
│   │   │   ├── card.tsx
│   │   │   ├── badge.tsx
│   │   │   ├── table.tsx
│   │   │   ├── select.tsx
│   │   │   ├── input.tsx
│   │   │   ├── alert.tsx
│   │   │   ├── tabs.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── label.tsx
│   │   │   ├── skeleton.tsx
│   │   │   └── toast.tsx
│   │   │
│   │   ├── layout/
│   │   │   ├── Header.tsx
│   │   │   ├── Sidebar.tsx
│   │   │   └── MobileNav.tsx
│   │   │
│   │   ├── dashboard/
│   │   │   ├── TodayBrief.tsx
│   │   │   ├── RegimeFlag.tsx
│   │   │   ├── ChannelRecommendation.tsx
│   │   │   ├── TopAlerts.tsx
│   │   │   ├── PriceSparkline.tsx
│   │   │   └── BasisChart.tsx
│   │   │
│   │   ├── scanner/
│   │   │   ├── ChannelTable.tsx
│   │   │   ├── FilterBar.tsx
│   │   │   └── RegionCard.tsx
│   │   │
│   │   ├── grids/
│   │   │   ├── GridUploader.tsx
│   │   │   ├── ColumnMapper.tsx
│   │   │   └── GridHistory.tsx
│   │   │
│   │   └── alerts/
│   │       ├── AlertCard.tsx
│   │       └── AlertFilters.tsx
│   │
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts        # Browser client
│   │   │   ├── server.ts        # Server client
│   │   │   └── middleware.ts    # Auth middleware
│   │   │
│   │   ├── adapters/
│   │   │   ├── types.ts         # Adapter interfaces
│   │   │   ├── MockAdapter.ts   # Demo data generator
│   │   │   ├── PublicAdapter.ts # MLA scraper
│   │   │   └── ManualAdapter.ts # CSV processor
│   │   │
│   │   ├── pricing/
│   │   │   ├── calculator.ts    # Effective price calc
│   │   │   ├── transport.ts     # Freight costs
│   │   │   ├── basis.ts         # Basis spread calc
│   │   │   └── confidence.ts    # Confidence scoring
│   │   │
│   │   ├── analysis/
│   │   │   ├── regime.ts        # Regime detection
│   │   │   ├── alerts.ts        # Alert generation
│   │   │   └── brief.ts         # Today Brief generator
│   │   │
│   │   ├── constants.ts         # Regions, categories, defaults
│   │   ├── utils.ts             # Helper functions
│   │   └── types.ts             # TypeScript types
│   │
│   ├── hooks/
│   │   ├── usePrices.ts
│   │   ├── useAlerts.ts
│   │   └── useRegime.ts
│   │
│   └── middleware.ts            # Next.js middleware for auth
│
└── supabase/
    ├── migrations/
    │   └── 001_initial_schema.sql
    └── seed.sql
