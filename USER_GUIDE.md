# Stock Yield — User Guide

## What Is Stock Yield?

Stock Yield is a procurement intelligence tool for livestock buyers. It answers three questions every morning:

1. **What is the market telling me?** — Current prices, trends, and regime
2. **What position is defensible?** — Hold, raise, or lower bids
3. **How do I explain this?** — Talking points for your manager

The dashboard is designed for 10-second comprehension. Glance, decide, move on.

---

## Quick Start

1. Open the app
2. Look at **Today's Position** (the big card at the top)
3. Note the action: **Hold**, **Raise**, or **Lower**
4. Check the **confidence level** (High/Medium/Low)
5. Read the 3 bullet points explaining why this position is defensible

That's it. You now have your morning briefing.

---

## Navigation

| Tab | Purpose |
|-----|---------|
| **Today** | Morning briefing — your primary view |
| **Moves** | Detailed breakdown of all suggested moves by region/category |
| **Scanner** | Compare prices across all channels (grid, saleyard, direct) |
| **Intelligence** | AI-generated insights from historical patterns |
| **Grids** | Upload and manage processor grid prices |
| **Alerts** | Price movements and market events requiring attention |
| **History** | Track your procurement decisions over time |
| **Status** | System health and data freshness |

---

## Understanding Today's Dashboard

### The Position Card

This is the most important element. It tells you what to do.

```
┌─────────────────────────────────────────┐
│  TODAY'S POSITION — CATTLE              │
│                                         │
│  ↓ Lower Bids                           │
│  Market conditions support reduced offers│
│                                         │
│  Suggested Range: -5 to -10c/kg         │
│  Confidence: High                       │
│                                         │
│  Why This Position Is Defensible:       │
│  ✓ EYCI down 12c/kg this week          │
│  ✓ Saleyard clearance rates falling    │
│  ✓ Grid prices softening across NSW    │
└─────────────────────────────────────────┘
```

**Actions explained:**

| Action | Meaning | When It Appears |
|--------|---------|-----------------|
| **Hold** | Maintain current pricing | Market is stable or unclear |
| **Raise** | Increase your bid prices | Supply tightening, competition increasing |
| **Lower** | Reduce your bid prices | Supply increasing, prices softening |

**Confidence levels:**

| Level | Meaning |
|-------|---------|
| **High** | Strong, consistent signals across multiple sources |
| **Medium** | Mixed signals, proceed with normal caution |
| **Low** | Limited data or conflicting signals — wider outcomes possible |

### Market Regime

Below the position card, you'll see the current market regime:

| Regime | Meaning |
|--------|---------|
| **Buyer Favourable** | Prices trending down, supply adequate |
| **Balanced** | Normal market conditions |
| **Seller Favourable** | Prices trending up, supply tight |
| **Disrupted** | Unusual volatility or external shocks |

### Decision Defence

Click "How to explain this decision" to expand talking points you can use with your manager or team. These are written in neutral, professional language.

Example:
> "We are maintaining current pricing levels. This position is supported by stable market conditions and does not expose us to unnecessary execution risk."

---

## Moves Page

The Moves page shows all suggested actions broken down by:
- **Category**: Cattle vs Lamb
- **Region**: NSW, VIC, QLD, SA, WA

Each move includes:
- Action (Hold/Raise/Lower)
- Magnitude range (e.g., +5 to +10c/kg)
- Confidence score
- Top 3 reasons
- Price breakdown (base + freight = effective delivered price)

### Reality Layer

At the top of the Moves page, you can input your actual situation:
- Current coverage percentage
- Days of stock remaining
- Urgency level

This adjusts the recommendations. If you're under-covered with 3 days of stock, the system will be more aggressive about raising bids to secure supply.

---

## Scanner Page

The Scanner shows a live comparison of all pricing channels:

| Channel | Description |
|---------|-------------|
| **Grid** | Processor published prices (uploaded by you) |
| **Saleyard** | Public auction results |
| **Direct** | Paddock/direct purchase estimates |

### How to Read the Table

Each row shows:
- Grade/specification
- Price per channel
- Best channel (highlighted)
- Spread vs benchmark

**Color coding:**
- 🟢 Green = favourable for buyer (below benchmark)
- 🔴 Red = unfavourable (above benchmark)
- ⚪ Grey = neutral

### Filters

Use the filter bar to narrow by:
- Region (NSW, VIC, QLD, etc.)
- Category (Cattle, Lamb)
- Grade (specific specifications)

