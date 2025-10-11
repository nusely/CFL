# 📧 SMTP Setup Guide for CFL Hymnal

## 🎯 **What is SMTP?**

SMTP (Simple Mail Transfer Protocol) is how your app sends emails. You need to configure it so Supabase can send:
- Email verification emails
- Password reset emails
- Family invitation emails

---

## 🚀 **Quick Setup: Choose Your Provider**

### **Option 1: Gmail (Easiest for Testing)** ⭐ Recommended for Development
### **Option 2: SendGrid (Best for Production)** ⭐ Recommended for Production
### **Option 3: Mailgun**
### **Option 4: AWS SES**
### **Option 5: Resend**

---

## 📝 **Option 1: Gmail SMTP (Quick Testing)**

### **Step 1: Enable App Passwords**

1. Go to your **Google Account**: https://myaccount.google.com/
2. Click **Security** in the left menu
3. Enable **2-Step Verification** (if not already enabled)
4. After enabling 2FA, go back to **Security**
5. Scroll down to **App passwords**
6. Click **App passwords** 
7. Select:
   - **App:** Mail
   - **Device:** Other (Custom name) → Type "CFL Hymnal"
8. Click **Generate**
9. **Copy the 16-character password** (`koda sylh zxsz rusa`)

### **Step 2: Configure in Supabase**

1. Go to **Supabase Dashboard**
2. Click **Project Settings** (gear icon)
3. Click **Auth** in the left menu
4. Scroll down to **SMTP Settings**
5. Click **Enable Custom SMTP**
6. Enter the following:

```
Sender email: your-email@gmail.com
Sender name: CFL Hymnal

SMTP Host: smtp.gmail.com
Port: 587
Username: your-email@gmail.com
Password: [paste the 16-character app password]

Minimum interval: 60 (seconds between emails to same address)
```

7. Click **Save**

### **Step 3: Test It**

1. Sign up a new user in your app
2. Check the email inbox (might take 1-2 minutes)
3. Should receive verification email with coral red design

---

## 🏆 **Option 2: SendGrid (Production Ready)**

### **Why SendGrid?**
- ✅ Free tier: 100 emails/day
- ✅ Better deliverability than Gmail
- ✅ Email analytics
- ✅ Professional sending

### **Step 1: Create SendGrid Account**

1. Go to: https://signup.sendgrid.com/
2. Sign up for a **free account**
3. Complete email verification
4. Complete **Sender Authentication** (required)
   - Dashboard → Settings → Sender Authentication
   - Follow "Verify a Single Sender" flow
   - Use your business email

### **Step 2: Create API Key**

1. Go to **Settings** → **API Keys**
2. Click **Create API Key**
3. Name: `CFL Hymnal SMTP`
4. Permissions: **Full Access** (or "Restricted" with Mail Send permission)
5. Click **Create & View**
6. **Copy the API Key** (starts with `SG.`)
   - ⚠️ Save it somewhere safe - you won't see it again!

### **Step 3: Configure in Supabase**

1. Go to **Supabase Dashboard**
2. Click **Project Settings** → **Auth**
3. Scroll to **SMTP Settings**
4. Click **Enable Custom SMTP**
5. Enter:

```
Sender email: your-verified-email@yourdomain.com
Sender name: CFL Hymnal

SMTP Host: smtp.sendgrid.net
Port: 587
Username: apikey
Password: [paste your SendGrid API key starting with SG.]

Minimum interval: 60
```

6. Click **Save**

### **Step 4: Test & Monitor**

1. Send test email
2. Check SendGrid Dashboard → Activity
3. View email delivery stats

---

## 📨 **Option 3: Mailgun**

### **Setup:**

1. Sign up: https://signup.mailgun.com/
2. Verify domain (or use sandbox for testing)
3. Get SMTP credentials from **Sending** → **Domain Settings**

### **Supabase Config:**

```
SMTP Host: smtp.mailgun.org
Port: 587
Username: postmaster@your-domain.mailgun.org
Password: [your Mailgun SMTP password]
```

---

## 📧 **Option 4: Resend (Modern & Simple)**

### **Setup:**

1. Sign up: https://resend.com/
2. Free tier: 100 emails/day
3. Create API Key
4. Add verified sender email

### **Supabase Config:**

```
SMTP Host: smtp.resend.com
Port: 587
Username: resend
Password: [your Resend API key]
```

---

## 🔧 **Supabase Dashboard Setup (Visual Guide)**

### **Navigate to SMTP Settings:**

```
Supabase Dashboard
  └─ Your Project
      └─ ⚙️ Project Settings
          └─ 🔐 Auth
              └─ Scroll down to "SMTP Settings"
                  └─ Toggle "Enable Custom SMTP" to ON
```

### **Configuration Fields:**

