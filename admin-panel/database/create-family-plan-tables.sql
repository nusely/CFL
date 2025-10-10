-- ============================================
-- FAMILY PLAN DATABASE SCHEMA
-- ============================================
-- This schema supports family subscriptions where one person (family admin)
-- can invite up to 5 additional family members (6 total) to share premium access.
-- ============================================

-- 1. FAMILIES TABLE
-- Stores family group information
CREATE TABLE IF NOT EXISTS families (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  admin_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_type VARCHAR(50) NOT NULL DEFAULT 'family', -- 'family', 'individual'
  max_members INTEGER NOT NULL DEFAULT 6, -- Family plan allows 6 members
  subscription_status VARCHAR(50) NOT NULL DEFAULT 'free', -- 'free', 'active', 'cancelled', 'expired'
  subscription_start_date TIMESTAMP WITH TIME ZONE,
  subscription_end_date TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT unique_admin_user UNIQUE (admin_user_id)
);

-- 2. FAMILY_MEMBERS TABLE
-- Links users to families
CREATE TABLE IF NOT EXISTS family_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id UUID NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role VARCHAR(50) NOT NULL DEFAULT 'member', -- 'admin', 'member'
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT unique_family_member UNIQUE (family_id, user_id)
);

-- 3. FAMILY_INVITATIONS TABLE
-- Tracks pending family invitations
CREATE TABLE IF NOT EXISTS family_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id UUID NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  inviter_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  invitee_email VARCHAR(255) NOT NULL,
  invitee_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL, -- NULL if user doesn't exist yet
  invitation_code VARCHAR(50) NOT NULL UNIQUE,
  status VARCHAR(50) NOT NULL DEFAULT 'pending', -- 'pending', 'accepted', 'declined', 'expired'
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  accepted_at TIMESTAMP WITH TIME ZONE,
  
  CONSTRAINT unique_family_invitee UNIQUE (family_id, invitee_email)
);

-- ============================================
-- INDEXES for performance
-- ============================================

CREATE INDEX IF NOT EXISTS idx_families_admin_user_id ON families(admin_user_id);
CREATE INDEX IF NOT EXISTS idx_families_subscription_status ON families(subscription_status);

CREATE INDEX IF NOT EXISTS idx_family_members_family_id ON family_members(family_id);
CREATE INDEX IF NOT EXISTS idx_family_members_user_id ON family_members(user_id);

CREATE INDEX IF NOT EXISTS idx_family_invitations_family_id ON family_invitations(family_id);
CREATE INDEX IF NOT EXISTS idx_family_invitations_invitee_email ON family_invitations(invitee_email);
CREATE INDEX IF NOT EXISTS idx_family_invitations_invitation_code ON family_invitations(invitation_code);
CREATE INDEX IF NOT EXISTS idx_family_invitations_status ON family_invitations(status);

-- ============================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================

-- Enable RLS on all tables
ALTER TABLE families ENABLE ROW LEVEL SECURITY;
ALTER TABLE family_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE family_invitations ENABLE ROW LEVEL SECURITY;

-- Families table policies
-- Users can read their own family or families they're members of
CREATE POLICY "Users can read their own family"
  ON families FOR SELECT
  USING (
    admin_user_id = auth.uid() OR
    id IN (SELECT family_id FROM family_members WHERE user_id = auth.uid())
  );

-- Only family admin can update their family
CREATE POLICY "Family admins can update their family"
  ON families FOR UPDATE
  USING (admin_user_id = auth.uid());

-- Users can create a family
CREATE POLICY "Users can create families"
  ON families FOR INSERT
  WITH CHECK (admin_user_id = auth.uid());

-- Only family admin can delete their family
CREATE POLICY "Family admins can delete their family"
  ON families FOR DELETE
  USING (admin_user_id = auth.uid());

-- Family_members table policies
-- Users can read members of families they belong to
CREATE POLICY "Users can read family members"
  ON family_members FOR SELECT
  USING (
    user_id = auth.uid() OR
    family_id IN (SELECT family_id FROM family_members WHERE user_id = auth.uid())
  );

