/**
 * Test script to verify Resend email sending
 * Run: node test-resend.js
 * 
 * Make sure to set RESEND_API_KEY in your environment:
 * - Windows PowerShell: $env:RESEND_API_KEY="re_xxxxx"
 * - Windows CMD: set RESEND_API_KEY=re_xxxxx
 * - Mac/Linux: export RESEND_API_KEY="re_xxxxx"
 */

const { Resend } = require('resend');

const testEmail = async () => {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    console.error('❌ RESEND_API_KEY environment variable not set!');
    console.log('Set it with:');
    console.log('  PowerShell: $env:RESEND_API_KEY="re_xxxxx"');
    console.log('  CMD: set RESEND_API_KEY=re_xxxxx');
    console.log('  Mac/Linux: export RESEND_API_KEY="re_xxxxx"');
    process.exit(1);
  }

  console.log('🔑 API Key found (starts with):', apiKey.substring(0, 8) + '...');

  const resend = new Resend(apiKey);

  try {
    console.log('📧 Sending test email...');
    
    const result = await resend.emails.send({
      from: 'CFL Hymnal <noreply@app.cflhymnal.com>',
      to: 'innocentcofie@gmail.com', // Test recipient
      subject: '🧪 Test Email from CFL Hymnal',
      html: `
        <h1>Test Email</h1>
        <p>This is a test email from CFL Hymnal to verify Resend is working.</p>
        <p>If you received this, email sending is working! ✅</p>
      `,
    });

    if (result.error) {
      console.error('❌ Resend returned an error:', result.error);
      console.error('Error details:', JSON.stringify(result.error, null, 2));
      process.exit(1);
    }

    console.log('✅ Email sent successfully!');
    console.log('Email ID:', result.id);
    console.log('Check innocentcofie@gmail.com inbox (including spam folder)');
  } catch (error) {
    console.error('❌ Failed to send email:', error.message);
    console.error('Error details:', error);
    process.exit(1);
  }
};

testEmail();