---

## Intelligence Page

This page shows AI-generated insights based on historical patterns:

### Insight Types

| Type | Example |
|------|---------|
| **Pattern** | "Grid-saleyard spread historically widens in Q4" |
| **Anomaly** | "Current EYCI is 15% below seasonal average" |
| **Opportunity** | "VIC grids currently 8c/kg below NSW for equivalent spec" |
| **Risk** | "Weather forecast suggests supply disruption in 2 weeks" |

### Using Insights

Insights are observational, not instructions. They highlight patterns you might miss. Always apply your own judgment.

---

## Grids Page

### Uploading Grid Data

1. Click **Upload Grid**
2. Select your CSV file
3. Map columns if prompted
4. Click **Import**

### CSV Format

Your grid CSV should include:
```
grade,price,region,effective_date
MSA MB2+ Steer,720,NSW,2025-01-20
Grain Fed 100 Day,680,NSW,2025-01-20
```

### Managing Grids

- View all uploaded grids
- See effective dates
- Compare current vs previous
- Delete outdated grids

---

## Alerts Page

Alerts notify you of market events requiring attention.

### Alert Severities

| Severity | Meaning | Action |
|----------|---------|--------|
| 🔴 **Critical** | Significant price move or supply event | Review immediately |
| 🟡 **Warning** | Notable change worth monitoring | Check within the day |
| 🔵 **Info** | General market update | Review when convenient |

### Alert Types

- **Price Movement**: Significant change in indicator prices
- **Spread Change**: Grid-saleyard spread moved unusually
- **Supply Signal**: Saleyard volumes or clearance rates changed
- **Regime Change**: Market shifted from one state to another

### Acknowledging Alerts

Click the ✓ button to acknowledge an alert. This removes it from the active list but keeps it in history.

---

## History Page

Track your procurement decisions over time.

### What's Recorded

- Date and time
- Position taken (Hold/Raise/Lower)
- Confidence at the time
- Actual market outcome (added later)
- Notes you've added

### Using History

1. Review past decisions to improve judgment
2. Identify patterns in when you were right/wrong
3. Build evidence for procurement reviews

---

## Status Page

Check system health and data freshness.

### Data Sources

| Source | Updates | Status Indicators |
|--------|---------|-------------------|
| MLA Indicators | Every 4 hours | 🟢 Live / 🔴 Stale |
| FX Rates | Every 4 hours | 🟢 Live / 🔴 Stale |
| Grid Data | Manual upload | Shows last upload date |
| Saleyard Data | Manual upload | Shows last upload date |

### Troubleshooting

| Issue | Solution |
|-------|----------|
| Data shows "Demo Mode" | Live feeds not configured — contact admin |
| Last updated > 24h ago | Check Status page, may need manual refresh |
| Prices seem wrong | Verify grid uploads are current |

---

## Best Practices

### Morning Routine (2 minutes)

1. Open Stock Yield
2. Check Today's Position
3. Note confidence level
4. Scan for critical alerts
5. Done — you have your direction

### Weekly Routine (10 minutes)

1. Review Moves page for all regions
2. Check Intelligence for new patterns
3. Upload fresh grid data if received
4. Acknowledge cleared alerts
5. Add notes to History for any major decisions

### When Confidence Is Low

- Don't ignore the recommendation, but apply wider margins
- Check the Scanner for more context
- Look at Intelligence for historical patterns
- Consider waiting 24h if no urgency

### When To Override

The system gives you a defensible position, not a mandatory one. Override when:
- You have information the system doesn't (e.g., private supplier intel)
- Your coverage situation is unusual
- Strategic relationship considerations apply

Document your reasoning in History when you override.

---

## Glossary

| Term | Definition |
|------|------------|
| **EYCI** | Eastern Young Cattle Indicator — benchmark price |
| **Grid** | Processor's published buying prices by specification |
| **Saleyard** | Public livestock auction market |
| **Clearance Rate** | Percentage of livestock sold at auction |
| **Spread** | Difference between two prices (e.g., grid vs saleyard) |
| **Regime** | Current market state (buyer/seller favourable, etc.) |
| **Coverage** | How much of your forward demand is already secured |
| **Basis** | The relationship between spot and forward prices |

---

## Support

If the system shows unexpected behavior:
1. Check the Status page for data issues
2. Try refreshing the page
3. Clear browser cache if problems persist

For feature requests or bugs, use the feedback button in the app.

---

*Stock Yield — Procurement Intelligence*
