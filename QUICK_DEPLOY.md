# Quick Deploy to Render - 5 Minutes

## Phase 1: GitHub Setup (2 minutes)

### Step 1: Create GitHub Account (if you don't have one)
- Go to https://github.com
- Click "Sign up"
- Complete registration

### Step 2: Create a New Repository
- Click **+** icon (top right) → **New repository**
- Name: `buzz-in-trivia`
- Description: "Real-time multiplayer trivia game"
- Choose **Public** (free tier requirement)
- Click **Create repository**

### Step 3: Push Your Code to GitHub

Open terminal/command prompt and run:

```bash
# Navigate to your project
cd /path/to/buzz_in_trivia

# Initialize git
git init

# Add all files
git add .

# Commit
git commit -m "Initial commit: Buzz-In Trivia"

# Add remote (replace YOUR_USERNAME)
git remote add origin https://github.com/YOUR_USERNAME/buzz-in-trivia.git

# Push to GitHub
git branch -M main
git push -u origin main
```

**Done!** Your code is now on GitHub.

---

## Phase 2: Render Setup (3 minutes)

### Step 1: Sign Up on Render
1. Go to https://render.com
2. Click **Sign up**
3. Choose **Sign up with GitHub**
4. Authorize Render to access your GitHub

### Step 2: Create PostgreSQL Database
1. In Render dashboard, click **New +** (top right)
2. Select **PostgreSQL**
3. Fill in:
   - **Name**: `buzz-in-trivia-db`
   - **Database**: `buzz_in_trivia`
   - **User**: `postgres`
   - **Region**: Choose closest to you
   - **Plan**: Free
4. Click **Create Database**
5. **Wait 5-10 minutes** for database to be ready
6. Once ready, copy the **Internal Database URL** (looks like: `postgresql://postgres:...`)
7. Save this URL - you'll need it next

### Step 3: Create Web Service
1. Click **New +** → **Web Service**
2. Click **Connect account** to authorize GitHub
3. Find and select `buzz-in-trivia` repository
4. Click **Connect**
5. Configure:
   - **Name**: `buzz-in-trivia`
   - **Environment**: `Node`
   - **Build Command**: `pnpm install && pnpm build`
   - **Start Command**: `pnpm start`
   - **Plan**: Free
6. Click **Advanced**
7. Add these environment variables:

| Key | Value |
|-----|-------|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | [Paste the PostgreSQL URL from Step 2] |
| `JWT_SECRET` | `your-secret-key-here-minimum-32-chars` |
| `VITE_APP_TITLE` | `Buzz-In Trivia` |
| `VITE_APP_LOGO` | `/logo.svg` |

**Note**: For OAuth variables (VITE_APP_ID, OAUTH_SERVER_URL, etc.), you can leave them empty for now or add them if you have them.

8. Click **Create Web Service**
9. **Wait 5-10 minutes** for deployment

### Step 4: Run Database Migrations
1. Once deployment is complete, click the **Shell** tab
2. Run:
   ```bash
   pnpm db:push
   ```
3. Wait for migrations to complete

### Step 5: Access Your App
- Your app URL will be shown at the top: `https://buzz-in-trivia.onrender.com`
- Click it to open your live app!

---

## Troubleshooting

### "Build failed"
- Check build logs in Render dashboard
- Ensure all files were pushed to GitHub
- Try: `git push origin main` again

### "Database connection error"
- Verify DATABASE_URL is correct
- Make sure database is running (check Render dashboard)
- Run migrations again: `pnpm db:push`

### "App crashes"
- Check logs in Render dashboard
- Verify all environment variables are set
- Ensure database migrations completed

### "OAuth not working"
- You need to configure OAuth in Manus first
- Add VITE_APP_ID and other OAuth variables to Render

---

## After Deployment

### Update Your App
Make changes locally, then:
```bash
git add .
git commit -m "Update: description of changes"
git push origin main
```
Render will automatically redeploy!

### Keep Database Active
Access your app at least once every 90 days to keep the free database active.

### Add Custom Domain (Optional)
In Render dashboard → Settings → Custom Domains

---

## Free Tier Limits
- 750 hours/month (always on)
- 90 days inactivity = database deleted
- Unlimited bandwidth
- Shared resources

---

## Need Help?
- Render Docs: https://render.com/docs
- GitHub Help: https://docs.github.com
- Check Render dashboard logs for errors
