# 🔧 Database Setup Troubleshooting

## Common Issues and Solutions

---

## ❌ Error: "must be owner of relation users"

### **Problem:**
```
ERROR: 42501: must be owner of relation users
```

### **Cause:**
The `users` table already exists and was created by a different role/user, so you don't have permission to modify it.

### **Solution:**
Use the **SAFE** version of the setup script:

**File:** `setup-user-profiles-trigger-safe.sql`

This version:
- ✅ Doesn't recreate existing tables
- ✅ Only creates the trigger function and trigger
- ✅ Works without table ownership
- ✅ Safe to run multiple times

---

## ❌ Error: "relation 'users' does not exist"

### **Problem:**
```
ERROR: relation "users" does not exist
```

### **Cause:**
The `users` table hasn't been created yet.

### **Solution:**

**Option 1: Create the table manually**
```sql
CREATE TABLE public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  first_name TEXT,
  last_name TEXT,
  subscription_status TEXT DEFAULT 'individual' NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Enable RLS
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Add basic policy
CREATE POLICY "Users can view own profile"
  ON public.users FOR SELECT
  USING (auth.uid() = id);
```

**Option 2: Use the full setup script**
Run `setup-user-profiles-trigger.sql` which creates all tables.

---

## ❌ Error: "permission denied for schema public"

### **Problem:**
```
ERROR: permission denied for schema public
```

### **Cause:**
Your database user doesn't have permission to create functions in the `public` schema.

### **Solution:**

**As a Superuser (in Supabase SQL Editor):**
```sql
-- Grant permissions
GRANT USAGE ON SCHEMA public TO postgres;
GRANT CREATE ON SCHEMA public TO postgres;
```

**Or ask your database admin to run the script for you.**

---

## ❌ Trigger not firing (profiles not created automatically)

### **Symptoms:**
- New users sign up successfully
- But no profile is created in `public.users`

### **Diagnosis:**
```sql
-- Check if trigger exists
SELECT * FROM information_schema.triggers 
WHERE trigger_name = 'on_auth_user_created';

-- Check if function exists
SELECT proname FROM pg_proc 
WHERE proname = 'handle_new_user';

-- Check for orphaned users
SELECT COUNT(*) 
FROM auth.users au
LEFT JOIN public.users pu ON au.id = pu.id
WHERE pu.id IS NULL;
```

### **Solutions:**

**1. Trigger doesn't exist** → Run the setup script again

**2. Function doesn't exist** → Run the setup script again

**3. Trigger exists but not working** → Check function logs:
```sql
-- Enable logging
SET log_min_messages TO WARNING;

-- Try manual trigger
SELECT public.handle_new_user();
```

**4. Manually create missing profiles:**
```sql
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

---

## ❌ Error: "duplicate key value violates unique constraint"

### **Problem:**
```
ERROR: duplicate key value violates unique constraint "users_pkey"
```

### **Cause:**
Trying to create a profile for a user that already has one.

### **Solution:**
This is normal! The trigger uses `ON CONFLICT DO UPDATE` to handle this automatically. The error should not prevent user creation.

**If it's blocking signups**, check the trigger function:
```sql
-- Verify ON CONFLICT clause exists
SELECT prosrc FROM pg_proc WHERE proname = 'handle_new_user';
```

Should contain:
```sql
ON CONFLICT (id) DO UPDATE SET
  email = EXCLUDED.email,
  updated_at = NOW();
```

---

## ❌ RLS Policy blocks access

### **Symptoms:**
- Profiles are created
- But users can't read them (`SELECT` returns empty)

### **Diagnosis:**
```sql
-- Check RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'users';

-- Check policies
SELECT policyname, cmd, qual 
FROM pg_policies 
WHERE tablename = 'users';

-- Test as user
SET ROLE authenticated;
SELECT * FROM public.users WHERE id = auth.uid();
RESET ROLE;
```

### **Solution:**

**Create missing policy:**
```sql
-- Enable RLS
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Add policy
CREATE POLICY "Users can view own profile"
  ON public.users FOR SELECT
  USING (auth.uid() = id);
```

---

## ❌ Family tables not created

### **Symptoms:**
- User profiles work fine
- Family Plan features don't work

### **Solution:**
Run the Family Plan migration:
```bash
File: create-family-plan-tables.sql
```

**Verify:**
```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_name IN ('families', 'family_members', 'family_invitations');
```

---

## 🔍 Diagnostic Commands

### **Check Database Setup**
```sql
-- 1. Check tables exist
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN ('users', 'user_settings', 'families', 'family_members', 'family_invitations');

-- 2. Check triggers
SELECT trigger_name, event_object_table, action_statement
FROM information_schema.triggers
WHERE trigger_name LIKE '%user%';

-- 3. Check RLS policies
SELECT schemaname, tablename, policyname, permissive, roles, cmd
FROM pg_policies
WHERE tablename IN ('users', 'families', 'family_members');

-- 4. Check indexes
SELECT tablename, indexname, indexdef
FROM pg_indexes
WHERE tablename = 'users';

-- 5. Count users
SELECT 
  (SELECT COUNT(*) FROM auth.users) as auth_users,
  (SELECT COUNT(*) FROM public.users) as profile_users,
  (SELECT COUNT(*) FROM auth.users au LEFT JOIN public.users pu ON au.id = pu.id WHERE pu.id IS NULL) as orphaned_users;
```

---

## 🚨 Emergency: Reset Everything

**⚠️ WARNING: This deletes ALL user data!**

```sql
-- 1. Drop trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- 2. Drop function
DROP FUNCTION IF EXISTS public.handle_new_user();

-- 3. Clear tables (OPTIONAL - keeps structure)
TRUNCATE public.users CASCADE;

-- 4. Drop tables (OPTIONAL - removes everything)
DROP TABLE IF EXISTS public.user_settings CASCADE;
DROP TABLE IF EXISTS public.users CASCADE;

-- 5. Start fresh
-- Run setup-user-profiles-trigger-safe.sql
```

---

## 📞 Getting Help

If you're still stuck:

1. **Check Supabase Logs:**
   - Dashboard → Logs → Postgres Logs
   - Look for errors around signup time

2. **Check Function Logs:**
   ```sql
   -- View recent warnings
   SHOW log_min_messages;
   ```

3. **Test Signup Manually:**
   ```sql
   -- Create test auth user
   INSERT INTO auth.users (id, email)
   VALUES (gen_random_uuid(), 'test@example.com');
   
   -- Check if profile was created
   SELECT * FROM public.users WHERE email = 'test@example.com';
   ```

4. **Share Error Details:**
   - Full error message
   - Database version
   - Which script you ran
   - Output of diagnostic commands

---

## ✅ Success Checklist

After running the setup, verify:

- [ ] Trigger exists: `SELECT * FROM information_schema.triggers WHERE trigger_name = 'on_auth_user_created';`
- [ ] Function exists: `SELECT proname FROM pg_proc WHERE proname = 'handle_new_user';`
- [ ] No orphaned users: `SELECT COUNT(*) FROM auth.users au LEFT JOIN public.users pu ON au.id = pu.id WHERE pu.id IS NULL;` → Should be 0
- [ ] RLS enabled: `SELECT tablename, rowsecurity FROM pg_tables WHERE tablename = 'users';` → rowsecurity should be TRUE
- [ ] Test signup works: Create new account and check profile is created

---

**Last Updated:** January 2025



