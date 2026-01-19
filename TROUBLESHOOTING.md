# Troubleshooting Guide

## Quick Fixes for Common Problems

### 🔴 Error Messages and Exact Fixes

| Error Message | Cause | Exact Fix |
|--------------|-------|-----------|
| `NEXT_PUBLIC_SUPABASE_URL is not defined` | Missing environment variable | Go to Vercel → Settings → Environment Variables → Add `NEXT_PUBLIC_SUPABASE_URL` with your Supabase Project URL → Redeploy |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY is not defined` | Missing environment variable | Go to Vercel → Settings → Environment Variables → Add `NEXT_PUBLIC_SUPABASE_ANON_KEY` with your Supabase anon key → Redeploy |
| `Invalid API key` | Wrong Supabase key copied | Go to Supabase → Settings → API → Copy the "anon public" key (NOT service_role) → Update in Vercel → Redeploy |
| `JWT expired` or `JWT invalid` | Session timed out | Refresh the page (F5 or Ctrl+R) |
| `relation "prices" does not exist` | Database schema not set up | Go to Supabase → SQL Editor → Paste contents of `001_initial_schema.sql` → Click Run |
| `relation "grids" does not exist` | Database schema not set up | Same as above |
| `Failed to fetch` | Network error or API not responding | Check your internet connection, wait 30 seconds, refresh the page |
| `Cannot read property of undefined` | Data not loaded yet | Wait for the page to fully load, or refresh |
| `Unexpected token < in JSON` | API returning HTML error | Check Vercel deployment status, redeploy if needed |
| `Module not found` | Missing dependency | Delete `.next` folder in GitHub repo, redeploy |
| `ENOENT: no such file or directory` | Missing file | Re-upload all files from the ZIP to GitHub |
| `CORS error` | Cross-origin issue | Check that Supabase URL is correct in environment variables |
| `429 Too Many Requests` | Rate limit hit | Wait 1 minute and try again |
| `500 Internal Server Error` | Server-side error | Check Vercel Functions logs, usually an environment variable issue |

---

## Top 10 Non-Coder Mistakes (And How to Fix Them)

### 1. "Page shows blank / white screen / infinite loading"

**Cause:** Missing or incorrect environment variables

**Fix Step-by-Step:**
1. Go to https://vercel.com
2. Click on your project name
3. Click "Settings" tab at the top
4. Click "Environment Variables" in the left sidebar
5. Check that these 4 variables exist:
   - `NEXT_PUBLIC_SUPABASE_URL` 
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_DEMO_MODE`
   - `CRON_SECRET`
6. If any are missing, add them:
   - Click "Add New"
   - Type the name exactly (including underscores)
   - Paste the value
   - Click "Save"
7. Go to "Deployments" tab
8. Click the three dots (⋮) on the latest deployment
9. Click "Redeploy"
10. Wait 2-3 minutes for it to complete
11. Refresh your app

---

### 2. "Error: Invalid API key"

**Cause:** You copied the wrong key from Supabase

**Fix Step-by-Step:**
1. Go to https://supabase.com and sign in
2. Click on your project
3. Click "Settings" (gear icon at bottom of left sidebar)
4. Click "API"
5. Find "Project API keys"
6. Look for **"anon public"** (the FIRST key listed)
7. Click the copy icon next to it
8. Go to Vercel → Settings → Environment Variables
9. Find `NEXT_PUBLIC_SUPABASE_ANON_KEY`
10. Click the three dots → Edit
11. Delete the old value
12. Paste the new value
13. Click Save
14. Redeploy (Deployments → three dots → Redeploy)

**Common mistake:** Copying the "service_role" key instead of "anon public"

---

### 3. "Database error / Table doesn't exist"

**Cause:** The database tables weren't created

