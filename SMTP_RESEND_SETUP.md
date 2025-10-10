# 📧 SMTP & Resend Email Setup - Complete Documentation

#IMPORTANT FOR ME

**Last Updated:** October 10, 2025  
**Status:** ✅ Configured and Working

---

## 📋 Overview

This document covers the complete email infrastructure setup for CFL Hymnal using **Resend** as the SMTP provider.

**Why Resend?**
- ✅ 3,000 emails/month free tier
- ✅ 100 emails/day limit
- ✅ Better deliverability than Supabase default
- ✅ Professional sender email (`send@cflhymnal.com`)
- ✅ Email analytics and tracking
- ✅ Modern API and dashboard

---

## 🔑 Resend Account Details

### **Account Information:**
- **Email:** (Your signup email)
- **Dashboard:** https://resend.com/emails
- **API Keys:** https://resend.com/api-keys
- **Domains:** https://resend.com/domains

### **API Key:**
```
API Key: re_bfDF6hNN_8QkjzY6rkfx2NkPabKJMvDSj
Name: CFL Hymnal - Supabase
Permission: Sending access
Created: October 10, 2025
```

⚠️ **Security:** Keep this API key secure! It's used in Supabase SMTP settings.

---

## 🌐 DNS Configuration (Cloudflare)

### **Domain:** `cflhymnal.com`
**Verified:** ✅ Yes (October 10, 2025)

### **DNS Records Added:**

| Type | Name | Content | TTL | Proxy Status |
|------|------|---------|-----|--------------|
| **MX** | `send` | `feedback-smtp.eu-west-1.amazonses.com` | Auto | ☁️ OFF (DNS only) |
| **TXT** (SPF) | `send` | `v=spf1 include:amazonses.com ~all` | Auto | ☁️ OFF (DNS only) |
| **TXT** (DKIM) | `resend._domainkey` | `p=MIGfMA0GCSqGSIb3DQEB...` (long key) | Auto | ☁️ OFF (DNS only) |
| **TXT** (DMARC) | `_dmarc` | `v=DMARC1; p=none;` | Auto | ☁️ OFF (DNS only) |

**Priority:** 10 (for MX record)

### **Important Notes:**
- ⚠️ **Proxy Status MUST be OFF** (gray cloud, not orange) for all email-related records
- DNS propagation takes 5-10 minutes
- Verify in Resend dashboard after adding records

---

## ⚙️ Supabase SMTP Configuration

### **Location:**
Supabase Dashboard → Project Settings → Auth → SMTP Settings

### **Settings:**

```
✅ Enable Custom SMTP: ON

SMTP Host:     smtp.resend.com
SMTP Port:     465
SMTP User:     resend
SMTP Password: re_bfDF6hNN_8QkjzY6rkfx2NkPabKJMvDSj
Sender Email:  send@cflhymnal.com
Sender Name:   CFL Hymnal
```

### **Alternative (For Testing Without DNS):**
```
Sender Email:  onboarding@resend.dev
```
This works immediately without DNS verification.

---

## 📧 Email Types Configured

### **1. Email Verification**
- **Trigger:** New user signup
- **Sender:** `CFL Hymnal <send@cflhymnal.com>`
- **Subject:** "Verify your CFL Hymnal email address ✉️"
- **Template:** `admin-panel/email-templates/email-verification.html`
- **Contains:** Verification link with deep link support

### **2. Password Reset**
- **Trigger:** User requests password reset
- **Sender:** `CFL Hymnal <send@cflhymnal.com>`
- **Subject:** "Reset your CFL Hymnal password 🔐"
- **Template:** `admin-panel/email-templates/password-reset-email.html`
- **Contains:** Password reset link (expires in 1 hour)

### **3. Magic Link (Optional)**
- **Trigger:** Passwordless sign-in
- **Sender:** `CFL Hymnal <send@cflhymnal.com>`
- **Subject:** "Your CFL Hymnal sign-in link"
- **Note:** Uses Supabase default template

### **4. Family Invitations**
- **Trigger:** Family admin invites member
- **Sender:** `CFL Hymnal <send@cflhymnal.com>`
- **Subject:** "You're invited to join [Family Name] on CFL Hymnal! 🎉"
- **Template:** Generated in `admin-panel/pages/api/send-email.js`
- **Contains:** Invitation code (CFL-XXXXXX) and deep link

---

## 📊 Email Limits & Quotas

### **Free Tier (Current):**
- **Monthly:** 3,000 emails
- **Daily:** 100 emails
- **Rate Limit:** Generous (not published)

### **Monitoring:**
- **Dashboard:** https://resend.com/emails
- **View:** All sent emails, delivery status, opens, clicks
- **Alerts:** Email when approaching limits

### **Upgrade Path:**
- **Pro Plan:** $20/month for 50,000 emails
- **Business Plan:** $80/month for 200,000 emails

---

## 🧪 Testing Email Delivery

### **Test 1: Send Magic Link from Supabase**

1. **Go to:** Supabase Dashboard → Authentication → Users
2. **Click** on any user
3. **Click** "..." menu → "Send Magic Link"
4. **Check email inbox** (including spam)

**Expected:**
- ✅ Email from `CFL Hymnal <send@cflhymnal.com>`
- ✅ Arrives within 1-2 seconds
- ✅ Visible in Resend dashboard

---

### **Test 2: Signup Verification Email**

1. **In app:** Sign up with a new email
2. **Complete signup**
3. **Check email inbox**

**Expected:**
- ✅ Verification email from `send@cflhymnal.com`
- ✅ Professional branded template
- ✅ Clickable verification link
- ✅ Deep link works (if app installed)

---

### **Test 3: Password Reset Email**

1. **In app:** Login screen → "Forgot Password?"
2. **Enter email**
3. **Check email inbox**