-- Family admins can insert new members (via invitation acceptance)
CREATE POLICY "Family admins can add members"
  ON family_members FOR INSERT
  WITH CHECK (
    family_id IN (SELECT id FROM families WHERE admin_user_id = auth.uid()) OR
    user_id = auth.uid() -- User can add themselves via invitation
  );

-- Family admins can remove members
CREATE POLICY "Family admins can remove members"
  ON family_members FOR DELETE
  USING (
    family_id IN (SELECT id FROM families WHERE admin_user_id = auth.uid())
  );

-- Family_invitations table policies
-- Users can read invitations to their families or sent to their email
CREATE POLICY "Users can read relevant invitations"
  ON family_invitations FOR SELECT
  USING (
    invitee_email = (SELECT email FROM auth.users WHERE id = auth.uid()) OR
    family_id IN (SELECT id FROM families WHERE admin_user_id = auth.uid())
  );

-- Family admins can create invitations
CREATE POLICY "Family admins can create invitations"
  ON family_invitations FOR INSERT
  WITH CHECK (
    family_id IN (SELECT id FROM families WHERE admin_user_id = auth.uid())
  );

-- Users can update invitations sent to them (accept/decline)
CREATE POLICY "Users can update their invitations"
  ON family_invitations FOR UPDATE
  USING (
    invitee_email = (SELECT email FROM auth.users WHERE id = auth.uid()) OR
    family_id IN (SELECT id FROM families WHERE admin_user_id = auth.uid())
  );

-- Family admins can delete invitations
CREATE POLICY "Family admins can delete invitations"
  ON family_invitations FOR DELETE
  USING (
    family_id IN (SELECT id FROM families WHERE admin_user_id = auth.uid())
  );

-- ============================================
-- HELPER FUNCTIONS
-- ============================================

-- Function to generate a unique invitation code in format CFL-XXXXXX
CREATE OR REPLACE FUNCTION generate_invitation_code()
RETURNS VARCHAR(50) AS $$
DECLARE
  code VARCHAR(50);
  code_exists BOOLEAN;
BEGIN
  LOOP
    -- Generate random 6-character code with CFL- prefix
    code := 'CFL-' || UPPER(SUBSTRING(MD5(RANDOM()::TEXT) FROM 1 FOR 6));
    
    -- Check if code already exists
    SELECT EXISTS(SELECT 1 FROM family_invitations WHERE invitation_code = code) INTO code_exists;
    
    EXIT WHEN NOT code_exists;
  END LOOP;
  
  RETURN code;
END;
$$ LANGUAGE plpgsql;

-- Function to check if a family has reached max members
CREATE OR REPLACE FUNCTION check_family_member_limit()
RETURNS TRIGGER AS $$
DECLARE
  current_member_count INTEGER;
  max_allowed INTEGER;
BEGIN
  -- Get current member count and max allowed
  SELECT 
    COUNT(*),
    f.max_members
  INTO 
    current_member_count,
    max_allowed
  FROM family_members fm
  JOIN families f ON f.id = fm.family_id
  WHERE fm.family_id = NEW.family_id
  GROUP BY f.max_members;
  
  -- Check if adding this member would exceed the limit
  IF current_member_count >= max_allowed THEN
    RAISE EXCEPTION 'Family has reached maximum member limit of %', max_allowed;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to enforce member limit
DROP TRIGGER IF EXISTS enforce_family_member_limit ON family_members;
CREATE TRIGGER enforce_family_member_limit
  BEFORE INSERT ON family_members
  FOR EACH ROW
  EXECUTE FUNCTION check_family_member_limit();

