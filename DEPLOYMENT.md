# FileShare Deployment Guide

## Deploy to Render

This guide explains how to deploy FileShare to Render with combined backend + frontend hosting.

### Prerequisites

1. **Render Account**: Sign up at [render.com](https://render.com)
2. **GitHub Repo**: Your code must be pushed to GitHub (already done!)
3. **MongoDB**: Use MongoDB Atlas (free tier available at [mongodb.com](https://www.mongodb.com/cloud/atlas))

### Step 1: Set Up MongoDB Atlas

1. Create a free MongoDB Atlas account
2. Create a new project and cluster (free tier)
3. Create a database user with username and strong password
4. Get the connection string:
   - Click "Connect" on your cluster
   - Select "Drivers" → "Node.js"
   - Copy the connection string
   - Replace `<username>` and `<password>` with your credentials

Example: `mongodb+srv://username:password@cluster.mongodb.net/fileshare`

### Step 2: Deploy to Render

1. **Connect GitHub Repo**:
   - Go to [render.com/dashboard](https://render.com/dashboard)
   - Click "New +" → "Web Service"
   - Connect your GitHub account and select `FileSharewithnew` repo

2. **Configure Deployment**:
   - **Name**: `fileshare-app`
   - **Runtime**: `Node`
   - **Build Command**: 
     ```
     npm install --prefix backend && npm install --prefix frontend && npm run build --prefix frontend
     ```
   - **Start Command**: 
     ```
     npm run start --prefix backend
     ```
   - **Root Directory**: `backend`

3. **Set Environment Variables**:
   - Click "Advanced" → "Add Environment Variable"
   - Add the following:
     ```
     NODE_ENV=production
     MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/fileshare
     JWT_SECRET=<generate_a_strong_random_key>
     PORT=10000
     MAX_FILE_SIZE_MB=10
     ALLOWED_TYPES=image/jpeg,image/png,image/gif,image/webp,application/pdf,text/plain,video/mp4,application/zip,application/x-zip-compressed,application/x-tar,application/gzip,application/x-gzip,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document
     ```

4. **Generate JWT Secret**:
   - Run in terminal: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
   - Use the output for `JWT_SECRET`

5. **Click "Deploy"**:
   - Render will start building and deploying
   - Wait for build to complete (5-10 minutes)

### Step 3: Update Frontend API URL

The frontend now automatically uses the correct API URL:
- **In Production**: Uses `window.location.origin/api`
- **In Development**: Uses `/api` (via proxy in package.json)

### Step 4: Access Your App

Once deployed, your app will be available at:
```
https://fileshare-app.onrender.com
```

### Step 5: File Upload Storage

By default, files are stored in the app's `/uploads` directory. Since Render's file system is ephemeral, consider:

- **Short-term**: Files persist until app restarts (acceptable for demo)
- **Long-term**: Integrate AWS S3 or another cloud storage service

### Troubleshooting

- **Build fails**: Check build logs in Render dashboard
- **"Cannot find module"**: Ensure all dependencies are in `package.json`
- **Uploads not working**: Check file size limits and permissions
- **404 on API routes**: Verify API routes are accessible at `/api/*`

### Update and Redeploy

To push updates:

```bash
git add -A
git commit -m "Your commit message"
git push origin main
```

Render will automatically detect changes and redeploy.

---

**Need help?** Check Render's [documentation](https://render.com/docs) or GitHub issues.
