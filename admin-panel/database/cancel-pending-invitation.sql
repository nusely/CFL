-- Cancel pending invitation to allow resending
-- Use this when an invitation email wasn't received and needs to be resent

-- For innocentcofie@gmail.com (one 'f'):
DELETE FROM public.family_invitations
WHERE invitee_email = 'innocentcofie@gmail.com'
  AND status = 'pending';

-- Verify deletion
SELECT * FROM public.family_invitations
WHERE invitee_email = 'innocentcofie@gmail.com';

-- Note: After running this, you can send a new invitation from the app



