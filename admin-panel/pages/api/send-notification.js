import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client (server-side with service role key for admin operations)
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY // Server-side only key with admin privileges
);

// Expo Push API endpoint
const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

// Maximum tokens per batch (Expo limit is 100)
const BATCH_SIZE = 100;

/**
 * Send Push Notification API
 * 
 * Security:
 * - Validates admin authentication
 * - Server-side only (never exposed to client)
 * - Rate limiting via Vercel
 * - Logs all actions for audit
 */
export default async function handler(req, res) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // 1. Verify admin authentication
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized: Missing token' });
    }

    const token = authHeader.replace('Bearer ', '');
    
    // Verify the user is authenticated and is an admin
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      console.error('❌ Auth error:', authError);
      return res.status(401).json({ error: 'Unauthorized: Invalid token' });
    }

    // Check if user is an admin (you can customize this check)
    const { data: adminUser, error: adminError } = await supabase
      .from('admin_users')
      .select('id, role')
      .eq('email', user.email)
      .single();

    if (adminError || !adminUser) {
      console.error('❌ Not an admin:', user.email);
      return res.status(403).json({ error: 'Forbidden: Admin access required' });
    }

    console.log('✅ Admin authenticated:', user.email);

    // 2. Get campaign details
    const { campaignId } = req.body;
    
    if (!campaignId) {
      return res.status(400).json({ error: 'Campaign ID required' });
    }

    const { data: campaign, error: campaignError } = await supabase
      .from('notification_campaigns')
      .select('*')
      .eq('id', campaignId)
      .single();

    if (campaignError || !campaign) {
      console.error('❌ Campaign not found:', campaignId);
      return res.status(404).json({ error: 'Campaign not found' });
    }

    // Prevent duplicate sends
    if (campaign.status === 'sent') {
      return res.status(400).json({ error: 'Campaign already sent' });
    }

    console.log('📋 Campaign loaded:', campaign.title);

    // 3. Get user tokens based on target audience
    let tokensQuery = supabase
      .from('user_notification_tokens')
      .select('user_id, expo_token')
      .eq('is_active', true);

    // Filter by audience
    if (campaign.target_audience === 'logged_in') {
      // Get only users who are currently authenticated
      const { data: activeUsers } = await supabase.auth.admin.listUsers();
      const userIds = activeUsers.users.map(u => u.id);
      tokensQuery = tokensQuery.in('user_id', userIds);
    } else if (campaign.target_audience === 'specific_users' && campaign.target_user_ids?.length > 0) {
      tokensQuery = tokensQuery.in('user_id', campaign.target_user_ids);
    }
    // 'all' audience doesn't need additional filtering

    const { data: tokenRecords, error: tokensError } = await tokensQuery;

    if (tokensError) {
      console.error('❌ Error fetching tokens:', tokensError);
      return res.status(500).json({ error: 'Failed to fetch user tokens' });
    }

    if (!tokenRecords || tokenRecords.length === 0) {
      console.log('⚠️ No tokens found for audience:', campaign.target_audience);
      return res.status(400).json({ error: 'No users found for target audience' });
    }

    console.log(`📱 Found ${tokenRecords.length} device tokens`);

    // 4. Prepare push notification messages
    const messages = tokenRecords.map(record => ({
      to: record.expo_token,
      sound: 'default',
      title: campaign.title,
      body: campaign.message,
      data: {
        campaignId: campaign.id,
        type: campaign.notification_type,
        timestamp: new Date().toISOString()
      },
      priority: 'high',
      channelId: 'default', // Android notification channel
    }));

    // 5. Send notifications in batches
    const results = {
      total: tokenRecords.length,
      sent: 0,
      failed: 0,
      errors: []
    };

    // Split into batches of 100 (Expo limit)
    for (let i = 0; i < messages.length; i += BATCH_SIZE) {
      const batch = messages.slice(i, i + BATCH_SIZE);
      
      try {
        const response = await fetch(EXPO_PUSH_URL, {
          method: 'POST',
          headers: {
            'Accept': 'application/json',
            'Accept-Encoding': 'gzip, deflate',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(batch),
        });

        const result = await response.json();
        
        if (!response.ok) {
          console.error('❌ Expo API error:', result);
          results.failed += batch.length;
          results.errors.push({
            batch: Math.floor(i / BATCH_SIZE) + 1,
            error: result.message || 'Unknown error'
          });
          continue;
        }

        // Process individual ticket results
        result.data?.forEach((ticket, index) => {
          const tokenRecord = tokenRecords[i + index];
          
          if (ticket.status === 'ok') {
            results.sent++;
            
            // Log successful delivery
            supabase.from('notification_delivery_logs').insert({
              campaign_id: campaign.id,
              user_id: tokenRecord.user_id,
              expo_token: tokenRecord.expo_token,
              status: 'sent',
              expo_ticket_id: ticket.id,
              created_at: new Date().toISOString()
            }).then(() => {
              console.log('✅ Logged delivery for user:', tokenRecord.user_id);
            });
          } else {
            results.failed++;
            
            // Log failed delivery
            supabase.from('notification_delivery_logs').insert({
              campaign_id: campaign.id,
              user_id: tokenRecord.user_id,
              expo_token: tokenRecord.expo_token,
              status: 'failed',
              error_message: ticket.message || 'Unknown error',
              created_at: new Date().toISOString()
            }).then(() => {
              console.log('❌ Logged failure for user:', tokenRecord.user_id);
            });

            results.errors.push({
              user_id: tokenRecord.user_id,
              error: ticket.message
            });
          }
        });

        console.log(`✅ Batch ${Math.floor(i / BATCH_SIZE) + 1} sent: ${batch.length} messages`);
      } catch (error) {
        console.error('❌ Error sending batch:', error);
        results.failed += batch.length;
        results.errors.push({
          batch: Math.floor(i / BATCH_SIZE) + 1,
          error: error.message
        });
      }
    }

    // 6. Update campaign status
    const newStatus = results.failed === 0 ? 'sent' : 'partial';
    
    await supabase
      .from('notification_campaigns')
      .update({
        status: newStatus,
        sent_at: new Date().toISOString(),
        sent_count: results.sent,
        failed_count: results.failed,
        updated_at: new Date().toISOString()
      })
      .eq('id', campaignId);

    console.log(`🎉 Campaign sent: ${results.sent} success, ${results.failed} failed`);

    // 7. Return results
    return res.status(200).json({
      success: true,
      campaign: {
        id: campaign.id,
        title: campaign.title,
        status: newStatus
      },
      results: {
        total: results.total,
        sent: results.sent,
        failed: results.failed,
        successRate: ((results.sent / results.total) * 100).toFixed(2) + '%'
      },
      errors: results.errors.length > 0 ? results.errors.slice(0, 10) : undefined // Limit error details
    });

  } catch (error) {
    console.error('❌ Unexpected error:', error);
    return res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
}