**Expected:**
- ✅ Password reset email from `send@cflhymnal.com`
- ✅ Reset link works
- ✅ Expires after 1 hour

---

### **Test 4: Family Invitation Email**

1. **In app:** Settings → Family Plan → Invite Member
2. **Enter email**
3. **Check invitee's inbox**

**Expected:**
- ✅ Invitation email from `send@cflhymnal.com`
- ✅ Contains CFL-XXXXXX code
- ✅ Deep link works
- ✅ Template shows family name

---

## 🔍 Troubleshooting

### **Issue: Emails Not Arriving**

**1. Check Resend Dashboard:**
- Go to https://resend.com/emails
- Look for the email
- Check status (delivered/failed/bounced)

**2. Check Spam Folder:**
- Gmail, Outlook, etc. may filter emails
- Mark as "Not Spam" to train filters

**3. Verify DNS Records:**
- Go to https://resend.com/domains
- Check if domain shows ✅ Verified
- Re-verify if needed

**4. Check Supabase SMTP Settings:**
- Ensure "Enable Custom SMTP" is ON
- Verify API key is correct
- Test with Resend default sender: `onboarding@resend.dev`

---

### **Issue: "Domain Not Verified"**

**Solution:**
1. Go to Cloudflare DNS
2. Verify all 4 records are added
3. Ensure **Proxy is OFF** (gray cloud)
4. Wait 5-10 minutes
5. Click "Verify" in Resend dashboard

---

### **Issue: Rate Limit Exceeded**

**Solution:**
- Check Resend dashboard for quota usage
- Free tier: 100 emails/day, 3,000/month
- Upgrade to Pro if needed
- Contact Resend support for increase

---

### **Issue: Emails Going to Spam**

**Solution:**
1. **Verify SPF/DKIM/DMARC** are set up correctly
2. **Warm up domain** by sending emails gradually
3. **Avoid spam triggers** in email content:
   - Don't use ALL CAPS
   - Avoid excessive exclamation marks!!!
   - Include unsubscribe link
4. **Ask users to whitelist** `send@cflhymnal.com`

---

## 🔒 Security Best Practices

### **API Key Security:**
- ✅ Store in environment variables (Vercel, Supabase)
- ✅ Never commit to Git
- ✅ Rotate periodically (every 90 days)
- ✅ Use different keys for dev/staging/production

### **Email Content Security:**
- ✅ Use HTTPS links only
- ✅ Include unsubscribe link (for marketing emails)
- ✅ Display sender address clearly
- ✅ Add privacy policy link

### **DMARC Policy:**
Current: `p=none` (monitoring only)

**Future:** Consider upgrading to:
- `p=quarantine` (soft fail - sends to spam)
- `p=reject` (hard fail - blocks email)

---

## 📈 Email Analytics

### **Available Metrics in Resend:**
- ✅ Sent emails count
- ✅ Delivery status (delivered/failed/bounced)
- ✅ Open rate (if tracking enabled)
- ✅ Click rate (if tracking enabled)
- ✅ Bounce rate
- ✅ Complaint rate

### **How to Access:**
1. Go to https://resend.com/emails
2. Click on any email
3. View detailed analytics

---

## 🚀 Production Checklist

Before going live:

- [✅] DNS records verified in Resend
- [✅] SMTP configured in Supabase
- [✅] All 4 email types tested
- [✅] Emails arrive in inbox (not spam)
- [ ] Email templates updated with branding
- [ ] Unsubscribe link added (if needed)
- [ ] Privacy policy link added
- [ ] DMARC policy reviewed
- [ ] Rate limits understood
- [ ] Monitoring alerts set up

---

## 📞 Support & Resources

### **Resend Support:**
- **Documentation:** https://resend.com/docs
- **Status Page:** https://status.resend.com
- **Support Email:** support@resend.com
- **Discord:** https://resend.com/discord

### **DNS Help:**
- **Cloudflare Docs:** https://developers.cloudflare.com/dns
- **DNS Propagation Check:** https://dnschecker.org

### **Email Deliverability Tools:**
- **Mail Tester:** https://www.mail-tester.com
- **MX Toolbox:** https://mxtoolbox.com

---

## 📝 Change Log

| Date | Change | By |
|------|--------|-----|
| Oct 10, 2025 | Initial setup - Resend account created | System |
| Oct 10, 2025 | DNS records added in Cloudflare | Admin |
| Oct 10, 2025 | Domain verified in Resend | System |
| Oct 10, 2025 | Supabase SMTP configured | Admin |
| Oct 10, 2025 | All email types tested successfully | Admin |

---

## 🎯 Quick Reference

### **Resend Dashboard:**
```
https://resend.com/emails
```

### **Supabase SMTP Settings:**
```
Dashboard → Settings → Auth → SMTP Settings
```

### **Current Sender Email:**
```
send@cflhymnal.com
```

### **DNS Records Location:**
```
Cloudflare → cflhymnal.com → DNS
```

### **API Key (Secure!):**
```
re_bfDF6hNN_8QkjzY6rkfx2NkPabKJMvDSj
```

---

## ✅ Summary

**Status:** ✅ Fully Configured and Operational

**Email Infrastructure:**
- ✅ Resend account active
- ✅ Custom domain verified (`send@cflhymnal.com`)
- ✅ DNS properly configured
- ✅ Supabase SMTP connected
- ✅ All email types working
- ✅ 3,000 emails/month available

**Next Steps:**
1. Monitor email delivery in Resend dashboard
2. Track usage to ensure within free tier limits
3. Update email templates with final branding
4. Consider Pro plan upgrade when approaching limits

---

**Documentation Complete!** 🎉

For questions or issues, refer to the Troubleshooting section or contact Resend support.

