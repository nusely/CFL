# 📦 Database Setup Guide

## Overview

This guide explains the optimized database setup for CFL Hymnal's user authentication and profile management system.

---

## 🎯 What This Setup Does

### **Automatic Profile Creation**
- ✅ When a user signs up → Supabase Auth creates the auth user
- ✅ Database trigger **automatically** creates:
  - User profile in `public.users` table
  - Default settings in `public.user_settings` table
- ✅ App doesn't need to manually create profiles
- ✅ No more database errors during signup

### **Benefits**
1. **Reliability** - Profiles are guaranteed to be created
2. **Performance** - Single transaction, no extra API calls
3. **Security** - Trigger runs with elevated privileges (bypasses RLS)
4. **Simplicity** - App code is cleaner and simpler
5. **Consistency** - All users get profiles, no exceptions

---

## 🚀 Installation Steps

### **Step 1: Run the SQL Migration**

1. Open your **Supabase Dashboard**
2. Go to **SQL Editor**
3. Create a new query
4. Copy the contents of `admin-panel/database/setup-user-profiles-trigger.sql`
5. Paste and click **"Run"**

**Expected Output:**
```
✅ User profiles trigger setup completed successfully!
ℹ️  New users will automatically get profiles and settings
ℹ️  Existing auth users have been backfilled
```

### **Step 2: Verify the Setup**

Run these queries in the SQL Editor to verify:

```sql
-- Check if trigger exists
SELECT * FROM information_schema.triggers 
WHERE trigger_name = 'on_auth_user_created';

-- Check if function exists
SELECT proname, prosrc 
FROM pg_proc 
WHERE proname = 'handle_new_user';

-- Check users table structure
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'users' AND table_schema = 'public';

-- Check RLS policies
SELECT policyname, cmd, qual
FROM pg_policies
WHERE tablename = 'users';
```

### **Step 3: Test User Signup**

1. Sign up a new user in the app
2. Check if profile was created:

```sql
-- In Supabase SQL Editor
SELECT 
  au.email,
  au.created_at as auth_created,
  u.first_name,
  u.last_name,
  u.subscription_status,
  us.id IS NOT NULL as has_settings
FROM auth.users au
LEFT JOIN public.users u ON au.id = u.id
LEFT JOIN public.user_settings us ON u.id = us.user_id
WHERE au.email = 'test@example.com';
```

---

## 📁 Database Schema

### **public.users**
```sql
- id (UUID, PK, FK to auth.users)
- email (TEXT, UNIQUE, NOT NULL)
- first_name (TEXT)
- last_name (TEXT)
- subscription_status (TEXT) ['individual', 'premium', 'family', 'free']
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)
```

### **public.user_settings**
```sql
- id (UUID, PK)
- user_id (UUID, FK to public.users)
- font_size (TEXT) ['small', 'medium', 'large', 'extra-large']
- theme (TEXT) ['light', 'dark', 'auto']
- auto_scroll (BOOLEAN)
- notifications_enabled (BOOLEAN)
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)
```

---

## 🔐 Security (RLS Policies)

### **public.users**
1. ✅ Users can **view** their own profile
2. ✅ Users can **update** their own profile
3. ✅ Users can **view** family members' profiles
4. ✅ Service role can **insert** (for trigger)

### **public.user_settings**
1. ✅ Users can **view** their own settings
2. ✅ Users can **update** their own settings
3. ✅ Users can **insert** their own settings

---

## 🔧 How It Works

### **User Signup Flow**

```
1. User fills signup form → App calls supabase.auth.signUp()
                            ↓
2. Supabase Auth creates user in auth.users
                            ↓
3. Database trigger fires automatically
                            ↓
4. Trigger function extracts metadata (first_name, last_name, etc.)
                            ↓
5. Trigger creates profile in public.users
                            ↓
6. Trigger creates default settings in public.user_settings
                            ↓
7. User is fully set up ✅
```

### **Metadata Extraction**

The trigger reads from `auth.users.raw_user_meta_data`:
```javascript
// App sends this during signup
options: {
  data: {
    first_name: 'John',
    last_name: 'Doe',
    subscription_status: 'individual',
    plan_type: 'individual',
    family_name: ''
  }
}
```

```sql
-- Trigger extracts it like this
v_first_name := NEW.raw_user_meta_data->>'first_name';
v_last_name := NEW.raw_user_meta_data->>'last_name';
v_subscription_status := NEW.raw_user_meta_data->>'subscription_status';
```

---

## 🐛 Troubleshooting

### **Problem: Users don't get profiles after signup**