```yaml
┌─────────────────────────────────────────────┐
│  SMTP Settings                              │
├─────────────────────────────────────────────┤
│                                             │
│  Sender Email: *                            │
│  ┌───────────────────────────────────────┐ │
│  │ noreply@cflhymnal.com                 │ │
│  └───────────────────────────────────────┘ │
│                                             │
│  Sender Name: *                             │
│  ┌───────────────────────────────────────┐ │
│  │ CFL Hymnal                            │ │
│  └───────────────────────────────────────┘ │
│                                             │
│  SMTP Host: *                               │
│  ┌───────────────────────────────────────┐ │
│  │ smtp.sendgrid.net                     │ │
│  └───────────────────────────────────────┘ │
│                                             │
│  Port: *                                    │
│  ┌───────────────────────────────────────┐ │
│  │ 587                                   │ │
│  └───────────────────────────────────────┘ │
│                                             │
│  Username: *                                │
│  ┌───────────────────────────────────────┐ │
│  │ apikey                                │ │
│  └───────────────────────────────────────┘ │
│                                             │
│  Password: *                                │
│  ┌───────────────────────────────────────┐ │
│  │ SG.xxxxxxxxxxxxxxxxxxxxxxxxxxxx       │ │
│  └───────────────────────────────────────┘ │
│                                             │
│  Minimum Interval (seconds):                │
│  ┌───────────────────────────────────────┐ │
│  │ 60                                    │ │
│  └───────────────────────────────────────┘ │
│                                             │
│         [ Cancel ]    [ Save ]              │
└─────────────────────────────────────────────┘
```

---

## 🧪 **Testing Your SMTP Setup**

### **Method 1: Sign Up a New User**

```bash
1. Open your app
2. Click "Sign Up"
3. Fill in the form
4. Submit
5. Check email inbox (wait 1-2 minutes)
6. Should receive coral red verification email
```

### **Method 2: Send Password Recovery**

```bash
1. Supabase Dashboard → Authentication → Users
2. Find an existing user
3. Click ⋮ menu → "Send Password Recovery"
4. Check email inbox
5. Should receive coral red password reset email
```

### **Method 3: Test via Supabase CLI**

```bash
# Send a test email
supabase db rpc send_email --args '{"to":"your-email@example.com"}'
```

---

## 🐛 **Troubleshooting**

### **❌ Error: "SMTP connection failed"**

**Possible Causes:**
- Wrong SMTP host or port
- Invalid credentials
- Firewall blocking port 587

**Solutions:**
1. Double-check host and port
2. Verify credentials are correct
3. Try port 465 (SSL) instead of 587 (TLS)
4. Check if your network blocks SMTP

---

### **❌ Emails Not Arriving**

**Check:**
1. ✅ Spam/Junk folder
2. ✅ Sender email is verified
3. ✅ SMTP credentials are correct
4. ✅ Wait 2-3 minutes (sometimes delayed)
5. ✅ Check Supabase logs: Dashboard → Logs → Auth

**SendGrid Specific:**
- Check Activity Feed in SendGrid Dashboard
- Verify sender email in SendGrid settings

---

### **❌ Error: "Authentication failed"**

**Gmail:**
- Make sure you used App Password, NOT your regular password
- App Password should be 16 characters without spaces
- 2FA must be enabled

**SendGrid:**
- API Key should start with `SG.`
- Username should be exactly `apikey` (lowercase)
- API Key needs "Mail Send" permission

---

### **❌ Emails Go to Spam**

**Solutions:**

1. **Verify Sender Domain** (Production)
   - Add SPF record to DNS
   - Add DKIM record to DNS
   - Add DMARC record to DNS

2. **Use Professional Email**
   - ❌ Don't use: `noreply@gmail.com`
   - ✅ Use: `noreply@yourdomain.com`

3. **Warm Up Your Sending Domain**
   - Start with small volume
   - Gradually increase over weeks

4. **Improve Email Content**
   - Avoid spam trigger words
   - Include unsubscribe link
   - Use proper HTML formatting ✅ (we already have this)

---

## 📊 **SMTP Providers Comparison**

| Provider | Free Tier | Best For | Deliverability | Setup Difficulty |
|----------|-----------|----------|----------------|------------------|
| **Gmail** | Unlimited | Testing | ⭐⭐⭐ | ⭐ Easy |
| **SendGrid** | 100/day | Production | ⭐⭐⭐⭐⭐ | ⭐⭐ Medium |
| **Mailgun** | 100/day | Production | ⭐⭐⭐⭐ | ⭐⭐⭐ Medium |
| **Resend** | 100/day | Modern Apps | ⭐⭐⭐⭐ | ⭐ Easy |
| **AWS SES** | 62,000/month | Enterprise | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ Hard |

---

## 🎯 **Recommended Setup**

### **For Development/Testing:**
- Use **Gmail** with App Password
- Quick setup, no cost
- Perfect for testing email templates

### **For Production:**
- Use **SendGrid** (best deliverability + analytics)
- Or **Resend** (modern, simple API)
- Verify your domain
- Set up SPF/DKIM records

---

## ✅ **Quick Checklist**

- [ ] Choose SMTP provider
- [ ] Create account and get credentials
- [ ] Configure SMTP in Supabase Dashboard
- [ ] Save settings
- [ ] Test with sign-up email
- [ ] Test with password reset email
- [ ] Check spam folder
- [ ] Verify emails arrive with coral red design
- [ ] Monitor delivery in provider dashboard

---

## 🎉 **All Done!**

Your SMTP is now configured and your beautiful coral red emails will be sent successfully!

### **What Happens Next:**

1. ✅ Users sign up → Receive verification email
2. ✅ Users forget password → Receive reset email
3. ✅ Family invites sent → Receive invitation email
4. ✅ All emails have your coral red branding
5. ✅ Deep links work perfectly

---

## 📚 **Additional Resources**

- **Gmail App Passwords:** https://support.google.com/accounts/answer/185833
- **SendGrid Docs:** https://docs.sendgrid.com/
- **Supabase SMTP Guide:** https://supabase.com/docs/guides/auth/auth-smtp
- **Email Deliverability Guide:** https://sendgrid.com/blog/email-deliverability-guide/

---

**Need Help?** Check the troubleshooting section above or contact support.

**Last Updated:** January 10, 2025



