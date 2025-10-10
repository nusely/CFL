# 🚀 Deployment Checklist

## Before You Commit

- [ ] **Test the app** - Sign up new users, test family features
- [ ] **Review all changes** - Check git diff
- [ ] **Update version number** (optional)

---

## Database Setup (Supabase)

### **Step 1: User Profiles Trigger** ✅ **REQUIRED**
```bash
📁 File: admin-panel/database/setup-user-profiles-trigger-safe.sql
```
**Purpose:** Auto-creates user profiles and settings during signup

**How to Run:**
1. Open Supabase Dashboard → SQL Editor
2. Copy contents of `setup-user-profiles-trigger-safe.sql`
3. Paste and click "Run"
4. Verify: `SELECT * FROM information_schema.triggers WHERE trigger_name = 'on_auth_user_created';`

**⚠️ If you get errors:** See `admin-panel/database/TROUBLESHOOTING.md`

---

### **Step 2: Family Plan Tables** ⚠️ **REQUIRED** (if using Family Plan)
```bash
📁 File: admin-panel/database/create-family-plan-tables.sql
```
**Purpose:** Creates tables for family subscriptions, invitations, etc.

**How to Run:**
1. Open Supabase Dashboard → SQL Editor
2. Copy contents of `create-family-plan-tables.sql`
3. Paste and click "Run"
4. Verify: `SELECT * FROM information_schema.tables WHERE table_name IN ('families', 'family_members', 'family_invitations');`

---

### **Step 3: Notification Tracking** ℹ️ **OPTIONAL** (if using Push Notifications)
```bash
📁 File: admin-panel/database/add-notification-tracking-columns.sql
```
**Purpose:** Adds tracking columns for push notification campaigns

**How to Run:**
1. Open Supabase Dashboard → SQL Editor
2. Copy contents of `add-notification-tracking-columns.sql`
3. Paste and click "Run"

---

## Environment Variables

### **Mobile App** (`hymn-app/.env`)
```bash
EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### **Admin Panel** (`hymn-app/admin-panel/.env.local`)
```bash
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
CLOUDFLARE_ACCOUNT_ID=your_cloudflare_account_id
CLOUDFLARE_BUCKET_NAME=your_bucket_name
CLOUDFLARE_R2_ACCESS_KEY_ID=your_r2_access_key
CLOUDFLARE_R2_SECRET_ACCESS_KEY=your_r2_secret_key
```

### **Vercel (Admin Panel Deployment)**
Set these in Vercel Dashboard → Project → Settings → Environment Variables:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `CLOUDFLARE_*` variables (if using R2)

---

## Testing Before Deployment

### **Mobile App**
- [ ] Sign up new user (individual plan)
- [ ] Sign up new user (family plan)
- [ ] Check if profile is created automatically (no database error)
- [ ] Navigate to Settings → Family Plan
- [ ] Test family invitation flow (if possible)
- [ ] Test deep linking (if possible): `adb shell am start -a android.intent.action.VIEW -d "cflhymnal://invite/CFL-ABC123"`

### **Admin Panel**
- [ ] Log in to admin panel
- [ ] Check user list (verify new users appear)
- [ ] Check analytics
- [ ] Test push notification sending (if configured)

---

## Deployment Steps

### **1. Mobile App (Expo)**

#### **Development Build**
```bash
cd hymn-app
npm start
# Press 'a' for Android or 'i' for iOS
```

#### **Production Build (Android)**
```bash
cd hymn-app
eas build --platform android --profile production
```

#### **Production Build (iOS)**
```bash
cd hymn-app
eas build --platform ios --profile production
```

---

### **2. Admin Panel (Vercel)**

#### **Manual Deployment**
```bash
cd hymn-app/admin-panel
vercel --prod
```

#### **Auto Deployment (Git)**
- Push to `main` branch
- Vercel automatically deploys

---

## Post-Deployment Verification

### **Mobile App**
- [ ] Download from Play Store / App Store
- [ ] Test signup flow
- [ ] Test login flow
- [ ] Test family plan features
- [ ] Check for crashes in console

### **Admin Panel**
- [ ] Visit https://your-domain.com
- [ ] Log in
- [ ] Check all pages load
- [ ] Test sending notifications
- [ ] Check audio uploads

### **Database**
```sql
-- Check recent signups
SELECT * FROM public.users 
ORDER BY created_at DESC 
LIMIT 10;

-- Check if all users have settings
SELECT 
  COUNT(CASE WHEN us.id IS NULL THEN 1 END) as users_without_settings,
  COUNT(*) as total_users
FROM public.users u
LEFT JOIN public.user_settings us ON u.id = us.user_id;

-- Check families
SELECT * FROM public.families;
```

---

## Rollback Plan

### **If Database Changes Fail:**
```sql
-- Rollback trigger (see DATABASE_SETUP_GUIDE.md)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();
```

### **If App Has Critical Bug:**
```bash
# Revert to previous commit
git revert HEAD
git push origin main

# Or rollback Vercel deployment
vercel rollback
```

---

## Support & Monitoring

### **Monitor These:**
1. **Supabase Dashboard** → Auth → Users (check signup success rate)
2. **Supabase Dashboard** → Database → Logs (check for errors)
3. **Vercel Dashboard** → Deployments → Logs (check API errors)
4. **Play Store Console** → Crashes & ANRs (Android)
5. **App Store Connect** → Crashes (iOS)

### **Common Issues:**
1. **"Database error saving new user"** → Run `setup-user-profiles-trigger.sql`
2. **"Family plan not working"** → Run `create-family-plan-tables.sql`
3. **"Push notifications not sending"** → Check `SUPABASE_SERVICE_ROLE_KEY` in Vercel

---

## Success Criteria

✅ **All Good if:**
- [ ] New users can sign up without errors
- [ ] Profiles are created automatically
- [ ] Family plan features work
- [ ] Admin panel is accessible
- [ ] No crashes reported
- [ ] Database queries are fast (<100ms)

---

**Last Updated:** January 2025

