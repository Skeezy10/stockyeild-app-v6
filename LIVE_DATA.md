# Live Data Configuration Guide

**Making your MeatOS terminal pull real market data automatically.**

---

## Overview

MeatOS can operate in two modes:

| Mode | Data Source | Configuration |
|------|-------------|---------------|
| **Demo Mode** | Simulated prices | Default, no setup required |
| **Live Mode** | Real market data | API keys required |

The app automatically falls back to demo data if live feeds fail, so you'll always see prices.

---

## What Data is Now Live

When properly configured, MeatOS fetches:

| Data Feed | Source | Update Frequency | API Key Required |
|-----------|--------|------------------|------------------|
| **Cattle Indicators** | MLA Statistics | Every 4 hours | Yes (MLA subscription) |
| **Lamb Indicators** | MLA Statistics | Every 4 hours | Yes (MLA subscription) |
| **AUD/USD Rate** | Free FX APIs | Every hour | No (optional for premium) |
| **Rainfall/Drought** | Open-Meteo | Every 6 hours | No |

---

## How to Enable Live Data

### Step 1: Get API Keys

**MLA Market Data (Primary - Cattle & Lamb)**

1. Go to: https://www.mla.com.au/statistics-data/
2. Create an account or log in
3. Subscribe to the Statistics API
4. Copy your API key

*Note: MLA has different subscription tiers. Basic access may be free, full access requires subscription.*

**FX Data (Optional - Already Works Without)**

The app uses free exchange rate APIs by default. For premium features:

1. Go to: https://www.alphavantage.co/support/#api-key
2. Sign up for free API key
3. Copy your key

**Weather Data (No Key Needed)**

Uses Open-Meteo free API automatically. No action required.

---

### Step 2: Add Keys to Vercel

1. Go to Vercel → Your Project → Settings → Environment Variables

2. Add these variables:

| Variable | Value | Notes |
|----------|-------|-------|
| `MLA_API_KEY` | Your MLA key | Required for cattle/lamb |
| `FX_API_KEY` | Your Alpha Vantage key | Optional |
| `FX_PROVIDER` | `exchangerate` | Default, or `alphavantage` |

3. Click "Save"

4. Go to Deployments → Click three dots → Redeploy

---

### Step 3: Verify It's Working

1. Open your app and go to **Status** page
2. You should see:
   - **MLA Market Data**: Status = "Healthy" (if API key is valid)
   - **AUD/USD Exchange**: Status = "Healthy"
   - **Weather/Rainfall**: Status = "Healthy"

3. Check the **Last Fetch** times are recent

4. Look for the banner:
   - 🟢 "Live Data Active" = Real data is flowing
   - 🟡 "Demo Mode" = Still using simulated data

---

## How to Confirm You're Not Using Demo Data

### Method 1: Check the Status Page

Go to `/status` and look at:
- Overall system status
- Each data source's "Last Fetch" time
- Whether "Live Sources" shows 3/3 healthy

### Method 2: Check the Dashboard Banner

- **Green banner** at top = Live data active
- **Yellow banner** at top = Demo mode active

### Method 3: Check the API Response

1. Open browser developer tools (F12)
2. Go to Network tab
3. Refresh the dashboard
4. Find the `/api/prices` request
5. Look at the response for:
   ```json
   "dataStatus": {
     "isLive": true,
     "sources": ["MLA Live", "FX", "Weather"]
   }
   ```

If `isLive` is `false`, you're using demo/fallback data.

### Method 4: Check FX Rate

The dashboard shows the AUD/USD rate. If it's exactly `0.6500` or `0.65`, that's the fallback estimate. A real rate would be something like `0.6523`.

---

## Update Schedules

The app refreshes data automatically:

| Feed | Schedule | Vercel Cron |
|------|----------|-------------|
| All feeds | Every 4 hours | `0 */4 * * *` |
| Dashboard | Every 60 seconds | Auto-refresh |

### Manual Refresh

You can force an update at any time:
1. Click "Refresh" button on any page
2. Or go to: `https://your-app.vercel.app/api/ingest`

---

## Troubleshooting Live Feeds

