# MeatOS Hardening — What Changed

**Version: 2.0 — Production-Ready**

This document explains the 7 fixes that transformed MeatOS from a demo into a trustworthy, operational tool.

---

## FIX 1 — Data Trust is Non-Negotiable ✅

### Problem
Numbers without provenance are not trustworthy.

### Solution
Every displayed value now includes:

| Component | Description |
|-----------|-------------|
| **Source** | Where the data came from (MLA API, Manual Upload, Mock Fallback) |
| **Last Updated** | Exact timestamp, displayed as "X minutes ago" |
| **Confidence** | 0-100% score, degraded if stale |
| **Health Indicator** | Visual badge (🟢 Live / 🟡 Stale / 🔴 Fallback) |

### Rules Enforced
- Stale data (>4 hours) is greyed out and confidence reduced
- Fallback data is clearly marked with red indicator
- No number appears without provenance

### Components Added
- `DataHealthIndicator.tsx` — Visual health badge
- `ProvenanceText.tsx` — Source and timestamp display
- `SystemHealthBanner.tsx` — Page-wide status banner

---

## FIX 2 — Reality Layer (Operational Constraints) ✅

### Problem
Market signals don't account for your position.

### Solution
Simple inputs that modify recommendations:

| Input | Effect |
|-------|--------|
| **Weekly Coverage %** | Low coverage → more aggressive signals |
| **Urgency** (Comfortable/Tight/Critical) | Critical → dampens "Lower" signals |
| **Notes** | Document constraints for team visibility |

### How It Works
- Coverage <50% → Pushes toward "Raise" signals
- Coverage >80% → More patience on "Hold"
- Critical urgency → Converts "Lower" to "Hold"
- Comfortable + High coverage → Full "Lower" signals

### Not an ERP
This is a constraint layer, not an optimizer. It captures the 3 things a buyer knows that the market doesn't.

### Component Added
- `RealityLayer.tsx` — Coverage and urgency input panel

---

## FIX 3 — Forced Actionable Outputs ✅

### Problem
Analysis without action is useless.

### Solution
Every region/category combination now has a **Suggested Move**:

| Field | Example |
|-------|---------|
| **Action** | Raise / Hold / Lower |
| **Magnitude** | −5 to −10c/kg |
| **Reasons** | MAX 3 bullets |
| **Confidence** | Explicit % with note if low |

### Rules Enforced
- No region/category without a suggested move
- Low confidence explicitly stated
- Reasons limited to 3 bullets maximum
- Magnitude is always a range, never absolute

### Components Added
- `SuggestedMoves.tsx` — Move cards and grid
- `/moves` page — Full suggested moves dashboard
- `TopMovesSummary` — Dashboard summary

---

## FIX 4 — Unarguable Maths ✅

### Problem
Black-box prices create distrust.

### Solution
Click any price to see full breakdown:

```
Base Price:        665.0c/kg
+ Freight:          +5.5c/kg
────────────────────────────
= Effective:       670.5c/kg
```

### Breakdown Includes
- Base price from source
- Freight adjustment by region
- Conversion factor (if dressing % applied)
- Assumptions (distance, rate, weight band)
- Sanity check warnings

### Admin-Editable Assumptions
Freight rates, dressing %, and weight bands can be adjusted in Admin → Transport Settings.

### Components Added
- `PriceBreakdown.tsx` — Expandable price details
- `PriceWithBreakdown.tsx` — Hover tooltip version

---

## FIX 5 — Macro Noise Killed ✅

### Problem
Dashboards showing FX and weather create noise.

### Solution
Macro signals now ONLY:
1. Influence effective cost
2. Influence confidence scores
3. Influence regime classification
4. Appear in explanation text WHEN they change the outcome

### What's Hidden
- No FX charts
- No weather dashboards
- No standalone macro panels

### What's Visible
- FX rate in status banner (when relevant)
- Regime changes attributed to FX/weather
- Explanation text references macro when it matters

---

## FIX 6 — Email Digest ✅

### Daily Digest (5:30 AM AEST)
Automated email containing:
- Today's Brief (5 bullets)
- Suggested Moves (top 6)
- Critical Alerts only
- Link to dashboard

### Alert Emails
Triggered ONLY when:
- A suggested move changes
- Confidence drops materially
- Regime shifts

### Configuration
```env
EMAIL_RECIPIENTS=buyer@example.com,team@example.com
RESEND_API_KEY=your-resend-api-key
EMAIL_FROM=MeatOS <noreply@meatos.app>
```

### No Spam
- One digest per day maximum
- Alerts only when actionable
- No dashboard dumps in email

---

## FIX 7 — Audit Log & Stability ✅

### Audit Log
Every significant event is logged:
- Grid changes
- Alerts triggered/acknowledged
- Data ingestion success/failure
- Regime shifts
- Move changes
- Emails sent

### Visibility
- `/status` page shows system health
- Audit log visible in dashboard sidebar
- All events timestamped

### Stability Signals
- Clear Live vs Fallback banner
- Professional, boring UI tone
- App works even when data fails
- Never shows broken/empty states

### Component Added
- `AuditLog.tsx` — Event log panel

---

## Summary of New Components

| Component | Location | Purpose |
|-----------|----------|---------|
| `DataHealthIndicator.tsx` | `/components/ui/` | Health badge |
| `PriceBreakdown.tsx` | `/components/ui/` | Price math display |
| `SuggestedMoves.tsx` | `/components/moves/` | Move cards |
| `RealityLayer.tsx` | `/components/moves/` | Coverage inputs |
| `AuditLog.tsx` | `/components/audit/` | Event log |

## Summary of New Pages

| Page | Route | Purpose |
|------|-------|---------|
| Suggested Moves | `/moves` | All actionable recommendations |

## Summary of New APIs

| Endpoint | Schedule | Purpose |
|----------|----------|---------|
| `/api/digest` | Daily 5:30 AM AEST | Email digest |

---

## How to Verify Hardening

1. **Data Trust**: Click any price → see breakdown with provenance
2. **Reality Layer**: Go to `/moves` → adjust coverage → see moves change
3. **Suggested Moves**: Every region/category has an action
4. **Audit Log**: Check `/status` → see recent activity
5. **Email**: Hit `/api/digest` → see generated email preview

---

## Default Behaviors

| Setting | Default |
|---------|---------|
| Coverage | 65% |
| Urgency | Comfortable |
| Stale threshold | 4 hours |
| Fallback threshold | 24 hours |
| Max reasons | 3 bullets |
| Digest time | 5:30 AM AEST |
| Auto-refresh | 60 seconds |

All defaults are sensible and require no configuration.
