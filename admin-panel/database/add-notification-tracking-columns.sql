-- Add tracking columns to notification_campaigns table
-- These columns track the results of sending notifications

ALTER TABLE notification_campaigns 
ADD COLUMN IF NOT EXISTS sent_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS sent_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS failed_count INTEGER DEFAULT 0;

-- Update existing campaigns to have 0 counts if NULL
UPDATE notification_campaigns 
SET sent_count = 0, failed_count = 0 
WHERE sent_count IS NULL OR failed_count IS NULL;

-- Add index for faster queries
CREATE INDEX IF NOT EXISTS idx_notification_campaigns_sent_at ON notification_campaigns(sent_at);

-- Add 'partial' status to campaigns that had some failures
-- Update the status enum if you're using one, otherwise this is handled by the application

COMMENT ON COLUMN notification_campaigns.sent_at IS 'Timestamp when the notification was sent';
COMMENT ON COLUMN notification_campaigns.sent_count IS 'Number of successfully sent notifications';
COMMENT ON COLUMN notification_campaigns.failed_count IS 'Number of failed notification deliveries';

-- Show updated structure
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'notification_campaigns'
ORDER BY ordinal_position;