### "Still showing Demo Mode"

**Cause**: API keys not set correctly

**Fix**:
1. Check Vercel → Settings → Environment Variables
2. Make sure `MLA_API_KEY` is set
3. Redeploy after adding variables

### "MLA Status: Offline"

**Cause**: Invalid API key or network issue

**Fix**:
1. Verify your MLA API key is correct
2. Check if MLA Statistics API is available: https://statistics.mla.com.au/
3. Wait and try again (may be temporary outage)

### "FX Status: Using Fallback"

**Cause**: Free FX API rate limit or temporary unavailability

**This is OK!** The app will retry next cycle. Fallback rate (0.65) is reasonable.

**To fix permanently**:
1. Get Alpha Vantage API key (free)
2. Add `FX_API_KEY` and set `FX_PROVIDER=alphavantage`

### "Weather Status: Offline"

**Cause**: Open-Meteo API temporarily unavailable

**This is rare.** Open-Meteo is very reliable. Wait and it will recover.

---

## Data Sources Explained

### MLA Statistics API

**What it provides**:
- EYCI (Eastern Young Cattle Indicator)
- WYCI (Western Young Cattle Indicator)
- ESTLI (Eastern States Trade Lamb Indicator)
- Saleyard throughput
- Slaughter numbers

**Coverage**: Eastern states (NSW, VIC, QLD, SA) + WA for WYCI

**How it's used**: Primary source for saleyard channel prices

### FX Data

**What it provides**:
- Current AUD/USD exchange rate
- 24-hour change percentage

**How it's used**: 
- Affects "FX Driven" regime detection
- Weak AUD = export competition = higher prices

### Weather/Rainfall

**What it provides**:
- 30-day rainfall totals by region
- Drought status assessment
- Pasture condition estimates

**How it's used**:
- Supply pressure signals
- Drought = forced selling = temporary oversupply
- Good rain = producers hold stock = tighter supply

---

## Costs

| Service | Cost |
|---------|------|
| **MLA Statistics** | Varies (some free, full access requires subscription) |
| **Alpha Vantage FX** | Free (500 calls/day) |
| **Open-Meteo Weather** | Free (unlimited for non-commercial) |
| **Vercel Hosting** | Free tier sufficient for basic use |
| **Supabase Database** | Free tier sufficient for basic use |

**Total for basic live data**: $0 (using free tiers)
**Total for full MLA access**: MLA subscription fee (contact MLA for pricing)

---

## Technical Details

### How Live Feeds Work

1. **Cron Job** runs every 4 hours on Vercel
2. **DataOrchestrator** coordinates all adapters:
   - MLAAdapter → Fetches EYCI, WYCI, ESTLI
   - FXAdapter → Fetches AUD/USD
   - WeatherAdapter → Fetches rainfall for 6 regions
3. Data is **cached** for fast dashboard access
4. **Fallback** to mock data if any feed fails
5. **Dashboard auto-refreshes** every 60 seconds from cache

### Data Flow

```
Vercel Cron (every 4h)
    ↓
/api/ingest
    ↓
DataOrchestrator
    ├── MLAAdapter → MLA API → Cattle/Lamb prices
    ├── FXAdapter → Free FX API → AUD/USD rate
    └── WeatherAdapter → Open-Meteo → Rainfall/drought
    ↓
Combined into PricePoint[]
    ↓
Dashboard displays
```

### API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/ingest` | GET/POST | Trigger data ingestion |
| `/api/prices` | GET | Get current prices + analysis |
| `/api/upload` | POST | Upload CSV (manual backup) |

---

## Questions?

### "Do I need all live feeds for the app to work?"

No. The app works fine with just demo data. Live feeds enhance accuracy.

### "What if MLA API is down?"

The app automatically falls back to demo data. You'll see a banner indicating this.

### "How accurate is the demo data?"

Demo data is based on realistic market ranges but is simulated. It's good for testing but shouldn't be used for actual procurement decisions.

### "Can I add my own data sources?"

Yes. Create a new adapter in `/src/lib/adapters/` following the pattern of existing adapters. Update DataOrchestrator to include your adapter.