**Solution 1:** Check if trigger exists
```sql
SELECT * FROM information_schema.triggers 
WHERE trigger_name = 'on_auth_user_created';
```

**Solution 2:** Check trigger function logs
```sql
-- Enable logging
SET log_min_messages TO WARNING;

-- Try creating a test user and check logs
```

**Solution 3:** Manually create missing profiles
```sql
-- Backfill missing profiles
INSERT INTO public.users (id, email, first_name, last_name, subscription_status)
SELECT 
  au.id, 
  au.email,
  au.raw_user_meta_data->>'first_name',
  au.raw_user_meta_data->>'last_name',
  COALESCE(au.raw_user_meta_data->>'subscription_status', 'individual')
FROM auth.users au
LEFT JOIN public.users pu ON au.id = pu.id
WHERE pu.id IS NULL;
```

### **Problem: RLS policy blocks access**

**Solution:** Check if user is authenticated
```sql
-- Run as authenticated user
SELECT auth.uid(); -- Should return user ID, not NULL

-- Check if profile exists
SELECT * FROM public.users WHERE id = auth.uid();
```

### **Problem: Trigger function error**

**Check function logs:**
```sql
-- View recent warnings/errors
SELECT * FROM pg_stat_statements 
WHERE query LIKE '%handle_new_user%'
ORDER BY queryid DESC LIMIT 10;
```

---

## 📊 Performance Optimization

### **Indexes Created**
```sql
- idx_users_email (on email)
- idx_users_subscription_status (on subscription_status)
- idx_users_created_at (on created_at)
- idx_user_settings_user_id (on user_id)
```

### **Why These Indexes?**
- **email** - Fast user lookups by email
- **subscription_status** - Filter users by subscription type
- **created_at** - Sort users by join date
- **user_id** - Fast joins between users and settings

### **Trigger Performance**
- Uses `ON CONFLICT DO UPDATE` to prevent duplicates
- Runs in a single transaction (atomic)
- Uses `SECURITY DEFINER` to bypass RLS (faster)
- Includes error handling to prevent auth failures

---

## 🔄 Rollback Plan

If you need to rollback this setup:

```sql
-- Step 1: Drop trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Step 2: Drop functions
DROP FUNCTION IF EXISTS public.handle_new_user();
DROP FUNCTION IF EXISTS public.create_default_user_settings(UUID);

-- Step 3: Keep tables and data (don't drop, users still need profiles!)

-- Step 4: Re-enable manual profile creation in app code
-- (Revert the SupabaseService.js changes)
```

---

## 📝 Maintenance

### **Regular Checks (Monthly)**

1. **Check for orphaned auth users (no profile):**
```sql
SELECT au.id, au.email, au.created_at
FROM auth.users au
LEFT JOIN public.users pu ON au.id = pu.id
WHERE pu.id IS NULL;
```

2. **Check for users without settings:**
```sql
SELECT u.id, u.email
FROM public.users u
LEFT JOIN public.user_settings us ON u.id = us.user_id
WHERE us.id IS NULL;
```

3. **Fix any issues:**
```sql
-- Backfill missing profiles (see Troubleshooting section above)
```

---

## 🎓 Best Practices

1. ✅ **Always use triggers** for automatic data creation
2. ✅ **Use SECURITY DEFINER** carefully (only in trusted functions)
3. ✅ **Include error handling** in trigger functions
4. ✅ **Add indexes** for frequently queried columns
5. ✅ **Use ON CONFLICT** to prevent duplicate errors
6. ✅ **Test with real signups** after deployment
7. ✅ **Monitor logs** for trigger errors
8. ✅ **Backfill existing users** when deploying

---

## 📚 Additional Resources

- [Supabase Triggers Documentation](https://supabase.com/docs/guides/database/postgres/triggers)
- [Supabase RLS Policies](https://supabase.com/docs/guides/auth/row-level-security)
- [PostgreSQL Trigger Functions](https://www.postgresql.org/docs/current/plpgsql-trigger.html)

---

## ✅ Checklist

Before deploying to production:

- [ ] Run `setup-user-profiles-trigger.sql` in Supabase
- [ ] Verify trigger exists (`SELECT * FROM information_schema.triggers`)
- [ ] Test signup with new user
- [ ] Check if profile was created automatically
- [ ] Check if settings were created automatically
- [ ] Verify RLS policies work correctly
- [ ] Deploy updated app code (SupabaseService.js)
- [ ] Monitor signup errors for 24 hours
- [ ] Backfill existing users if needed

---

**Last Updated:** January 2025  
**Maintained By:** CFL Hymnal Development Team



