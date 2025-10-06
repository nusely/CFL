-- Quick Admin Setup (Run this if tables don't exist or you're getting 500 errors)

-- First, let's check if the table exists and create it if not
CREATE TABLE IF NOT EXISTS admin_users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'moderator')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_login TIMESTAMP WITH TIME ZONE,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
  password_change_required BOOLEAN DEFAULT true,
  created_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
  
  CONSTRAINT email_lowercase CHECK (email = LOWER(email))
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_admin_users_email ON admin_users(email);
CREATE INDEX IF NOT EXISTS idx_admin_users_role ON admin_users(role);
CREATE INDEX IF NOT EXISTS idx_admin_users_status ON admin_users(status);

-- IMPORTANT: Disable RLS temporarily to allow insertion
ALTER TABLE admin_users DISABLE ROW LEVEL SECURITY;

-- Delete any existing admin accounts
DELETE FROM admin_users WHERE email IN ('admin@cflhymnal.com', 'admin1@cflhymnal.com');

-- Insert the new admin
INSERT INTO admin_users (name, email, password_hash, role, password_change_required, status)
VALUES (
  'Admin User',
  'admin1@cflhymnal.com',
  '$2a$10$T/yo5KVVGk97phs5t4GYKuCliR6nEMAALO32n4K8tvAugJUOrq3iy',
  'admin',
  false,
  'active'
);

-- Verify the admin was created
SELECT id, name, email, role, status, password_change_required 
FROM admin_users 
WHERE email = 'admin1@cflhymnal.com';

-- Re-enable RLS (but keep policies simple for now)
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Admins can view all admin users" ON admin_users;
DROP POLICY IF EXISTS "Admins can create new admin users" ON admin_users;
DROP POLICY IF EXISTS "Admins can update admin users" ON admin_users;
DROP POLICY IF EXISTS "Users can view own profile" ON admin_users;
DROP POLICY IF EXISTS "Users can update own profile" ON admin_users;

-- Create simple policies that allow all authenticated access for now
CREATE POLICY "Allow all access to admin_users"
  ON admin_users
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- Create activity log table
CREATE TABLE IF NOT EXISTS admin_activity_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES admin_users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  details JSONB,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index on activity log
CREATE INDEX IF NOT EXISTS idx_activity_log_user_id ON admin_activity_log(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_log_created_at ON admin_activity_log(created_at DESC);

-- RLS for activity log
ALTER TABLE admin_activity_log ENABLE ROW LEVEL SECURITY;

-- Allow all access to activity log
CREATE POLICY "Allow all access to activity_log"
  ON admin_activity_log
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- Final verification
SELECT 'Setup complete! Admin user:' as message;
SELECT id, name, email, role, status FROM admin_users WHERE email = 'admin1@cflhymnal.com';

