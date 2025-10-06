-- Simple fix: Just verify and update the admin user

-- First, check if admin user exists
SELECT id, name, email, role, status, password_change_required 
FROM admin_users 
WHERE email = 'admin1@cflhymnal.com';

-- If the above returns nothing, run this INSERT
-- If it returns a row, run the UPDATE below instead

-- Option 1: INSERT (if no admin exists)
INSERT INTO admin_users (name, email, password_hash, role, password_change_required, status)
VALUES (
  'Admin User',
  'admin1@cflhymnal.com',
  '$2a$10$T/yo5KVVGk97phs5t4GYKuCliR6nEMAALO32n4K8tvAugJUOrq3iy',
  'admin',
  false,
  'active'
)
ON CONFLICT (email) DO UPDATE
SET password_hash = '$2a$10$T/yo5KVVGk97phs5t4GYKuCliR6nEMAALO32n4K8tvAugJUOrq3iy',
    status = 'active',
    password_change_required = false;

-- Verify it worked
SELECT id, name, email, role, status, password_change_required 
FROM admin_users 
WHERE email = 'admin1@cflhymnal.com';

