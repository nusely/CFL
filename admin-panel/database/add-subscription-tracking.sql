-- =====================================================
-- ADD SUBSCRIPTION TRACKING COLUMNS
-- Track subscription changes (e.g., individual → family)
-- =====================================================

-- Add tracking columns to users table
ALTER TABLE public.users 
ADD COLUMN IF NOT EXISTS previous_subscription_status TEXT,
ADD COLUMN IF NOT EXISTS subscription_migrated_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS subscription_paused_reason TEXT;

-- Add comments for documentation
COMMENT ON COLUMN public.users.previous_subscription_status IS 
'Previous subscription status before migration or change (e.g., individual → family)';

COMMENT ON COLUMN public.users.subscription_migrated_at IS 
'Timestamp when subscription was migrated to a different type';

COMMENT ON COLUMN public.users.subscription_paused_reason IS 
'Reason for subscription pause (e.g., joined_family, payment_failed)';

-- Add subscription_end_date if it doesn't exist
ALTER TABLE public.users 
ADD COLUMN IF NOT EXISTS subscription_end_date TIMESTAMP WITH TIME ZONE;

COMMENT ON COLUMN public.users.subscription_end_date IS 
'When the current subscription period ends (for renewal or expiration tracking)';

-- Create index for faster queries on migrated users
CREATE INDEX IF NOT EXISTS idx_users_subscription_migrated 
ON public.users(subscription_migrated_at) 
WHERE subscription_migrated_at IS NOT NULL;

-- Create index for subscription end date (for expiration checks)
CREATE INDEX IF NOT EXISTS idx_users_subscription_end_date 
ON public.users(subscription_end_date) 
WHERE subscription_end_date IS NOT NULL;

-- Verify columns were added
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'users'
  AND column_name IN (
    'previous_subscription_status',
    'subscription_migrated_at',
    'subscription_paused_reason',
    'subscription_end_date'
  )
ORDER BY column_name;

-- =====================================================
-- USAGE EXAMPLES
-- =====================================================

-- Example 1: User migrates from individual to family
/*
UPDATE public.users 
SET 
  subscription_status = 'family',
  previous_subscription_status = 'individual',
  subscription_migrated_at = NOW()
WHERE id = 'user-id-here';
*/

-- Example 2: Check users who migrated subscriptions
/*
SELECT 
  email,
  first_name,
  last_name,
  previous_subscription_status,
  subscription_status,
  subscription_migrated_at
FROM public.users
WHERE subscription_migrated_at IS NOT NULL
ORDER BY subscription_migrated_at DESC;
*/

-- Example 3: Find subscriptions expiring soon (within 7 days)
/*
SELECT 
  email,
  first_name,
  last_name,
  subscription_status,
  subscription_end_date,
  subscription_end_date - NOW() as time_until_expiry
FROM public.users
WHERE subscription_end_date IS NOT NULL
  AND subscription_end_date <= NOW() + INTERVAL '7 days'
  AND subscription_end_date > NOW()
ORDER BY subscription_end_date ASC;
*/

-- =====================================================
-- COMPLETE
-- =====================================================
SELECT 'Subscription tracking columns added successfully!' as status;

