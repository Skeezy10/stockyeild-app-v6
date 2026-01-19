# AI Procurement Intelligence Agent

**Institutional intelligence for procurement teams, powered by historical data.**

---

## Overview

The AI Procurement Intelligence Agent learns from your organization's historical procurement transactions and surfaces patterns as **observations** — not recommendations.

### What the Agent Does

- ✅ Identifies historically effective procurement patterns
- ✅ Flags high-variance behaviours that may indicate risk
- ✅ Detects regime-conditional effectiveness (what works when)
- ✅ Observes supplier and channel performance over time
- ✅ Presents findings as contextual insights

### What the Agent Does NOT Do

- ❌ Recommend specific purchases
- ❌ Say "buy", "sell", or "should"
- ❌ Predict prices
- ❌ Optimize SKUs
- ❌ Assume any specific business model

---

## Part 1: Procurement History Data Layer

### Where Your Data Lives

All procurement history is stored locally in your browser using `localStorage`. For production deployments, the schema supports Supabase/PostgreSQL storage.

**Important**: The agent only READS this data. It never modifies or deletes historical records.

### How to Add Data

1. Navigate to **History** in the main menu
2. Click **Upload** or drag a CSV file
3. Map your columns to the expected fields
4. Click **Import**

### CSV Schema

#### Required Fields

| Field | Description | Example |
|-------|-------------|---------|
| `transactionDate` | Date of transaction | `2024-01-15` or `15/01/2024` |
| `channel` | Procurement channel | `grid`, `direct`, `saleyard`, `contract`, `spot` |
| `category` | Product category | `cattle`, `lamb` |
| `unitPrice` | Price per unit | `685` |
| `priceUnit` | Unit of price | `ckg_dw`, `per_head` |
| `volume` | Quantity | `120` |
| `volumeUnit` | Unit of volume | `head`, `kg`, `tonnes` |

#### Optional Fields (Improve Insight Quality)

| Field | Description |
|-------|-------------|
| `supplierId` | Your internal supplier code |
| `supplierName` | Supplier name |
| `supplierGroup` | Parent group |
| `supplierType` | `producer`, `feedlot`, `agent`, etc. |
| `region` | Geographic region |
| `plant` | Receiving plant/depot |
| `marketIndicator` | Market price at time of transaction |
| `indicatorName` | Name of the indicator (e.g., EYCI) |
| `qualityScore` | Quality assessment (0-100) |
| `deliveryVariance` | Days early (−) or late (+) |
| `executionNotes` | Free text notes |

### Sample CSV

```csv
transactionDate,channel,category,unitPrice,priceUnit,volume,volumeUnit,supplierName,region,marketIndicator
2024-01-15,grid,cattle,685,ckg_dw,120,head,ABC Beef,NSW,680
2024-01-16,saleyard,cattle,672,ckg_dw,85,head,Dubbo Saleyards,NSW,678
2024-01-18,direct,lamb,795,ckg_dw,200,head,Smith Family Farm,VIC,790
```

---

## Part 2: How the Agent Works

### Data Quality Requirements

| Transactions | Agent Capability |
|-------------|------------------|
| < 10 | Cannot generate insights |
| 10 - 50 | Basic patterns, low confidence |
| 50 - 200 | Good pattern detection |
| 200+ | Full capability, high confidence |

The agent also considers:
- **Date span**: At least 3-6 months recommended
- **Field completeness**: More optional fields = richer insights
- **Supplier diversity**: Multiple suppliers enable comparison
- **Channel diversity**: Multiple channels enable effectiveness analysis

### What Gets Analysed

1. **Supplier Performance**
   - Price vs market indicator
   - Price variance
   - Delivery reliability
   - Regime-specific performance

2. **Channel Effectiveness**
   - Average cost vs market
   - Variability
   - Volume share
   - Effectiveness under different regimes

3. **Timing Patterns**
   - Day-of-week patterns
   - Seasonal patterns

4. **Regime Behaviours**
   - How procurement changed under different market conditions
   - Which approaches worked in which regimes

---

## How Insights Are Presented

### Insight Types

| Type | Icon | Description |
|------|------|-------------|
| **Warning** | ⚠️ | Potential risk or concern observed |
| **Pattern** | 📈 | Historical pattern identified |
| **Variance** | 📊 | High variability detected |
| **Regime** | 🔄 | Behaviour specific to market conditions |
| **Context** | ℹ️ | Background information |

### Behaviour Classifications

| Classification | Meaning |
|----------------|---------|
| **Historically Effective** | This approach has correlated with better outcomes |
| **Historically Inefficient** | This approach has correlated with worse outcomes |
| **High Variance** | Outcomes have been unpredictable |
| **Conditionally Effective** | Works well under specific conditions |
| **Insufficient Data** | Not enough history to assess |
| **Neutral** | No clear pattern detected |

### Example Insights

> **Historical Pattern Observed**
> 
> "Under similar conditions, this sourcing approach has historically resulted in higher effective costs than alternatives."
> 
> *Based on 47 transactions over 8 months. 72% confidence.*

> **Supplier Performance Pattern**
> 
> "Transactions with ABC Beef have historically been 3.2% below market indicator average."
> 
> *Based on 28 transactions over 12 months.*

> **Regime-Conditional Effectiveness**
> 
> "The direct channel has historically performed well under tight supply conditions, delivering pricing 4.5% below market average in those periods."

---

## Integration with Other Features

### Dashboard

The dashboard shows:
- **Procurement Intelligence** summary card
- Top warning if one exists
- Link to full insights

### Suggested Moves

Insights inform suggested moves but are separate:
- Moves = What the market data suggests
- Insights = What your history shows

---

## Data Privacy & Storage

| Environment | Storage |
|-------------|---------|
| Demo/Local | Browser localStorage |
| Production | Supabase PostgreSQL (if configured) |

**Key principles**:
- Data is append-only
- Agent never modifies raw data
- No data is sent to external services
- Analysis runs locally in browser

---

## Future Expansion

The data schema is designed for future integration with:
- ERP systems
- Automated API feeds
- Multi-tenancy
- Historical exports

---

## Troubleshooting

### "No insights available"

- Upload at least 10 transactions
- Ensure required fields are mapped correctly
- Check data quality score on History page

### Low confidence scores

- Add more transactions
- Include more optional fields
- Ensure `marketIndicator` field is populated for regime analysis

### Insights seem wrong

- Verify data quality (History page shows issues)
- Check that dates are parsed correctly
- Review that price units are consistent

---

## Summary

The AI Procurement Intelligence Agent provides **institutional memory** for your procurement team. It learns what has worked, what hasn't, and under what conditions — then presents this as observations to inform (not replace) human decision-making.

**Key points**:
1. Upload historical data via CSV
2. Agent analyses patterns automatically
3. Insights appear on dashboard and Intelligence page
4. Language is observational, never prescriptive
5. Past patterns may not predict future outcomes
