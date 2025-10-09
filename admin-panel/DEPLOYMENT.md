# 🚀 Admin Panel Deployment Guide

## Quick Start - Recommended: Vercel

### Prerequisites
- GitHub account
- Supabase project URL and keys
- Admin panel tested locally

---

## Option 1: Deploy to Vercel (Easiest) ⭐

### Step 1: Install Vercel CLI
```bash
npm install -g vercel
```

### Step 2: Login to Vercel
```bash
vercel login
```

### Step 3: Navigate to Admin Panel
```bash
cd hymn-app/admin-panel
```

### Step 4: Deploy
```bash
vercel
```

### Step 5: Set Environment Variables
After first deployment, go to your Vercel dashboard:
1. Go to Project Settings → Environment Variables
2. Add these variables:
   - `NEXT_PUBLIC_SUPABASE_URL` = `your_supabase_url`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = `your_anon_key`

### Step 6: Redeploy
```bash
vercel --prod
```

**Done!** Your admin panel is live at `https://your-project.vercel.app`

---

## Option 2: Deploy to Cloudflare Pages

### Step 1: Push to GitHub
```bash
git add .
git commit -m "Prepare admin panel for deployment"
git push origin main
```

### Step 2: Connect to Cloudflare
1. Go to [Cloudflare Pages](https://dash.cloudflare.com/?to=/:account/pages)
2. Click "Create a project"
3. Connect to GitHub and select your repository

### Step 3: Configure Build Settings
- **Production branch:** `main`
- **Framework preset:** Next.js
- **Build command:** `cd hymn-app/admin-panel && npm install && npm run build`
- **Build output directory:** `hymn-app/admin-panel/.next`
- **Root directory:** `hymn-app/admin-panel`

### Step 4: Set Environment Variables
Add these in Cloudflare Pages settings:
- `NEXT_PUBLIC_SUPABASE_URL` = `your_supabase_url`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` = `your_anon_key`
- `NODE_VERSION` = `18` (or your Node version)

### Step 5: Deploy
Click "Save and Deploy"

**Done!** Your admin panel is live at `https://your-project.pages.dev`

---

## Option 3: Deploy to Netlify

### Step 1: Install Netlify CLI
```bash
npm install -g netlify-cli
```

### Step 2: Login
```bash
netlify login
```

### Step 3: Initialize
```bash
cd hymn-app/admin-panel
netlify init
```

### Step 4: Configure Build
When prompted:
- **Build command:** `npm run build`
- **Publish directory:** `.next`

### Step 5: Set Environment Variables
```bash
netlify env:set NEXT_PUBLIC_SUPABASE_URL "your_supabase_url"
netlify env:set NEXT_PUBLIC_SUPABASE_ANON_KEY "your_anon_key"
```

### Step 6: Deploy
```bash
netlify deploy --prod
```

---

## 🔐 Security Checklist

Before deploying, ensure:

- [ ] `.env.local` is in `.gitignore`
- [ ] No sensitive keys in code
- [ ] Supabase RLS policies are configured
- [ ] Admin users table has proper authentication
- [ ] CORS settings allow your domain in Supabase
- [ ] Rate limiting enabled (if needed)

---

## 🌍 Custom Domain Setup

### Vercel:
1. Go to Project Settings → Domains
2. Add your domain (e.g., `admin.cflhymnal.com`)
3. Update DNS records as instructed

### Cloudflare Pages:
1. Go to Custom Domains
2. Add domain
3. Automatic SSL/TLS

### Netlify:
1. Go to Domain Settings
2. Add custom domain
3. Configure DNS

---

## 📊 Post-Deployment Testing

Test these features:
- [ ] Login/Logout
- [ ] View hymns
- [ ] Edit hymn
- [ ] View users
- [ ] Analytics page
- [ ] Collections/Themes management
- [ ] Hymn scheduler
- [ ] All navigation works

---

## 🐛 Troubleshooting

### Build Fails
```bash
# Clear cache and rebuild
cd hymn-app/admin-panel
rm -rf .next node_modules
npm install
npm run build
```

### Environment Variables Not Working
- Ensure variables start with `NEXT_PUBLIC_` for client-side access
- Redeploy after adding variables
- Check variable names match exactly

### 401 Errors on Supabase
- Check Supabase URL is correct
- Verify anon key is valid
- Check RLS policies allow `anon` role access

### Page Not Found
- Ensure build output directory is `.next`
- Check Next.js version compatibility
- Verify package.json scripts are correct

---

## 💡 Performance Tips

1. **Enable Caching**
   - Vercel automatically caches `.next` builds
   
2. **Image Optimization**
   - Use Next.js Image component
   - Already configured in your setup

3. **Analytics**
   - Enable Vercel Analytics (free)
   - Or use Cloudflare Web Analytics

4. **Monitoring**
   - Set up Sentry for error tracking
   - Enable platform-specific logging

---

## 🔄 Continuous Deployment

Once connected to Git:
1. Push to `main` branch
2. Platform automatically builds and deploys
3. Preview deployments for pull requests (Vercel/Netlify)

---

## 📝 Environment Variables Reference

```bash
# Required
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

# Optional
NODE_ENV=production
NEXT_PUBLIC_APP_NAME=CFL Hymnal Admin
NEXT_PUBLIC_APP_VERSION=1.0.0
```

---

## ✅ Deployment Checklist

- [ ] Code tested locally
- [ ] Environment variables configured
- [ ] .gitignore includes .env.local
- [ ] Build succeeds locally (`npm run build`)
- [ ] Choose deployment platform
- [ ] Deploy to platform
- [ ] Test production URL
- [ ] Set up custom domain (optional)
- [ ] Enable SSL/HTTPS
- [ ] Monitor for errors

---

## 🎉 You're Done!

Your admin panel should now be live and accessible worldwide!

**Recommended Platform:** Vercel (best for Next.js)
**Deployment Time:** ~5 minutes
**Cost:** Free tier available on all platforms


