# 🚨 Family Signup Database Error - Fix Guide

## Problem Summary

When creating a family account during signup, you're getting a **database error**. This is caused by:

1. **❌ Wrong Foreign Key References**: The `families` and `family_members` tables are referencing `auth.users(id)` instead of `public.users(id)`
2. **❌ Wrong Default Value**: The `families.subscription_status` column defaults to `'free'`, which no longer exists in our subscription model
3. **⏱️ Timing Issue**: The family is being created before the user profile exists in `public.users`

---

## 🔍 Root Cause

### **Issue 1: Foreign Key References**

**File:** `admin-panel/database/create-family-plan-tables.sql`

```sql
-- Line 13: WRONG - references auth.users
admin_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE

-- Line 30: WRONG - references auth.users  
user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE
```

**Why This Fails:**
- User profiles are stored in `public.users` table
- `auth.users` is Supabase's internal authentication table
- When creating a family, it tries to reference a user that doesn't exist in the expected table

---

### **Issue 2: Subscription Status Default**

**File:** `admin-panel/database/create-family-plan-tables.sql`

```sql
-- Line 16: WRONG - 'free' is not a valid status anymore
subscription_status VARCHAR(50) NOT NULL DEFAULT 'free'
```

**Valid Values:** `'individual'`, `'premium'`, `'family'`, `'active'`, `'cancelled'`, `'expired'`

---

### **Issue 3: Profile Creation Timing**

**File:** `src/context/AuthContext.js`

When user signs up with family plan:
1. ✅ `auth.users` entry created (Supabase auth)
2. ⏳ `public.users` profile **might** be created (database trigger or manual)
3. ❌ `families` table insert fails if profile doesn't exist yet

---

## ✅ Solution

### **Step 1: Fix Database Foreign Keys** ⭐ **CRITICAL - DO THIS FIRST**

Run this SQL script in **Supabase SQL Editor**:

**File:** `admin-panel/database/fix-family-tables-foreign-keys.sql`

```bash
# Open Supabase Dashboard → SQL Editor
# Copy/paste the entire file
# Execute
```

**What it does:**
1. ✅ Drops old foreign key constraints referencing `auth.users`
2. ✅ Creates new foreign key constraints referencing `public.users`
3. ✅ Changes `subscription_status` default from `'free'` to `'family'`
4. ✅ Updates existing records
5. ✅ Checks for orphaned records

---

### **Step 2: Add Subscription Tracking Columns**

Run this SQL script in **Supabase SQL Editor**:

**File:** `admin-panel/database/add-subscription-tracking.sql`

```bash
# Open Supabase Dashboard → SQL Editor
# Copy/paste the entire file
# Execute
```

**What it adds:**
- `previous_subscription_status` - Track subscription changes
- `subscription_migrated_at` - When user migrated plans
- `subscription_paused_reason` - Why subscription was paused
- `subscription_end_date` - When subscription expires

---

### **Step 3: Code Changes** (Already Done ✅)

**File:** `src/context/AuthContext.js`
- Added 1.5-second delay before creating family
- Better error messages
- Throws error if family creation fails

---

## 🧪 Testing Instructions

### **After Running Database Fixes:**

1. **Test Family Signup**:
   ```bash
   # In Expo app:
   # 1. Sign up with email
   # 2. Select "Family" plan
   # 3. Enter family name
   # 4. Click "Sign Up"
   
   # Expected: ✅ Success! Family created
   ```

2. **Verify in Supabase**:
   ```sql
   -- Check user was created
   SELECT id, email, subscription_status 
   FROM public.users 
   WHERE email = 'your-test-email@gmail.com';
   
   -- Check family was created
   SELECT * 
   FROM public.families 
   WHERE admin_user_id = (
     SELECT id FROM public.users 
     WHERE email = 'your-test-email@gmail.com'
   );
   
   -- Check family membership
   SELECT * 
   FROM public.family_members 
   WHERE user_id = (
     SELECT id FROM public.users 
     WHERE email = 'your-test-email@gmail.com'
   );
   ```

3. **Expected Results**:
   - ✅ User exists in `public.users` with `subscription_status = 'individual'` or `'family'`
   - ✅ Family exists in `families` with `subscription_status = 'family'`
   - ✅ Family membership exists in `family_members` with `role = 'admin'`

---

## 🚨 Common Errors & Solutions

### **Error: "Foreign key violation"**
```
insert or update on table "families" violates foreign key constraint "families_admin_user_id_fkey"
```

**Solution:**
- ❌ You haven't run the database fix yet
- ✅ Run `fix-family-tables-foreign-keys.sql`

---

### **Error: "invalid input value for enum subscription_status: 'free'"**
```
value "free" is not a valid subscription_status
```

**Solution:**
- ❌ You haven't updated the default value
- ✅ Run `fix-family-tables-foreign-keys.sql`

---

### **Error: "User profile not found"**
```
insert or update on table "families" violates foreign key constraint
Key (admin_user_id)=(xxx) is not present in table "users"
```

**Solution:**
- ❌ User profile wasn't created in time
- ✅ The 1.5-second delay should fix this
- ✅ If still failing, check database trigger is working

---

## 📋 Database Trigger Verification

Check if the auto-profile-creation trigger exists:

```sql
-- Check for trigger
SELECT 
  trigger_name,
  event_manipulation,
  event_object_table,
  action_statement
FROM information_schema.triggers
WHERE event_object_schema = 'auth'
  AND event_object_table = 'users'
  AND trigger_name LIKE '%profile%';
```

**If no trigger exists**, create one:

```sql
-- Create function to auto-create user profile
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (
    id,
    email,
    first_name,
    last_name,
    subscription_status,
    created_at,
    updated_at
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'first_name', 'User'),
    COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'subscription_status', 'individual'),
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO NOTHING;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
```

---

## ✅ Checklist

Before testing family signup:

- [ ] Run `fix-family-tables-foreign-keys.sql` in Supabase
- [ ] Run `add-subscription-tracking.sql` in Supabase
- [ ] Verify foreign keys point to `public.users` (not `auth.users`)
- [ ] Verify `subscription_status` default is `'family'` (not `'free'`)
- [ ] Verify database trigger exists for auto-profile creation
- [ ] Code changes in `AuthContext.js` are applied

After checklist:

- [ ] Test family signup
- [ ] Verify user, family, and membership records in database
- [ ] Test signing in with family account
- [ ] Test inviting family members

---

## 📞 Support

If errors persist after running fixes:

1. **Check Supabase logs:**
   - Dashboard → Logs → Postgres Logs
   - Look for foreign key or constraint violations

2. **Check app console:**
   - Look for `❌` error messages
   - Share the full error message

3. **Verify database state:**
   - Run the verification queries above
   - Check if tables exist and have correct structure

---

## 🎯 Summary

**The main issue:** Foreign keys pointing to wrong table (`auth.users` instead of `public.users`)

**The fix:** Run `fix-family-tables-foreign-keys.sql` in Supabase SQL Editor

**After fix:** Family signup should work correctly! ✅

---

**Last Updated:** October 10, 2025  
**Version:** 1.0

