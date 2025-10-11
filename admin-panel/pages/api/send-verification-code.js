/**
 * API Route: Send Verification Code Email
 * 
 * Sends a verification code to user's email when active session is detected
 * Also stores the code in the database (server-side with service role)
 */

import { Resend } from 'resend';
import { createClient } from '@supabase/supabase-js';

const resend = new Resend(process.env.RESEND_API_KEY);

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
    const { userId, email, code, deviceInfo } = req.body;

    if (!email || !code || !userId) {
      return res.status(400).json({ error: 'Email, code, and userId are required' });
    }

    console.log('📧 Sending verification code to:', email);

    // 1. Store verification code in database (server-side, bypasses RLS)
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString(); // 10 minutes

    const { error: insertError } = await supabase
      .from('verification_codes')
      .insert({
        user_id: userId,
        email: email,
        code: code,
        purpose: 'login_verification',
        expires_at: expiresAt,
        device_info: deviceInfo,
      });

    if (insertError) {
      console.error('❌ Error storing verification code:', insertError);
      return res.status(500).json({ error: 'Failed to store verification code', details: insertError });
    }

    console.log('✅ Verification code stored in database');

    // 2. Send email via Resend
    // Email HTML template
    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Login Verification Code</title>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f5f5f5;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #E57373 0%, #EF5350 100%); padding: 30px; text-align: center;">
              <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: bold;">🔐 Login Verification</h1>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding: 40px 30px;">
              <p style="margin: 0 0 20px; color: #333; font-size: 16px; line-height: 24px;">
                Someone is trying to login to your <strong>CFL Hymnal</strong> account while you're already logged in on another device.
              </p>

              <p style="margin: 0 0 30px; color: #666; font-size: 14px; line-height: 20px;">
                Your verification code is:
              </p>

              <!-- Verification Code Box -->
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center">
                    <div style="background: linear-gradient(135deg, #E57373 0%, #EF5350 100%); padding: 20px 40px; border-radius: 8px; display: inline-block;">
                      <span style="color: #ffffff; font-size: 36px; font-weight: bold; letter-spacing: 8px; font-family: 'Courier New', monospace;">
                        ${code}
                      </span>
                    </div>
                  </td>
                </tr>
              </table>

              <p style="margin: 30px 0 20px; color: #666; font-size: 14px; line-height: 20px; text-align: center;">
                This code expires in <strong>10 minutes</strong>
              </p>

              <!-- Device Info -->
              ${deviceInfo ? `
              <div style="background-color: #f9f9f9; border-left: 4px solid #E57373; padding: 15px; margin: 30px 0; border-radius: 4px;">
                <p style="margin: 0 0 10px; color: #333; font-size: 14px; font-weight: bold;">
                  📱 Device Details:
                </p>
                <p style="margin: 5px 0; color: #666; font-size: 13px;">
                  <strong>Device:</strong> ${deviceInfo.deviceName || 'Unknown'}
                </p>
                <p style="margin: 5px 0; color: #666; font-size: 13px;">
                  <strong>Model:</strong> ${deviceInfo.deviceModel || 'Unknown'}
                </p>
                <p style="margin: 5px 0; color: #666; font-size: 13px;">
                  <strong>OS:</strong> ${deviceInfo.osVersion || 'Unknown'}
                </p>
              </div>
              ` : ''}

              <!-- Warning Box -->
              <div style="background-color: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; border-radius: 4px;">
                <p style="margin: 0 0 10px; color: #856404; font-size: 14px; font-weight: bold;">
                  ⚠️ If you did NOT request this code:
                </p>
                <ul style="margin: 0; padding-left: 20px; color: #856404; font-size: 13px; line-height: 20px;">
                  <li>Do NOT share this code with anyone</li>
                  <li>Your account may be compromised</li>
                  <li>Change your password immediately</li>
                </ul>
              </div>

              <p style="margin: 20px 0 0; color: #666; font-size: 13px; line-height: 18px;">
                Your current session will be automatically logged out when the new device verifies this code.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f9f9f9; padding: 20px 30px; text-align: center; border-top: 1px solid #e0e0e0;">
              <p style="margin: 0 0 10px; color: #666; font-size: 13px;">
                This email was sent by <strong>CFL Hymnal</strong>
              </p>
              <p style="margin: 0; color: #999; font-size: 12px;">
                © 2025 CFL Hymnal. All rights reserved.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
    `;

    // Send email via Resend
    const { data, error } = await resend.emails.send({
      from: 'CFL Hymnal <noreply@cflhymnal.com>',
      to: [email],
      subject: '🔐 Login Verification Code - CFL Hymnal',
      html: htmlContent,
    });

    if (error) {
      console.error('❌ Resend error:', error);
      return res.status(500).json({ error: 'Failed to send email', details: error });
    }

    console.log('✅ Verification code email sent:', data);
    return res.status(200).json({ 
      success: true, 
      messageId: data.id,
      expiresAt: expiresAt 
    });

  } catch (error) {
    console.error('❌ Error in send-verification-code:', error);
    return res.status(500).json({ error: 'Internal server error', details: error.message });
  }
}

