# Red Meat Procurement OS

**A Bloomberg-style terminal for Australian red meat buyers.**

Real-time market intelligence with automated live data feeds. Compare Grid vs Saleyard vs Direct pricing across all states, see transport-adjusted effective prices, and get actionable recommendations.

---

## 🚀 Key Features

### Live Data Feeds (Automatic)
- **MLA Market Indicators**: EYCI, ESTLI, WYCI (requires API key)
- **AUD/USD Exchange Rate**: Free, automatic hourly updates
- **Weather/Rainfall**: Australian livestock regions (free)

### Market Intelligence
- **Today Dashboard**: 5-bullet executive summary, updated every 60 seconds
- **Regime Detection**: Supply-driven, demand-driven, FX-driven, shock events
- **Channel Scanner**: Compare Grid/Saleyard/Direct across NSW, VIC, QLD, SA, WA, NT
- **Transport-Adjusted Prices**: Effective c/kg includes freight (critical for WA/NT)
- **Alerts**: Divergence alerts, sudden moves, regime shifts with explanations

### Data Management
- **Grid Editor**: In-app editing (primary)
- **CSV Import**: Upload processor grids (fallback)
- **Demo Mode**: Works immediately with realistic simulated data

---

## 📊 Data Flow

```
┌─────────────────────────────────────────────────────────────┐
│                    LIVE DATA FEEDS                          │
├─────────────────────────────────────────────────────────────┤
│  MLA API ────────┐                                          │
│  (Cattle/Lamb)   │                                          │
│                  ├───► DataOrchestrator ───► Dashboard      │
│  FX API ─────────┤         │                                │
│  (AUD/USD)       │         │                                │
│                  │         ▼                                │
│  Weather API ────┤     Mock Fallback                        │
│  (Rainfall)      │     (if live fails)                      │
└─────────────────────────────────────────────────────────────┘

Update Schedule:
- MLA Data: Every 4 hours (Vercel cron)
- FX Data: Every hour
- Weather: Every 6 hours
- Dashboard: Every 60 seconds (auto-refresh)
```

---

## ⚡ Quick Start

### 5-Minute Deployment (No Coding Required)

1. **Create Supabase Project** (free)
   - Go to [supabase.com](https://supabase.com)
   - Create project → Run schema SQL

2. **Deploy to Vercel** (free)
   - Import this repo
   - Add environment variables
   - Deploy

3. **Configure Live Data** (optional)
   - Add `MLA_API_KEY` for live cattle/lamb prices
   - Without keys, uses demo data automatically

**Detailed instructions**: See [QUICKSTART.md](./QUICKSTART.md) or [DEPLOYMENT.md](./DEPLOYMENT.md)

---

## 🔧 Environment Variables

### Required
| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anonymous key |
| `CRON_SECRET` | Random string for cron security |

### Live Data (Optional)
| Variable | Description |
|----------|-------------|
| `MLA_API_KEY` | MLA Statistics API key ([get one](https://www.mla.com.au/statistics-data/)) |
| `FX_API_KEY` | Alpha Vantage key (optional, free tier works) |
| `FX_PROVIDER` | `exchangerate` (default, free) or `alphavantage` |

---

## 📈 Live Data Sources

| Source | Data | Update Frequency | API Key |
|--------|------|------------------|---------|
| **MLA Statistics** | EYCI, ESTLI, WYCI | Every 4 hours | Required |
| **Exchange Rate API** | AUD/USD | Hourly | Not required |
| **Open-Meteo** | Rainfall, drought | Every 6 hours | Not required |

### Automatic Fallback
If any live feed fails:
1. App shows yellow "Demo Mode" banner
2. Uses realistic simulated data
3. Never crashes or shows empty states

---

## 📱 Pages

| Page | Purpose |
|------|---------|
| **Dashboard** (`/`) | Today's Brief, Regime Flag, FX Rate, Quick Actions |
| **Scanner** (`/scanner`) | Channel comparison table with freight impact |
| **Grids** (`/grids`) | Edit processor grids, CSV import |
| **Alerts** (`/alerts`) | Active alerts with explanations |
| **Status** (`/status`) | Data health panel, ingestion status |

---

## 🚨 WA/NT Handling

Western Australia and Northern Territory have:
- Higher freight costs (12-18c/kg)
- "Signal Only" saleyard prices (no direct quotes)
- Visual warnings throughout the app

---

## 📁 Documentation

| Document | Description |
|----------|-------------|
| [QUICKSTART.md](./QUICKSTART.md) | 5-minute deployment guide |
| [DEPLOYMENT.md](./DEPLOYMENT.md) | Detailed deployment steps |
| [LIVE_DATA.md](./LIVE_DATA.md) | Live feed configuration |
| [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) | Common issues and fixes |

---

## 🛠 Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS + shadcn/ui
- **Database**: Supabase (PostgreSQL)
- **Hosting**: Vercel
- **Charts**: Recharts

---

## 📂 Project Structure

```
redmeat-os/
├── src/
│   ├── app/                 # Next.js pages
│   │   ├── page.tsx         # Dashboard
│   │   ├── scanner/         # Channel Scanner
│   │   ├── grids/           # Grid Manager
│   │   ├── alerts/          # Alerts
│   │   ├── status/          # Data Health
│   │   └── api/             # API routes
│   ├── components/          # React components
│   ├── lib/
│   │   ├── adapters/        # Live data sources
│   │   │   ├── MLAAdapter.ts      # MLA market data
│   │   │   ├── FXAdapter.ts       # AUD/USD rates
│   │   │   ├── WeatherAdapter.ts  # Rainfall/drought
│   │   │   ├── DataOrchestrator.ts # Coordinates feeds
│   │   │   └── MockAdapter.ts     # Fallback data
│   │   ├── analysis/        # Regime, alerts, brief
│   │   └── pricing/         # Price calculations
│   └── hooks/               # React hooks
├── supabase/                # Database schema
└── public/templates/        # CSV templates
```

---

## 📜 License

MIT License - Use freely for your business.
