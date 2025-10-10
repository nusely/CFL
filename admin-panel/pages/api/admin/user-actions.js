import { createClient } from '@supabase/supabase-js';

// Create Supabase client with Service Role Key (server-side only)
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { action, userId, email, newSubscription } = req.body;

  try {
    // Verify admin session (you can add more robust auth checks here)
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    switch (action) {
      case 'reset_password':
        // Send password reset email
        const { error: resetError } = await supabaseAdmin.auth.admin.generateLink({
          type: 'recovery',
          email: email,
        });

        if (resetError) {
          // Fallback to regular reset email
          const { error: fallbackError } = await supabaseAdmin.auth.resetPasswordForEmail(email, {
            redirectTo: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/reset-password`,
          });
          
          if (fallbackError) throw fallbackError;
        }

        return res.status(200).json({ 
          success: true, 
          message: 'Password reset email sent successfully' 
        });

      case 'update_subscription':
        // Get admin info
        const { data: { user: adminUser } } = await supabaseAdmin.auth.getUser(
          req.headers.authorization?.replace('Bearer ', '')
        );

        const { oldSubscription } = req.body;

        // BLOCK: Same status change (no point)
        if (oldSubscription === newSubscription) {
          return res.status(400).json({ 
            error: `User already has ${newSubscription} status. No change needed.`,
            code: 'SAME_STATUS'
          });
        }

        // BLOCK: Individual/Premium → Family (must use proper invitation flow)
        if ((oldSubscription === 'individual' || oldSubscription === 'premium') && newSubscription === 'family') {
          return res.status(400).json({ 
            error: 'Cannot change to family status directly. User must join via family invitation or create family in mobile app.',
            code: 'FAMILY_STATUS_BLOCKED'
          });
        }

        // If changing FROM family TO individual/premium, remove from family_members
        if (oldSubscription === 'family' && (newSubscription === 'individual' || newSubscription === 'premium')) {
          // Remove from family_members table
          const { error: removeFamilyError } = await supabaseAdmin
            .from('family_members')
            .delete()
            .eq('user_id', userId);
          
          if (removeFamilyError) {
            console.error('Error removing from family:', removeFamilyError);
            // Continue anyway - admin action should succeed
          }
        }

        // Update user's subscription status
        const { error: updateError } = await supabaseAdmin
          .from('users')
          .update({ subscription_status: newSubscription })
          .eq('id', userId);

        if (updateError) throw updateError;

        // Log the change for audit trail
        const { reason, adminEmail } = req.body;
        const { data: targetUser } = await supabaseAdmin.auth.admin.getUserById(userId);
        
        await supabaseAdmin
          .from('subscription_changes')
          .insert({
            user_id: userId,
            admin_id: adminUser?.id || null,
            old_status: oldSubscription || 'unknown',
            new_status: newSubscription,
            reason: reason || 'No reason provided',
            admin_email: adminEmail || adminUser?.email || 'unknown',
            user_email: targetUser?.user?.email || email || 'unknown',
            ip_address: req.headers['x-forwarded-for'] || req.socket.remoteAddress,
          });

        return res.status(200).json({ 
          success: true, 
          message: 'Subscription updated and logged successfully' 
        });

      default:
        return res.status(400).json({ error: 'Invalid action' });
    }
  } catch (error) {
    console.error('Admin action error:', error);
    return res.status(500).json({ error: error.message || 'Internal server error' });
  }
}

