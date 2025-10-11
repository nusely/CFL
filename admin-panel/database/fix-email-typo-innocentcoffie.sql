-- ================================================
-- Fix Email Typo: innocentcofie → innocentcoffie
-- ================================================
-- The invitation was sent to the wrong email (one 'f' instead of two)

-- Step 1: Check current invitation
SELECT 
  id,
  family_id,
  inviter_user_id,
  invitee_email,
  invitation_code,
  status,
  created_at,
  expires_at
FROM family_invitations
WHERE invitee_email = 'innocentcofie@gmail.com'  -- Wrong email (one 'f')
ORDER BY created_at DESC;

-- Step 2: Delete the wrong invitation
DELETE FROM family_invitations
WHERE invitee_email = 'innocentcofie@gmail.com';

-- Step 3: Verify deletion
SELECT COUNT(*) as wrong_invitations_remaining
FROM family_invitations
WHERE invitee_email = 'innocentcofie@gmail.com';

-- Step 4: Check if correct email exists
SELECT 
  id,
  family_id,
  inviter_user_id,
  invitee_email,
  invitation_code,
  status,
  created_at,
  expires_at
FROM family_invitations
WHERE invitee_email = 'innocentcoffie@gmail.com'  -- Correct email (two 'f's)
ORDER BY created_at DESC;

-- ================================================
-- NEXT STEP: Resend invitation from the app
-- ================================================
-- 1. Open CFL Hymnal app
-- 2. Go to Settings → Family Plan → Manage Family
-- 3. Tap "Invite Member"
-- 4. Enter: innocentcoffie@gmail.com (with TWO 'f's)
-- 5. Send invitation
-- 6. Email will now actually be sent via Resend!

-- Verification message
DO $$
BEGIN
  RAISE NOTICE '================================================';
  RAISE NOTICE 'EMAIL TYPO FIX';
  RAISE NOTICE '================================================';
  RAISE NOTICE 'Wrong email deleted: innocentcofie@gmail.com';
  RAISE NOTICE 'Please resend to: innocentcoffie@gmail.com (two f)';
  RAISE NOTICE '================================================';
END $$;



