/**
 * Cleanup Test Users
 * 
 * Deletes all users EXCEPT:
 * - batista.simons1@gmail.com
 * - mavis@[domain].com (will match any mavis email)
 * - esimons617@gmail.com
 * 
 * Also deletes all their associated data:
 * - Favorites
 * - Recent hymns
 * - Playlists
 * - Hymn interactions (plays, downloads, etc.)
 * - Family memberships
 * - Invitations
 * - Sessions
 * - Downloaded audios
 * - User settings
 */

-- ============================================
-- 1. Get Users to Keep (Save their IDs)
-- ============================================

-- First, let's see what we're keeping
SELECT 
  id,
  email,
  first_name,
  last_name,
  subscription_status,
  '✅ KEEPING' as status
FROM auth.users
WHERE email IN (
  'batista.simons1@gmail.com',
  'esimons617@gmail.com'
) OR email LIKE '%mavis%';

-- ============================================
-- 2. Delete Associated Data for Users to Remove
-- ============================================

-- Delete user_hymn_interactions (plays, downloads, favorites)
DELETE FROM public.user_hymn_interactions
WHERE user_id NOT IN (
  SELECT id FROM auth.users 
  WHERE email IN (
    'batista.simons1@gmail.com',
    'esimons617@gmail.com'
  ) OR email LIKE '%mavis%'
);

-- Delete recent hymns
DELETE FROM public.recent_hymns
WHERE user_id NOT IN (
  SELECT id FROM auth.users 
  WHERE email IN (
    'batista.simons1@gmail.com',
    'esimons617@gmail.com'
  ) OR email LIKE '%mavis%'
);

-- Delete favorites
DELETE FROM public.favorites
WHERE user_id NOT IN (
  SELECT id FROM auth.users 
  WHERE email IN (
    'batista.simons1@gmail.com',
    'esimons617@gmail.com'
  ) OR email LIKE '%mavis%'
);

-- Delete playlist_hymns (need to delete these before playlists)
DELETE FROM public.playlist_hymns
WHERE playlist_id IN (
  SELECT id FROM public.playlists
  WHERE user_id NOT IN (
    SELECT id FROM auth.users 
    WHERE email IN (
      'batista.simons1@gmail.com',
      'esimons617@gmail.com'
    ) OR email LIKE '%mavis%'
  )
);

-- Delete playlists
DELETE FROM public.playlists
WHERE user_id NOT IN (
  SELECT id FROM auth.users 
  WHERE email IN (
    'batista.simons1@gmail.com',
    'esimons617@gmail.com'
  ) OR email LIKE '%mavis%'
);

-- Delete family invitations (sent by users to delete)
DELETE FROM public.family_invitations
WHERE inviter_user_id NOT IN (
  SELECT id FROM auth.users 
  WHERE email IN (
    'batista.simons1@gmail.com',
    'esimons617@gmail.com'
  ) OR email LIKE '%mavis%'
)
OR invitee_user_id NOT IN (
  SELECT id FROM auth.users 
  WHERE email IN (
    'batista.simons1@gmail.com',
    'esimons617@gmail.com'
  ) OR email LIKE '%mavis%'
);

-- Delete family members (users in families)
DELETE FROM public.family_members
WHERE user_id NOT IN (
  SELECT id FROM auth.users 
  WHERE email IN (
    'batista.simons1@gmail.com',
    'esimons617@gmail.com'
  ) OR email LIKE '%mavis%'
);

-- Delete families (where admin is being deleted)
DELETE FROM public.families
WHERE admin_user_id NOT IN (
  SELECT id FROM auth.users 
  WHERE email IN (
    'batista.simons1@gmail.com',
    'esimons617@gmail.com'
  ) OR email LIKE '%mavis%'
);

-- Delete user sessions
DELETE FROM public.user_sessions
WHERE user_id NOT IN (
  SELECT id FROM auth.users 
  WHERE email IN (
    'batista.simons1@gmail.com',
    'esimons617@gmail.com'
  ) OR email LIKE '%mavis%'
);

-- Delete verification codes
DELETE FROM public.verification_codes
WHERE user_id NOT IN (
  SELECT id FROM auth.users 
  WHERE email IN (
    'batista.simons1@gmail.com',
    'esimons617@gmail.com'
  ) OR email LIKE '%mavis%'
);

-- Delete user settings
DELETE FROM public.user_settings
WHERE user_id NOT IN (
  SELECT id FROM auth.users 
  WHERE email IN (
    'batista.simons1@gmail.com',
    'esimons617@gmail.com'
  ) OR email LIKE '%mavis%'
);

-- ============================================
-- 3. Delete User Profiles from public.users
-- ============================================

DELETE FROM public.users
WHERE id NOT IN (
  SELECT id FROM auth.users 
  WHERE email IN (
    'batista.simons1@gmail.com',
    'esimons617@gmail.com'
  ) OR email LIKE '%mavis%'
);

-- ============================================
-- 4. Delete Auth Users (from auth.users)
-- ============================================
-- NOTE: This requires admin/service_role privileges

DELETE FROM auth.users
WHERE email NOT IN (
  'batista.simons1@gmail.com',
  'esimons617@gmail.com'
)
AND email NOT LIKE '%mavis%';

-- ============================================
-- VERIFICATION QUERIES
-- ============================================

-- Show remaining users
SELECT 
  'Remaining Users' as section,
  au.id,
  au.email,
  au.created_at,
  pu.subscription_status
FROM auth.users au
LEFT JOIN public.users pu ON au.id = pu.id
ORDER BY au.created_at;

-- Count remaining data
SELECT 
  'Data Summary' as section,
  (SELECT COUNT(*) FROM auth.users) as auth_users,
  (SELECT COUNT(*) FROM public.users) as public_users,
  (SELECT COUNT(*) FROM public.user_hymn_interactions) as interactions,
  (SELECT COUNT(*) FROM public.favorites) as favorites,
  (SELECT COUNT(*) FROM public.playlists) as playlists,
  (SELECT COUNT(*) FROM public.family_members) as family_members,
  (SELECT COUNT(*) FROM public.families) as families;

-- Success message
SELECT 
  '✅ Cleanup Complete!' as status,
  'Kept: batista.simons1, mavis, esimons617' as kept_users,
  'All test users and their data deleted' as action;