**Fix Step-by-Step:**
1. Go to https://supabase.com and sign in
2. Click on your project
3. Click "SQL Editor" in the left sidebar
4. Click "New Query"
5. Open the file `supabase/migrations/001_initial_schema.sql` from your downloaded ZIP
6. Open it with Notepad (Windows) or TextEdit (Mac)
7. Select ALL text (Ctrl+A or Cmd+A)
8. Copy (Ctrl+C or Cmd+C)
9. Go back to Supabase SQL Editor
10. Click in the query area
11. Paste (Ctrl+V or Cmd+V)
12. Click the green "Run" button
13. You should see "Success. No rows returned"
14. Refresh your app

**If you see "relation already exists":** That's OK! It means the tables were already created. Continue using the app.

---

### 4. "CSV upload doesn't work / Invalid format"

**Cause:** Wrong file format or structure

**Fix Step-by-Step:**
1. Open your CSV file in Excel
2. Check that the FIRST ROW contains headers (not data):
   - For grids: `grade,price,weight_min,weight_max,conditions`
   - For saleyard: `date,region,category,saleyard_name,avg_price,head_count`
3. Check that the price column contains ONLY numbers:
   - ✅ Good: `720`
   - ❌ Bad: `$720` or `720c` or `720.00c/kg`
4. Delete any empty rows at the top
5. Save as CSV:
   - In Excel: File → Save As → Choose "CSV (Comma delimited) (*.csv)"
   - In Google Sheets: File → Download → Comma Separated Values (.csv)
6. Try uploading again

**Template location:** Download fresh templates from the Grids page in your app, or use:
- `public/templates/grid_template.csv`
- `public/templates/saleyard_template.csv`

---

### 5. "Prices look wrong / random numbers"

**This is expected in Demo Mode!**

**Explanation:** 
- Demo Mode generates simulated prices so the app always works
- The prices are realistic (within normal market ranges) but not real
- This ensures the app never shows a broken or empty state

**To use real prices:**
1. Upload your actual processor grids (Grid Manager page)
2. Upload saleyard data from your records
3. Real data will be blended with demo data
4. As you add more real data, it becomes more accurate

---

### 6. "Transport costs seem off for WA/NT"

**This is intentional!**

**Explanation:**
- WA and NT have HIGH freight costs due to distance
- Default assumptions:
  - WA: 850km average distance = ~12c/kg transport cost
  - NT: 1200km average distance = ~18c/kg transport cost
- These are built into the "Effective Price"

**What "Effective Price" means:**
- Base Price + Transport Cost = Effective Price (what you actually pay)
- Example: If WA base price is 640c and transport is 12c, effective is 652c

**Saleyard data for WA/NT:**
- Labeled "Signal Only" because saleyard activity is limited
- Use as a directional indicator, not a firm price
- For actual procurement, use Grid or Direct channels

---

### 7. "I can't log in / No login page"

**Explanation:** Authentication is OPTIONAL for the MVP

**Current setup:**
- The app works without login
- All data is accessible to anyone with the URL
- This is fine for personal/single-user use

**To add authentication (optional):**
1. Go to Supabase → Authentication → Settings
2. Enable "Email" provider
3. Configure email templates
4. The /login page will then work with magic link emails

---

### 8. "Deploy failed on Vercel"

**Cause:** Usually a file or configuration issue

**Fix Step-by-Step:**
1. Go to Vercel → your project → Deployments
2. Click on the failed deployment (red X)
3. Scroll through the build log
4. Look for red text showing the error
5. Common errors and fixes:

**"Module not found: Can't resolve '@/lib/...'**
- Fix: Make sure all files from the ZIP were uploaded to GitHub
- Check that the `src` folder contains `lib`, `components`, `app`, `hooks`

**"Type error: ..."**
- Fix: Usually means a file is corrupted. Re-download the ZIP and re-upload all files.

**"Command failed with exit code 1"**
- Fix: Check the line above for the actual error message

---

### 9. "Changes I made aren't showing"

**Cause:** Browser cache or deployment not complete