-- Function to automatically create a family when user signs up with family plan
CREATE OR REPLACE FUNCTION create_family_on_signup()
RETURNS TRIGGER AS $$
BEGIN
  -- Check if user requested a family plan (stored in raw_user_meta_data)
  IF NEW.raw_user_meta_data->>'plan_type' = 'family' THEN
    -- Create family
    INSERT INTO families (
      admin_user_id,
      name,
      plan_type,
      subscription_status
    ) VALUES (
      NEW.id,
      COALESCE(NEW.raw_user_meta_data->>'first_name', SPLIT_PART(NEW.email, '@', 1)) || '''s Family',
      'family',
      'free'
    );
    
    -- Add user as first family member
    INSERT INTO family_members (
      family_id,
      user_id,
      role
    )
    SELECT id, NEW.id, 'admin'
    FROM families
    WHERE admin_user_id = NEW.id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for family creation on signup
DROP TRIGGER IF EXISTS on_auth_user_created_family ON auth.users;
CREATE TRIGGER on_auth_user_created_family
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION create_family_on_signup();

-- Function to auto-expire old invitations
CREATE OR REPLACE FUNCTION expire_old_invitations()
RETURNS INTEGER AS $$
DECLARE
  expired_count INTEGER;
BEGIN
  UPDATE family_invitations
  SET status = 'expired'
  WHERE status = 'pending'
    AND expires_at < NOW();
  
  GET DIAGNOSTICS expired_count = ROW_COUNT;
  
  RETURN expired_count;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- HELPER VIEWS
-- ============================================

-- View to get family details with member count
CREATE OR REPLACE VIEW family_overview AS
SELECT 
  f.*,
  COUNT(fm.id) as current_member_count,
  f.max_members - COUNT(fm.id) as available_slots,
  u.email as admin_email,
  u.first_name || ' ' || u.last_name as admin_name
FROM families f
LEFT JOIN family_members fm ON f.id = fm.family_id
LEFT JOIN users u ON f.admin_user_id = u.id
GROUP BY f.id, u.email, u.first_name, u.last_name;

-- View to get user's family membership info
CREATE OR REPLACE VIEW user_family_membership AS
SELECT 
  u.id as user_id,
  u.email,
  u.first_name,
  u.last_name,
  f.id as family_id,
  f.name as family_name,
  f.subscription_status,
  fm.role as family_role,
  fm.joined_at,
  f.admin_user_id = u.id as is_admin
FROM users u
LEFT JOIN family_members fm ON u.id = fm.user_id
LEFT JOIN families f ON fm.family_id = f.id;

-- ============================================
-- COMMENTS for documentation
-- ============================================

COMMENT ON TABLE families IS 'Stores family group information for family subscription plans';
COMMENT ON TABLE family_members IS 'Links users to their family groups';
COMMENT ON TABLE family_invitations IS 'Tracks pending, accepted, and declined family invitations';

COMMENT ON COLUMN families.max_members IS 'Maximum number of members allowed in this family (default: 6 for family plans)';
COMMENT ON COLUMN family_invitations.invitation_code IS 'Unique code in format CFL-XXXXXX used to accept the invitation';
COMMENT ON COLUMN family_invitations.expires_at IS 'Invitation expiration date (typically 7 days from creation)';

-- ============================================
-- GRANT PERMISSIONS
-- ============================================

-- Grant access to authenticated users
GRANT SELECT, INSERT, UPDATE, DELETE ON families TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON family_members TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON family_invitations TO authenticated;

GRANT SELECT ON family_overview TO authenticated;
GRANT SELECT ON user_family_membership TO authenticated;

GRANT EXECUTE ON FUNCTION generate_invitation_code() TO authenticated;
GRANT EXECUTE ON FUNCTION expire_old_invitations() TO authenticated;

-- ============================================
-- SUCCESS MESSAGE
-- ============================================

DO $$
BEGIN
  RAISE NOTICE '✅ Family Plan tables created successfully!';
  RAISE NOTICE '   - families';
  RAISE NOTICE '   - family_members';
  RAISE NOTICE '   - family_invitations';
  RAISE NOTICE '   - Helper functions and triggers added';
  RAISE NOTICE '   - RLS policies enabled';
  RAISE NOTICE '';
  RAISE NOTICE '📝 Next steps:';
  RAISE NOTICE '   1. Update users table to add plan_type column if needed';
  RAISE NOTICE '   2. Implement FamilyService in mobile app';
  RAISE NOTICE '   3. Update SignUp/SignIn flows to support family plans';
  RAISE NOTICE '   4. Add Family Management UI';
END $$;

