/**
 * API Route: Send Email
 * 
 * Sends emails via SendGrid or Resend
 * Types: family_invitation, email_verification, password_reset
 */

import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Email templates
const getEmailTemplate = (type, data) => {
  const templates = {
    family_invitation: {
      subject: `You're invited to join ${data.familyName} on CFL Hymnal! 🎉`,
      html: data.userExists 
        ? getFamilyInvitationExistingUser(data)
        : getFamilyInvitationNewUser(data),
    },
    email_verification: {
      subject: 'Verify your CFL Hymnal email address ✉️',
      html: getEmailVerification(data),
    },
    password_reset: {
      subject: 'Reset your CFL Hymnal password 🔐',
      html: getPasswordReset(data),
    },
  };

  return templates[type] || null;
};

// Template: Family Invitation (Existing User)
const getFamilyInvitationExistingUser = (data) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
    .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
    .code-box { background: white; border: 2px dashed #667eea; border-radius: 10px; padding: 20px; text-align: center; margin: 20px 0; }
    .code { font-size: 32px; font-weight: bold; color: #667eea; letter-spacing: 3px; font-family: 'Courier New', monospace; }
    .benefits { background: white; border-radius: 10px; padding: 20px; margin: 20px 0; }
    .benefit { padding: 10px 0; display: flex; align-items: center; }
    .checkmark { color: #10B981; font-weight: bold; margin-right: 10px; }
    .button { display: inline-block; background: #667eea; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 20px 0; }
    .footer { text-align: center; color: #6B7280; font-size: 14px; margin-top: 30px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>🎉 You're Invited!</h1>
    <p style="font-size: 18px; margin: 0;">${data.inviterName} wants you to join their family on CFL Hymnal</p>
  </div>
  
  <div class="content">
    <h2>Family: ${data.familyName}</h2>
    <p>You've been invited to join <strong>${data.familyName}</strong> on CFL Hymnal. Accept this invitation to enjoy premium features together!</p>
    
    <div class="benefits">
      <h3>Premium Benefits</h3>
      <div class="benefit"><span class="checkmark">✓</span> Access to 600+ hymns</div>
      <div class="benefit"><span class="checkmark">✓</span> Full audio library (organ recordings)</div>
      <div class="benefit"><span class="checkmark">✓</span> Cloud sync across devices</div>
      <div class="benefit"><span class="checkmark">✓</span> Offline downloads</div>
      <div class="benefit"><span class="checkmark">✓</span> Ad-free experience</div>
    </div>
    
    <h3>How to Join:</h3>
    <ol>
      <li>Open the CFL Hymnal app</li>
      <li>Sign in with your account</li>
      <li>Go to <strong>Settings → Family Plan</strong></li>
      <li>Enter this invitation code:</li>
    </ol>
    
    <div class="code-box">
      <div class="code">${data.invitationCode}</div>
      <p style="margin: 10px 0 0 0; color: #6B7280;">Tap to copy</p>
    </div>
    
    <p style="text-align: center;">
      <a href="${data.deepLink}" class="button">Open App & Join Now</a>
    </p>
    
    <p style="color: #EF4444; text-align: center; font-size: 14px;">⏰ This invitation expires in 7 days</p>
    
    <p style="color: #6B7280; font-size: 14px;">Questions? Reply to this email or contact our support team.</p>
  </div>
  
  <div class="footer">
    <p><strong>CFL Hymnal</strong><br>Songs of Faith & Worship</p>
    <p style="font-size: 12px; color: #9CA3AF;">© 2025 CFL Hymnal. All rights reserved.</p>
  </div>
</body>
</html>
`;

// Template: Family Invitation (New User)
const getFamilyInvitationNewUser = (data) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
    .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
    .code-box { background: white; border: 2px dashed #667eea; border-radius: 10px; padding: 20px; text-align: center; margin: 20px 0; }
    .code { font-size: 32px; font-weight: bold; color: #667eea; letter-spacing: 3px; font-family: 'Courier New', monospace; }
    .benefits { background: white; border-radius: 10px; padding: 20px; margin: 20px 0; }
    .benefit { padding: 10px 0; display: flex; align-items: center; }
    .checkmark { color: #10B981; font-weight: bold; margin-right: 10px; }
    .button { display: inline-block; background: #667eea; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 20px 0; }
    .store-buttons { display: flex; gap: 10px; justify-content: center; margin: 20px 0; }
    .footer { text-align: center; color: #6B7280; font-size: 14px; margin-top: 30px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>🎉 Welcome to CFL Hymnal!</h1>
    <p style="font-size: 18px; margin: 0;">${data.inviterName} invited you to join ${data.familyName}</p>
  </div>
  
  <div class="content">
    <p>You've been invited to join <strong>${data.familyName}</strong> on CFL Hymnal! Download the app and create your account to get started.</p>
    
    <div class="benefits">
      <h3>What You'll Get:</h3>
      <div class="benefit"><span class="checkmark">✓</span> Access to 600+ hymns</div>
      <div class="benefit"><span class="checkmark">✓</span> Full audio library (organ recordings)</div>
      <div class="benefit"><span class="checkmark">✓</span> Cloud sync across devices</div>
      <div class="benefit"><span class="checkmark">✓</span> Offline downloads</div>
      <div class="benefit"><span class="checkmark">✓</span> Ad-free experience</div>
    </div>
    
    <h3>Get Started:</h3>
    <ol>
      <li><strong>Download</strong> CFL Hymnal from Play Store or App Store</li>
      <li><strong>Sign up</strong> with this email address</li>
      <li><strong>Select</strong> "Join Family Plan" during signup</li>
      <li><strong>Enter</strong> this invitation code:</li>
    </ol>
    
    <div class="code-box">
      <div class="code">${data.invitationCode}</div>
      <p style="margin: 10px 0 0 0; color: #6B7280;">Save this code!</p>
    </div>
    
    <div class="store-buttons">
      <a href="https://play.google.com/store/apps/details?id=com.cfl.hymnal" target="_blank">
        <img src="https://upload.wikimedia.org/wikipedia/commons/7/78/Google_Play_Store_badge_EN.svg" alt="Get it on Google Play" height="60">
      </a>
    </div>
    
    <p style="text-align: center;">
      <a href="${data.deepLink}" class="button">Open App & Get Started</a>
    </p>
    
    <p style="color: #EF4444; text-align: center; font-size: 14px;">⏰ This invitation expires in 7 days</p>
    
    <p style="color: #6B7280; font-size: 14px;">Questions? Reply to this email or contact our support team.</p>
  </div>
  
  <div class="footer">
    <p><strong>CFL Hymnal</strong><br>Songs of Faith & Worship</p>
    <p style="font-size: 12px; color: #9CA3AF;">© 2025 CFL Hymnal. All rights reserved.</p>
  </div>
</body>
</html>
`;

// Template: Email Verification
const getEmailVerification = (data) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
    .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
    .button { display: inline-block; background: #667eea; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 20px 0; }
    .footer { text-align: center; color: #6B7280; font-size: 14px; margin-top: 30px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>✉️ Verify Your Email</h1>
  </div>
  
  <div class="content">
    <p>Thanks for signing up for CFL Hymnal! Please verify your email address to activate your account.</p>
    
    <p style="text-align: center;">
      <a href="${data.deepLink}" class="button">Verify Email Address</a>
    </p>
    
    <p style="color: #6B7280; font-size: 14px;">If the button doesn't work, copy and paste this link into your browser:<br>
    <a href="${data.deepLink}" style="color: #667eea; word-break: break-all;">${data.deepLink}</a></p>
    
    <p style="color: #EF4444; font-size: 14px;">⏰ This link expires in 24 hours</p>
    
    <p style="color: #6B7280; font-size: 14px;">If you didn't create an account, please ignore this email.</p>
  </div>
  
  <div class="footer">
    <p><strong>CFL Hymnal</strong><br>Songs of Faith & Worship</p>
    <p style="font-size: 12px; color: #9CA3AF;">© 2025 CFL Hymnal. All rights reserved.</p>
  </div>
</body>
</html>
`;

// Template: Password Reset
const getPasswordReset = (data) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
    .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
    .button { display: inline-block; background: #667eea; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 20px 0; }
    .footer { text-align: center; color: #6B7280; font-size: 14px; margin-top: 30px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>🔐 Reset Your Password</h1>
  </div>
  
  <div class="content">
    <p>We received a request to reset your password for your CFL Hymnal account.</p>
    
    <p>Click the button below to choose a new password:</p>
    
    <p style="text-align: center;">
      <a href="${data.deepLink}" class="button">Reset Password</a>
    </p>
    
    <p style="color: #6B7280; font-size: 14px;">If the button doesn't work, copy and paste this link into your browser:<br>
    <a href="${data.deepLink}" style="color: #667eea; word-break: break-all;">${data.deepLink}</a></p>
    
    <p style="color: #EF4444; font-size: 14px;">⏰ This link expires in 1 hour</p>
    
    <p style="color: #6B7280; font-size: 14px;"><strong>Didn't request a password reset?</strong><br>
    If you didn't make this request, please ignore this email and your password will remain unchanged.</p>
  </div>
  
  <div class="footer">
    <p><strong>CFL Hymnal</strong><br>Songs of Faith & Worship</p>
    <p style="font-size: 12px; color: #9CA3AF;">© 2025 CFL Hymnal. All rights reserved.</p>
  </div>
</body>
</html>
`;

// Main handler
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { type, to, data } = req.body;

    if (!type || !to || !data) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const template = getEmailTemplate(type, data);
    if (!template) {
      return res.status(400).json({ error: 'Invalid email type' });
    }

    // Send email using Resend
    const { Resend } = require('resend');
    const resend = new Resend(process.env.RESEND_API_KEY);

    console.log(`📧 Sending email to: ${to}`);
    console.log(`Subject: ${template.subject}`);
    
    const emailResult = await resend.emails.send({
      from: 'CFL Hymnal <noreply@cflhymnal.com>',
      to: to,
      subject: template.subject,
      html: template.html,
    });

    if (emailResult.error) {
      console.error('❌ Resend error:', emailResult.error);
      throw new Error(emailResult.error.message || 'Failed to send email');
    }

    console.log('✅ Email sent successfully via Resend. ID:', emailResult.id);

    return res.status(200).json({ 
      success: true,
      message: 'Email sent successfully',
      emailId: emailResult.id
    });
  } catch (error) {
    console.error('❌ Error sending email:', error);
    return res.status(500).json({ error: error.message });
  }
}

