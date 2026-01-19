# Red Meat Procurement OS — Product Spec

## What It Is
A web-based intelligence tool for red meat buyers (processors, wholesalers) in Australia. It answers one question: **"Which channel should I buy from today, and at what price?"**

## Core Value Proposition
- **See all channels in one view**: Grid vs Saleyard vs Direct pricing for Cattle and Lamb
- **Understand in 10 seconds**: Clear recommendations, not data overload
- **React faster**: Alerts when markets diverge or regimes shift

## Users
Primary: Procurement managers at meat processors and wholesalers
Secondary: Trading desk analysts, category managers

## Key Screens

### 1. Today Dashboard (Home)
- **Today Brief**: 5 bullet summary of what matters today
- **Regime Flag**: Supply-driven / Demand-driven / FX-driven / Liquidity-driven / Shock-driven
- **Top Recommendation**: Which channel to lean into, by category
- **Divergence Alerts**: Where basis spreads are unusual
- **Mini Charts**: EYCI trend, Grid vs Saleyard spread

### 2. Channel Scanner
- Filterable table: Region × Category × Channel
- Shows: Effective c/kg (transport-adjusted), Confidence score, vs Yesterday, Basis to Grid
- Sortable by opportunity (biggest discount to grid)

### 3. Grid Manager (Admin)
- Upload grid CSVs
- Map columns (idiot-proof wizard)
- View grid history and lag vs market

### 4. Alerts
- List of triggered alerts with severity
- Each alert: What happened, Why it matters, Suggested action

## Data Sources (Adapter Pattern)

| Adapter | Source | Frequency | Status |
|---------|--------|-----------|--------|
| MockAdapter | Generated demo data | On-demand | ✅ Default |
| PublicAdapter | MLA market reports (scrape) | Daily | ✅ MVP |
| ManualUploadAdapter | CSV uploads | Manual | ✅ MVP |
| APIAdapter | Paid feeds (future) | Real-time | 🔮 Future |

## Pricing Math (MVP)

```
Effective c/kg = Base Price 
                 - Transport Cost (fuel × distance × $/km factor)
                 + Quality Adjustments (if grid)

Basis = Grid Effective Price - Saleyard Effective Price

Confidence = f(data_age, price_volatility, completeness)
           = 0-100 score
```

### Transport Assumptions (Default)
| Origin → Destination | Distance (km) | Cost (c/kg) |
|---------------------|---------------|-------------|
| NSW → Sydney        | 300           | 3.0         |
| VIC → Melbourne     | 200           | 2.0         |
| QLD → Brisbane      | 400           | 4.0         |
| SA → Adelaide       | 250           | 2.5         |
| WA → Perth          | 800           | 8.0         |
| NT → Darwin         | 1200          | 12.0        |

## Regime Detection (MVP)
Simple rule-based flags based on indicator movements:
- **Supply-driven**: Cattle-on-feed up >5%, prices soft
- **Demand-driven**: Export demand up, prices firm
- **FX-driven**: AUD move >2% in week
- **Liquidity-driven**: Low saleyard volumes
- **Shock-driven**: Any indicator moved >3 std devs

## Tech Stack
- Next.js 14 (App Router) + TypeScript
- Tailwind CSS + shadcn/ui
- Supabase (Postgres + Auth)
- Vercel (Hosting + Cron)
- Recharts (Charts)

## MVP Scope
✅ Mock data works immediately
✅ CSV upload for grids and saleyard
✅ Channel comparison with transport adjustment
✅ Today Brief with recommendations
✅ Basic alerts (divergence, regime shift)
✅ Mobile-responsive (desktop-first)

## Out of Scope (V1)
- Real-time API integrations
- Multi-user permissions
- Historical backtesting
- PDF report export
- Notifications (email/SMS)
