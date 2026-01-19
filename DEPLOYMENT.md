# Red Meat Procurement OS — Complete Deployment Guide

**For non-technical users. No coding required.**

This guide walks you through every step to get your own copy of MeatOS running. Follow each step exactly as written.

---

## Table of Contents

1. [What You'll Need](#what-youll-need)
2. [Step 1: Create a GitHub Account](#step-1-create-a-github-account)
3. [Step 2: Create a Supabase Account & Project](#step-2-create-a-supabase-account--project)
4. [Step 3: Set Up the Database](#step-3-set-up-the-database)
5. [Step 4: Get Your Supabase Keys](#step-4-get-your-supabase-keys)
6. [Step 5: Create a Vercel Account](#step-5-create-a-vercel-account)
7. [Step 6: Upload Code to GitHub](#step-6-upload-code-to-github)
8. [Step 7: Deploy to Vercel](#step-7-deploy-to-vercel)
9. [Step 8: Verify Everything Works](#step-8-verify-everything-works)
10. [Step 9: Test CSV Uploads](#step-9-test-csv-uploads)
11. [Step 10: Verify Cron Jobs](#step-10-verify-cron-jobs)
12. [Final Checklist](#final-checklist)
13. [Troubleshooting](#troubleshooting)

---

## What You'll Need

Before you start, make sure you have:

- ✅ An email address
- ✅ A web browser (Chrome, Edge, or Safari recommended)
- ✅ The MeatOS code (the ZIP file you downloaded)
- ✅ About 30 minutes of time

**You do NOT need:**
- ❌ Any coding skills
- ❌ To install anything on your computer
- ❌ To pay for anything (all services have free tiers)

---

## Step 1: Create a GitHub Account

GitHub stores your code. It's free.

### Instructions:

1. Go to **https://github.com**
2. Click **"Sign up"** (top right)
3. Enter your email address
4. Create a password
5. Choose a username (e.g., `johnsmith-meatos`)
6. Complete the verification puzzle
7. Click **"Create account"**
8. Check your email and click the verification link

### How to verify it worked:
- You should see the GitHub dashboard
- Your username appears in the top right corner

---

## Step 2: Create a Supabase Account & Project

Supabase is your database. It's free for small projects.

### Instructions:

1. Go to **https://supabase.com**
2. Click **"Start your project"** (green button)
3. Click **"Continue with GitHub"**
4. Authorize Supabase to access your GitHub (click "Authorize")
5. You're now logged in!

### Create a New Project:

1. Click **"New Project"** (green button)
2. If asked, select "Create a new organization" and name it (e.g., "My Company")
3. Fill in the form:
   - **Name:** `meatos` (or any name you like)
   - **Database Password:** Click "Generate a password" 
   - **⚠️ IMPORTANT: Copy this password and save it somewhere safe!** You won't see it again.
   - **Region:** Choose `Australia East (Sydney)` for best performance
4. Click **"Create new project"**
5. Wait 2-3 minutes for the project to be created (you'll see a loading screen)

### How to verify it worked:
- You should see the Supabase dashboard with your project name
- The status should show "Healthy" (green dot)

---

## Step 3: Set Up the Database

Now you need to create the database tables that store your data.

### Instructions:

1. In your Supabase project, click **"SQL Editor"** in the left sidebar
2. Click **"New Query"** (top left)
3. You now need to paste the database setup code:

### Get the Database Code:

1. Open the file `supabase/migrations/001_initial_schema.sql` from the ZIP you downloaded
2. Open it with any text editor (Notepad on Windows, TextEdit on Mac)
3. Select ALL the text (Ctrl+A on Windows, Cmd+A on Mac)
4. Copy it (Ctrl+C or Cmd+C)

### Paste and Run:

1. Go back to the Supabase SQL Editor in your browser
2. Click in the big text area
3. Paste the code (Ctrl+V or Cmd+V)
4. Click **"Run"** (the green button, or press Ctrl+Enter)
5. Wait for it to complete (usually 2-5 seconds)

### How to verify it worked:
- You should see "Success. No rows returned" at the bottom
- If you click "Table Editor" in the sidebar, you should see tables like `prices`, `grids`, `alerts`

### If you get an error:
- Make sure you copied ALL the text
- Try pasting into a fresh query (click "New Query" again)
- Common error: "relation already exists" means you ran it twice — that's OK, continue

---

## Step 4: Get Your Supabase Keys

You need two pieces of information from Supabase. These are like passwords for your app.

### Instructions:

1. In Supabase, click **"Settings"** (gear icon at bottom of left sidebar)
2. Click **"API"** in the submenu
3. You'll see a page with "Project URL" and "Project API keys"

### Copy These Values:

**Value 1 - Project URL:**
- Find "Project URL" 
- It looks like: `https://abcdefghijklm.supabase.co`
- Click the **copy** icon next to it
- Paste it somewhere (a text file, Notes app, etc.)
- Label it: "SUPABASE_URL"

**Value 2 - Anon Key:**
- Find "Project API keys"
- Under that, find **"anon public"** (it's the first one)
- Click the **copy** icon next to it
- It's a very long string starting with `eyJhbGc...`
- Paste it in your notes
- Label it: "SUPABASE_ANON_KEY"

### Your notes should look like:
```
SUPABASE_URL: https://abcdefghijklm.supabase.co
SUPABASE_ANON_KEY: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**⚠️ Keep these safe! You'll need them in Step 7.**

---

## Step 5: Create a Vercel Account

Vercel runs your website. It's free for personal projects.

### Instructions:

1. Go to **https://vercel.com**
2. Click **"Sign Up"** (top right)
3. Click **"Continue with GitHub"**
4. Authorize Vercel to access your GitHub (click "Authorize")
5. You're now logged in!

### How to verify it worked:
- You should see the Vercel dashboard
- It may be empty (no projects yet) — that's fine

---

## Step 6: Upload Code to GitHub

Now you need to get the MeatOS code into GitHub so Vercel can access it.

### Option A: Using GitHub's Web Interface (Easiest)

1. Go to **https://github.com**
2. Click the **"+"** icon (top right) → **"New repository"**
3. Fill in:
   - **Repository name:** `meatos`
   - **Description:** (optional) `Red Meat Procurement OS`
   - **Public** or **Private:** Choose Private if you want only you to see it
4. Click **"Create repository"**
5. You'll see a page with instructions — ignore these
6. Click **"uploading an existing file"** link

### Upload the Files:

1. Unzip the `redmeat-os.zip` file on your computer
2. Open the `redmeat-os` folder
3. Select ALL files and folders inside (Ctrl+A)
4. Drag and drop them onto the GitHub upload page
5. Wait for all files to upload (this may take a minute)
6. Scroll down and click **"Commit changes"** (green button)

### How to verify it worked:
- You should see all your files listed in GitHub
- You should see folders like `src`, `public`, `supabase`
- You should see files like `package.json`, `README.md`

---

## Step 7: Deploy to Vercel

This is the final step — making your app live on the internet!

### Instructions:

1. Go to **https://vercel.com**
2. Click **"Add New..."** → **"Project"**
3. Find your `meatos` repository in the list
4. Click **"Import"** next to it

### Configure the Project:

1. **Project Name:** Leave as `meatos` or change if you want
2. **Framework Preset:** Should auto-detect "Next.js" — leave it
3. **Root Directory:** Leave empty
4. Click **"Environment Variables"** to expand it

### Add Environment Variables:

You need to add 4 variables. For each one:
- Type the name in "Name"
- Paste the value in "Value"
- Click "Add"

**Variable 1:**
- Name: `NEXT_PUBLIC_SUPABASE_URL`
- Value: (paste your Supabase URL from Step 4)

**Variable 2:**
- Name: `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- Value: (paste your Supabase Anon Key from Step 4)

**Variable 3:**
- Name: `NEXT_PUBLIC_DEMO_MODE`
- Value: `true`

**Variable 4:**
- Name: `CRON_SECRET`
- Value: `my-secret-key-12345` (or any random text you make up)

### Deploy:

1. Click **"Deploy"** (blue button)
2. Wait for deployment (2-4 minutes)
3. You'll see a progress log — wait for "Congratulations!"
4. Click **"Continue to Dashboard"**

### Get Your Website URL:

1. On the project dashboard, look for **"Domains"**
2. You'll see a URL like `meatos-abc123.vercel.app`
3. Click it — your app should open!

### How to verify it worked:
- Your app loads without errors
- You see "Today's Market" dashboard
- You see price numbers and charts (demo data)

---

## Step 8: Verify Everything Works

Go through this checklist:

### Dashboard Check:
- [ ] Page loads without errors
- [ ] "Today's Market" heading appears
- [ ] Market Regime banner shows (colored bar at top)
- [ ] 5 bullet points appear in "Today's Brief"
- [ ] Price charts show data

### Scanner Check:
- [ ] Click "Scanner" in the menu
- [ ] Table shows all 6 regions (NSW, VIC, QLD, SA, WA, NT)
- [ ] Prices appear in c/kg
- [ ] WA and NT show "Signal Only" badges

### Alerts Check:
- [ ] Click "Alerts" in the menu
- [ ] Either "All Clear" shows, or alerts appear
- [ ] Alerts have severity badges (Critical/Warning/Info)

### Status Check:
- [ ] Click "Status" in the menu
- [ ] System status shows "Healthy"
- [ ] MockAdapter shows as "Healthy"

---

## Step 9: Test CSV Uploads

This verifies your data upload system works.

### Test Grid Upload:

1. Download the template from: `/templates/grid_template.csv` in your app
   (Or use the file from your downloaded ZIP: `public/templates/grid_template.csv`)
2. Open it in Excel or Google Sheets
3. Modify some prices (change numbers in the "price" column)
4. Save as CSV
5. Go to **Grids** page in your app
6. Drag and drop your CSV onto the upload area
7. Wait for "Success" message
8. Check that your file appears in "Uploaded Grids" table

### Test Saleyard Upload:

1. Use the template: `public/templates/saleyard_template.csv`
2. Modify some values
3. Save as CSV
4. Upload via the Grids page (select "Saleyard" type if prompted)
5. Verify success

### How to verify:
- Files appear in the uploaded list
- No error messages
- Status shows "Active"

---

## Step 10: Verify Cron Jobs

Cron jobs automatically refresh data every 4 hours.

### Check Cron Configuration:

1. Go to your Vercel dashboard
2. Click on your `meatos` project
3. Click **"Settings"** tab
4. Click **"Cron Jobs"** in the sidebar
5. You should see: `/api/ingest` running every 4 hours

### Test the Cron Endpoint:

1. Open a new browser tab
2. Go to: `https://your-app-url.vercel.app/api/ingest`
3. You should see a JSON response like:
   ```json
   {
     "success": true,
     "message": "Ingested 36 records...",
     ...
   }
   ```

### How to verify:
- Cron job appears in Vercel settings
- Manual test of `/api/ingest` returns success

---

## Final Checklist

Before you consider deployment complete:

### Required:
- [ ] App loads at your Vercel URL
- [ ] Dashboard shows data
- [ ] All 4 environment variables are set
- [ ] Database tables exist in Supabase
- [ ] CSV upload works

### Recommended:
- [ ] Bookmarked your app URL
- [ ] Saved your Supabase credentials somewhere safe
- [ ] Tested on mobile device
- [ ] Shared URL with a colleague to verify it works for them

### Optional:
- [ ] Set up a custom domain (Vercel Settings → Domains)
- [ ] Enable Supabase email auth (for login)

---

## Troubleshooting

### Problem: "Page shows blank or white screen"

**Cause:** Missing environment variables

**Fix:**
1. Go to Vercel → Your Project → Settings → Environment Variables
2. Check that ALL 4 variables exist and have values
3. If any are missing, add them
4. Click "Deployments" → click the three dots on the latest deployment → "Redeploy"
5. Wait for deployment to complete, then refresh your app

---

### Problem: "Error: Invalid API key" or "JWT" errors

**Cause:** Wrong Supabase key

**Fix:**
1. Go to Supabase → Settings → API
2. Copy the **anon public** key (NOT the service_role key)
3. Go to Vercel → Settings → Environment Variables
4. Delete the old `NEXT_PUBLIC_SUPABASE_ANON_KEY`
5. Add it again with the correct value
6. Redeploy

---

### Problem: "Database error" or "relation does not exist"

**Cause:** Database schema wasn't set up

**Fix:**
1. Go to Supabase → SQL Editor
2. Click "New Query"
3. Paste the ENTIRE contents of `supabase/migrations/001_initial_schema.sql`
4. Click "Run"
5. Refresh your app

---

### Problem: "CSV upload fails" or "Invalid format"

**Cause:** Wrong file format

**Fix:**
1. Make sure you're uploading a `.csv` file (not `.xlsx`)
2. Open in Excel, then "Save As" → "CSV (Comma delimited)"
3. Check that the first row has headers: `grade,price,weight_min,weight_max,conditions`
4. Make sure price column contains only numbers (no $ or c symbols)
5. Try uploading again

---

### Problem: "Data looks wrong / prices are weird"

**Cause:** This is demo mode with simulated data

**This is expected!** Demo mode generates random but realistic prices.

**To use real data:**
1. Upload your actual processor grids
2. Upload saleyard data from your records
3. The demo data will be supplemented by your real data

---

### Problem: "App is slow" or "Loading takes forever"

**Cause:** First load generates fresh data

**Fix:**
- First load is always slower (2-5 seconds)
- Subsequent loads are faster (cached)
- Data auto-refreshes every 60 seconds
- If still slow, try clearing browser cache (Ctrl+Shift+R)

---

### Problem: "Can't find my Vercel URL"

**Fix:**
1. Go to https://vercel.com
2. Click your project name
3. Look for "Domains" section on the dashboard
4. Your URL is listed there (e.g., `meatos-abc123.vercel.app`)

---

### Problem: "Deployment failed"

**Cause:** Usually a file issue

**Fix:**
1. Go to Vercel → Deployments
2. Click the failed deployment
3. Look at the red error text in the build log
4. Common causes:
   - Missing files: Make sure all files from the ZIP were uploaded to GitHub
   - Typo in file name: File names are case-sensitive
5. If you can't figure it out, try re-uploading all files to GitHub

---

### Problem: "Cron job not running"

**Cause:** Vercel needs Pro plan for cron in some cases

**Check:**
1. Vercel → Project → Settings → Cron Jobs
2. If no crons listed, your `vercel.json` might not have uploaded correctly

**Fix:**
1. Check that `vercel.json` exists in your GitHub repo
2. It should contain:
   ```json
   {
     "crons": [
       {
         "path": "/api/ingest",
         "schedule": "0 */4 * * *"
       }
     ]
   }
   ```
3. If missing, create this file and push to GitHub
4. Redeploy

---

### Still Stuck?

1. Take a screenshot of the error
2. Note which step you're on
3. Check if the error message matches anything in this troubleshooting section
4. Try the fix, then try again from the beginning of that step

---

## Glossary (Technical Terms Explained)

| Term | What It Means |
|------|---------------|
| **GitHub** | A website that stores code. Like Google Drive for programmers. |
| **Supabase** | A database service. Stores your price data, grids, alerts. |
| **Vercel** | A website hosting service. Makes your app accessible on the internet. |
| **Environment Variable** | A secret setting that your app needs to work. Like a password. |
| **Deploy** | The process of making your app live on the internet. |
| **Cron Job** | An automatic task that runs on a schedule (like refreshing data). |
| **API Key** | A password that lets your app talk to other services (like Supabase). |
| **CSV** | A file format for spreadsheets. Used to upload data. |
| **Repository** | A folder containing code, stored on GitHub. |

---

**Congratulations!** If you've made it through all the steps, your MeatOS instance should be live and working. 🎉