**Fix Step-by-Step:**
1. Hard refresh your browser:
   - Windows: Ctrl + Shift + R
   - Mac: Cmd + Shift + R
2. If that doesn't work:
   - Open browser DevTools (F12)
   - Right-click the refresh button
   - Click "Empty Cache and Hard Reload"
3. Check Vercel deployment status:
   - Go to Vercel → your project → Deployments
   - Make sure the latest deployment shows a green checkmark
   - If it's still building (yellow), wait for it to complete

---

### 10. "Function timeout errors"

**Cause:** Operation took too long (Vercel free tier has 10-second limit)

**This is rare in normal use.** If it happens:

**Quick fix:**
1. Refresh the page
2. Try again (data is cached, so second try is usually faster)

**If it keeps happening:**
- You may be hitting the free tier limits
- Consider upgrading to Vercel Pro ($20/month) for 60-second timeout
- Or wait a few minutes and try again (you may have hit a rate limit)

---

## Checking if Everything Works

### Dashboard Checklist
- [ ] Page loads without errors
- [ ] "Today's Market" heading visible
- [ ] Market Regime banner shows (colored background)
- [ ] 5 bullet points in "Today's Brief"
- [ ] Cattle and Lamb price boxes show numbers
- [ ] Sparkline charts display

### Scanner Checklist
- [ ] Table loads with data
- [ ] All 6 regions shown (NSW, VIC, QLD, SA, WA, NT)
- [ ] WA and NT show "Signal Only" badge
- [ ] "Suggested Action" column shows text
- [ ] Filters work (try selecting just "Cattle")

### Grids Checklist
- [ ] Page loads
- [ ] Upload area visible
- [ ] Can drag/drop a CSV file
- [ ] File appears in "Uploaded Grids" table after upload

### Alerts Checklist
- [ ] Page loads
- [ ] Either shows alerts OR "All Clear" message
- [ ] Severity badges are colored (red/amber/blue)
- [ ] "Acknowledge" button works

### Status Checklist
- [ ] Page loads
- [ ] Overall status shows (Healthy/Degraded/Offline)
- [ ] MockAdapter shows as "Healthy"
- [ ] Coverage shows a percentage

---

## Getting More Help

### Before asking for help:
1. ✅ Read through this troubleshooting guide
2. ✅ Hard refresh the page (Ctrl+Shift+R)
3. ✅ Check Vercel deployment status
4. ✅ Verify all 4 environment variables are set
5. ✅ Confirm database schema was run in Supabase

### Information to gather:
1. Screenshot of the error (full page)
2. The exact error message (copy the text)
3. Which step you're stuck on
4. What you've already tried

### Check the browser console:
1. Press F12 to open Developer Tools
2. Click the "Console" tab
3. Look for red error messages
4. Copy these when asking for help

---

## Resetting to Clean State

If everything is broken and you want to start completely fresh:

### Option 1: Reset Database Only
1. Go to Supabase → SQL Editor
2. Run this command:
   ```sql
   DROP SCHEMA public CASCADE;
   CREATE SCHEMA public;
   GRANT ALL ON SCHEMA public TO postgres;
   GRANT ALL ON SCHEMA public TO public;
   ```
3. Re-run the schema from `001_initial_schema.sql`
4. Refresh your app

### Option 2: Full Reset
1. Delete the project in Vercel (Settings → Delete Project)
2. Delete the repository in GitHub (Settings → Delete Repository)
3. Optionally delete the Supabase project (Settings → Delete Project)
4. Start fresh from Step 1 of the deployment guide

---

## Performance Tips

1. **First load is always slower** (2-5 seconds) — data is being generated
2. **Subsequent loads are fast** (< 1 second) — data is cached
3. **Use Chrome or Edge** — best performance with modern browsers
4. **Mobile works** but desktop is the primary design
5. **Auto-refresh** happens every 60 seconds — you don't need to manually refresh
6. **Bookmark your app URL** for quick access
