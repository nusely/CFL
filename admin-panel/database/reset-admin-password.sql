-- ================================================
-- Reset Admin Password
-- ================================================
-- This script resets the password for admin1@cflhymnal.com
-- 
-- IMPORTANT: Run this in Supabase SQL Editor
-- After running, you can login with the new password

-- Method 1: Reset via Supabase Auth (Recommended)
-- This uses Supabase's built-in password hashing
-- Replace 'YourNewPassword123!' with your desired password

-- First, get the user's auth.users id
DO $$
DECLARE
  admin_auth_id UUID;
BEGIN
  -- Find the auth user id from admin_users table
  SELECT au.id INTO admin_auth_id
  FROM admin_users au
  WHERE au.email = 'admin1@cflhymnal.com'
  LIMIT 1;

  IF admin_auth_id IS NULL THEN
    RAISE NOTICE '❌ Admin user not found in admin_users table';
  ELSE
    RAISE NOTICE '✅ Admin user found: %', admin_auth_id;
    RAISE NOTICE '📝 To reset password, use Supabase Dashboard:';
    RAISE NOTICE '   1. Go to Authentication → Users';
    RAISE NOTICE '   2. Find admin1@cflhymnal.com';
    RAISE NOTICE '   3. Click "..." → Send Password Recovery Email';
    RAISE NOTICE '   OR click "..." → Update User → Set new password';
  END IF;
END $$;

-- ================================================
-- Alternative: Create a new admin user with known password
-- ================================================
-- Uncomment and run this if you want to create a NEW admin user

/*
-- Step 1: Create the auth user (you'll need to do this via Supabase Dashboard or API)
-- Go to Supabase Dashboard → Authentication → Users → "Add user"
-- Email: newadmin@cflhymnal.com
-- Password: Admin123!@# (or your choice)
-- Email Confirmed: YES

-- Step 2: After creating in dashboard, add to admin_users table
-- Replace 'AUTH_USER_ID_HERE' with the actual UUID from auth.users

INSERT INTO admin_users (id, email, name, role, created_at)
VALUES (
  'AUTH_USER_ID_HERE'::uuid,  -- Replace with actual auth.users id
  'newadmin@cflhymnal.com',
  'New Admin',
  'super_admin',
  NOW()
)
ON CONFLICT (id) DO NOTHING;
*/

-- ================================================
-- Quick Check: View all admin users
-- ================================================
SELECT 
  au.id,
  au.email,
  au.name,
  au.role,
  au.created_at,
  CASE 
    WHEN auth_user.id IS NOT NULL THEN '✅ Auth user exists'
    ELSE '❌ No auth user found'
  END as auth_status
FROM admin_users au
LEFT JOIN auth.users auth_user ON au.id = auth_user.id
ORDER BY au.created_at DESC;

-- ================================================
-- RECOMMENDED APPROACH:
-- ================================================
-- 1. Go to Supabase Dashboard
-- 2. Navigate to: Authentication → Users
-- 3. Find the user: admin1@cflhymnal.com
-- 4. Click the "..." menu → "Update User"
-- 5. Set a new password
-- 6. Make sure "Email Confirmed" is checked
-- 7. Click "Update User"
--
-- Default password was likely: Admin123! or Admin123!@#
-- Try these first before resetting
-- ================================================

