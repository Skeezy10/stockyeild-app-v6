# Quick Start Guide — 5 Minute Deployment

**No coding required. Just follow these steps.**

---

## Prerequisites
- Email address (for sign-ups)
- Web browser
- The `redmeat-os.zip` file

---

## Step 1: Create Supabase Database (2 minutes)

1. Go to **https://supabase.com**
2. Click **Start your project** → **Continue with GitHub**
3. Click **New Project**
4. Enter:
   - Name: `meatos`
   - Password: Click **Generate** (save this!)
   - Region: `Australia East (Sydney)`
5. Click **Create new project**
6. Wait 2 minutes

### Set up tables:
1. Click **SQL Editor** (left sidebar)
2. Click **New Query**
3. Copy ALL text from `supabase/migrations/001_initial_schema.sql`
4. Paste and click **Run**
5. ✅ Should say "Success"

### Get your keys:
1. Click **Settings** → **API**
2. Copy and save:
   - **Project URL**: `https://xxx.supabase.co`
   - **anon public key**: `eyJ...` (long string)

---

## Step 2: Upload Code to GitHub (2 minutes)

1. Go to **https://github.com** (sign up if needed)
2. Click **+** → **New repository**
3. Name: `meatos` → Click **Create repository**
4. Click **uploading an existing file**
5. Unzip `redmeat-os.zip` on your computer
6. Drag ALL files from the unzipped folder
7. Click **Commit changes**

---

## Step 3: Deploy to Vercel (1 minute)

1. Go to **https://vercel.com** → **Sign Up with GitHub**
2. Click **Add New** → **Project**
3. Find `meatos` and click **Import**
4. Add these **Environment Variables**:

| Name | Value |
|------|-------|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon key |
| `NEXT_PUBLIC_DEMO_MODE` | `true` |
| `CRON_SECRET` | `any-random-text-123` |

5. Click **Deploy**
6. Wait 2-3 minutes
7. Click your URL to see your app! 🎉

---

## Verify It Works

✅ Dashboard loads with "Today's Market"  
✅ 5 bullets visible in Today's Brief  
✅ Market Regime banner shows  
✅ Scanner shows 6 regions  
✅ WA/NT marked as "Signal Only"  

---

## Common Fixes

**Blank page?** → Check environment variables in Vercel Settings

**Database error?** → Run the SQL schema in Supabase SQL Editor

**Prices look random?** → That's Demo Mode! Upload real grids to see real data.

---

## Next Steps

1. Upload your processor grids (Grids page)
2. Bookmark your app URL
3. Check back daily for market updates

---

**Full documentation**: See DEPLOYMENT.md and TROUBLESHOOTING.md
