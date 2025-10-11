# 📧 SMTP Quick Start - 5 Minutes Setup

## 🎯 **Fastest Way: Gmail (For Testing)**

### **Step 1: Get Gmail App Password (2 minutes)**

1. Go to: https://myaccount.google.com/apppasswords
2. If you see "2-Step Verification is not turned on":
   - Turn it on first: https://myaccount.google.com/signinoptions/two-step-verification
   - Then come back to App Passwords
3. Click **"Select app"** → Choose **"Mail"**
4. Click **"Select device"** → Choose **"Other"** → Type: **"CFL Hymnal"**
5. Click **"Generate"**
6. **Copy the 16-character password** (looks like: `abcd efgh ijkl mnop`)
7. ⚠️ **Remove the spaces** when copying: `abcdefghijklmnop`

---

### **Step 2: Configure in Supabase (2 minutes)**

1. Open **Supabase Dashboard**: https://supabase.com/dashboard
2. Select your **CFL Hymnal project**
3. Click **⚙️ Project Settings** (bottom left)
4. Click **Auth** in the left menu
5. Scroll down to **"SMTP Settings"**
6. Toggle **"Enable Custom SMTP"** to **ON**

---

### **Step 3: Fill in the Form**

Copy and paste these values:

```
┌────────────────────────────────────────────────┐
│ Sender Email                                   │
│ your-email@gmail.com                          │  ← Your Gmail address
└────────────────────────────────────────────────┘

┌────────────────────────────────────────────────┐
│ Sender Name                                    │
│ CFL Hymnal                                    │
└────────────────────────────────────────────────┘

┌────────────────────────────────────────────────┐
│ SMTP Host                                      │
│ smtp.gmail.com                                │  ← Copy exactly
└────────────────────────────────────────────────┘

┌────────────────────────────────────────────────┐
│ Port Number                                    │
│ 587                                           │  ← Copy exactly
└────────────────────────────────────────────────┘

┌────────────────────────────────────────────────┐
│ Username                                       │
│ your-email@gmail.com                          │  ← Your Gmail address again
└────────────────────────────────────────────────┘

┌────────────────────────────────────────────────┐
│ Password                                       │
│ abcdefghijklmnop                              │  ← Your 16-char app password (no spaces!)
└────────────────────────────────────────────────┘

┌────────────────────────────────────────────────┐
│ Minimum Interval (seconds)                     │
│ 60                                            │
└────────────────────────────────────────────────┘
```

---

### **Step 4: Save & Test**

1. Click **"Save"** at the bottom
2. Test it:
   - Open your app
   - Sign up a new user
   - Check email inbox (wait 1-2 minutes)
   - You should receive a coral red verification email!

---

## ✅ **That's It!**

Your SMTP is configured. Emails will now send automatically when:
- Users sign up (verification email)
- Users reset password (reset email)
- Family invites are sent (invitation email)

---

## 🐛 **Not Working?**

### **Problem: "Authentication failed"**
- ✅ Make sure you used **App Password**, not your regular Gmail password
- ✅ Remove spaces from the 16-character password
- ✅ Make sure 2FA is enabled on your Google account

### **Problem: "Email not received"**
- ✅ Check spam/junk folder
- ✅ Wait 2-3 minutes (sometimes delayed)
- ✅ Make sure sender email is your Gmail address

### **Problem: "Can't create App Password"**
- ✅ Enable 2-Step Verification first
- ✅ Use a regular Google account (not workspace/business)
- ✅ Try this direct link: https://myaccount.google.com/apppasswords

---

## 🚀 **For Production (Later)**

When you're ready to launch, switch to **SendGrid** for better deliverability:

1. Sign up: https://signup.sendgrid.com/
2. Get free 100 emails/day
3. Better spam score
4. Email analytics

Full guide: See `SMTP_SETUP_GUIDE.md`

---

## 📱 **Visual Guide**

```
Gmail Account
  └─ Security
      └─ 2-Step Verification (enable this first)
      └─ App passwords
          └─ Generate password
              └─ Copy: abcd efgh ijkl mnop
                  └─ Use: abcdefghijklmnop (no spaces!)

Supabase Dashboard
  └─ Your Project
      └─ ⚙️ Settings
          └─ 🔐 Auth
              └─ SMTP Settings
                  └─ Enable Custom SMTP ✓
                      └─ Fill in the form
                          └─ Save
```

---

**You're done! 🎉 Go test your emails now!**

---

**Last Updated:** January 10, 2025



