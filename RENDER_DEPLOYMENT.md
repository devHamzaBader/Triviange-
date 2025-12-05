# Deploying Buzz-In Trivia to Render

This guide walks you through deploying the Buzz-In Trivia app to Render, which offers a free tier perfect for full-stack applications.

## Prerequisites

1. **GitHub Account** - Push your code to GitHub (Render deploys from Git)
2. **Render Account** - Sign up at [render.com](https://render.com) (free)
3. **Environment Variables** - You'll need OAuth credentials and database URL

## Step 1: Prepare Your Code for Render

### 1.1 Create a `render.yaml` Configuration File

Create a file named `render.yaml` in your project root:

```yaml
services:
  - type: web
    name: buzz-in-trivia
    env: node
    plan: free
    buildCommand: pnpm install && pnpm build
    startCommand: pnpm start
    envVars:
      - key: NODE_ENV
        value: production
      - key: DATABASE_URL
        fromDatabase:
          name: buzz-in-trivia-db
          property: connectionString
      - key: JWT_SECRET
        sync: false
      - key: VITE_APP_ID
        sync: false
      - key: OAUTH_SERVER_URL
        sync: false
      - key: VITE_OAUTH_PORTAL_URL
        sync: false
      - key: OWNER_OPEN_ID
        sync: false
      - key: OWNER_NAME
        sync: false
      - key: BUILT_IN_FORGE_API_URL
        sync: false
      - key: BUILT_IN_FORGE_API_KEY
        sync: false
      - key: VITE_FRONTEND_FORGE_API_URL
        sync: false
      - key: VITE_FRONTEND_FORGE_API_KEY
        sync: false
      - key: VITE_ANALYTICS_ENDPOINT
        sync: false
      - key: VITE_ANALYTICS_WEBSITE_ID
        sync: false
      - key: VITE_APP_TITLE
        value: Buzz-In Trivia
      - key: VITE_APP_LOGO
        value: /logo.svg

  - type: pserv
    name: buzz-in-trivia-db
    plan: free
    ipAllowList: []
    postgreSQL:
      version: 15
```

### 1.2 Update `package.json` for Production

Ensure your `package.json` has the correct scripts:

```json
{
  "scripts": {
    "dev": "NODE_ENV=development tsx watch server/_core/index.ts",
    "build": "vite build && esbuild server/_core/index.ts --platform=node --packages=external --bundle --format=esm --outdir=dist",
    "start": "NODE_ENV=production node dist/index.js",
    "check": "tsc --noEmit",
    "format": "prettier --write .",
    "test": "vitest run",
    "db:push": "drizzle-kit generate && drizzle-kit migrate"
  }
}
```

### 1.3 Create `.gitignore` (if not exists)

```
node_modules/
dist/
.env
.env.local
.DS_Store
*.log
```

## Step 2: Push Code to GitHub

```bash
# Initialize git if not already done
git init

# Add all files
git add .

# Commit
git commit -m "Initial commit: Buzz-In Trivia ready for deployment"

# Add remote (replace YOUR_USERNAME and YOUR_REPO)
git remote add origin https://github.com/YOUR_USERNAME/buzz-in-trivia.git

# Push to GitHub
git branch -M main
git push -u origin main
```

## Step 3: Create Render Account and Services

### 3.1 Sign Up on Render
1. Go to [render.com](https://render.com)
2. Click "Sign Up" and choose GitHub
3. Authorize Render to access your GitHub account

### 3.2 Create PostgreSQL Database
1. In Render dashboard, click **New +**
2. Select **PostgreSQL**
3. Configure:
   - **Name**: `buzz-in-trivia-db`
   - **Database**: `buzz_in_trivia`
   - **User**: `postgres`
   - **Region**: Choose closest to you
   - **Plan**: Free
4. Click **Create Database**
5. Wait for database to be created (5-10 minutes)
6. Copy the **Internal Database URL** (you'll need this)

### 3.3 Create Web Service
1. Click **New +** → **Web Service**
2. Connect your GitHub repository:
   - Click "Connect account" if needed
   - Select `buzz-in-trivia` repository
   - Click **Connect**
3. Configure the service:
   - **Name**: `buzz-in-trivia`
   - **Environment**: `Node`
   - **Build Command**: `pnpm install && pnpm build`
   - **Start Command**: `pnpm start`
   - **Plan**: Free
4. Click **Advanced** and add environment variables:

## Step 4: Set Environment Variables

In the Web Service configuration, add these environment variables:

| Key | Value | Notes |
|-----|-------|-------|
| `NODE_ENV` | `production` | |
| `DATABASE_URL` | [PostgreSQL Internal URL] | From Step 3.2 |
| `JWT_SECRET` | [Generate random string] | Use `openssl rand -hex 32` |
| `VITE_APP_ID` | [From Manus] | Your OAuth app ID |
| `OAUTH_SERVER_URL` | `https://api.manus.im` | Manus OAuth server |
| `VITE_OAUTH_PORTAL_URL` | `https://portal.manus.im` | Manus OAuth portal |
| `OWNER_OPEN_ID` | [Your Manus ID] | |
| `OWNER_NAME` | [Your name] | |
| `BUILT_IN_FORGE_API_URL` | `https://api.manus.im` | |
| `BUILT_IN_FORGE_API_KEY` | [From Manus] | |
| `VITE_FRONTEND_FORGE_API_URL` | `https://api.manus.im` | |
| `VITE_FRONTEND_FORGE_API_KEY` | [From Manus] | |
| `VITE_ANALYTICS_ENDPOINT` | [Optional] | |
| `VITE_ANALYTICS_WEBSITE_ID` | [Optional] | |
| `VITE_APP_TITLE` | `Buzz-In Trivia` | |
| `VITE_APP_LOGO` | `/logo.svg` | |

## Step 5: Deploy

1. After adding all environment variables, click **Create Web Service**
2. Render will automatically:
   - Clone your repository
   - Install dependencies
   - Build the app
   - Start the server
3. Wait for deployment to complete (5-10 minutes)
4. Once deployed, you'll see a URL like: `https://buzz-in-trivia.onrender.com`

## Step 6: Run Database Migrations

After deployment:

1. Go to your Web Service dashboard
2. Click **Shell** tab
3. Run the migration command:
   ```bash
   pnpm db:push
   ```
4. This will create all necessary database tables

## Step 7: Test Your Deployment

1. Visit your app URL: `https://buzz-in-trivia.onrender.com`
2. Try creating a game
3. Test OAuth login
4. Verify the game works end-to-end

## Troubleshooting

### Build Fails
- Check build logs in Render dashboard
- Ensure all dependencies are in `package.json`
- Verify Node version compatibility

### Database Connection Error
- Verify `DATABASE_URL` is correct
- Check database is running in Render
- Run migrations: `pnpm db:push`

### OAuth Not Working
- Verify all OAuth environment variables are set
- Check callback URL is correct in Manus settings
- Ensure `VITE_APP_ID` matches your Manus app

### App Crashes After Deploy
- Check logs in Render dashboard
- Verify all required environment variables are set
- Ensure database migrations ran successfully

## Keeping Your App Updated

After making changes:

```bash
git add .
git commit -m "Update: [description of changes]"
git push origin main
```

Render will automatically redeploy when you push to GitHub.

## Free Tier Limits

- **Web Service**: 750 hours/month (always on)
- **PostgreSQL**: 90 days inactivity auto-delete
- **Bandwidth**: Unlimited
- **Build time**: Limited

To keep your database, access it at least once every 90 days.

## Next Steps

- Set up a custom domain (optional)
- Configure auto-deploy on GitHub push
- Monitor app performance in Render dashboard
- Scale up to paid plan if needed

---

For more help, visit [Render Documentation](https://render.com/docs)
