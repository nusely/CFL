/**
 * API Route: Verify Verification Code
 * 
 * Verifies the code entered by user (server-side with service role to bypass RLS)
 */

import { createClient } from '@supabase/supabase-js';

// Create Supabase client with SERVICE ROLE KEY (bypasses RLS)
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export default async function handler(req, res) {
  // Only allow POST
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { userId, code } = req.body;

    if (!userId || !code) {
      return res.status(400).json({ error: 'userId and code are required' });
    }

    console.log('🔍 Verifying code for user:', userId);

    // Query verification_codes table (bypasses RLS with service role)
    const { data: codeRecord, error: fetchError } = await supabase
      .from('verification_codes')
      .select('*')
      .eq('user_id', userId)
      .eq('code', code)
      .eq('used', false)
      .gte('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (fetchError || !codeRecord) {
      console.error('❌ Invalid or expired code:', fetchError?.message);
      return res.status(400).json({ 
        error: 'Invalid or expired verification code',
        details: fetchError?.message 
      });
    }

    // Mark code as used
    const { error: updateError } = await supabase
      .from('verification_codes')
      .update({
        used: true,
        used_at: new Date().toISOString(),
      })
      .eq('id', codeRecord.id);

    if (updateError) {
      console.error('❌ Error marking code as used:', updateError);
      return res.status(500).json({ 
        error: 'Failed to update code status',
        details: updateError.message 
      });
    }

    console.log('✅ Verification code is valid');
    return res.status(200).json({ 
      success: true,
      message: 'Code verified successfully' 
    });

  } catch (error) {
    console.error('❌ Error in verify-code:', error);
    return res.status(500).json({ 
      error: 'Internal server error', 
      details: error.message 
    });
  }
}



