# ✅ Email Verification & Password Reset - Testing Guide

## 🎯 **What We Set Up:**

1. ✅ Email verification deep linking
2. ✅ Password reset deep linking
3. ✅ Beautiful email templates
4. ✅ Reset Password screen in the app

---

## 🧪 **How to Test Email Verification:**

### **Test 1: Sign Up a New User**

1. **In the app**, tap **"Sign Up"**
2. Fill in the form and create an account
3. **Check your email inbox**
4. **Click the verification link** in the email
5. **Expected Result:**
   - Link format: `cflhymnal://verify?token=...&type=email`
   - App should open
   - Show alert: "Email Verified! ✅"
   - Navigate to Login screen

### **Test 2: Manual Deep Link Test (Android)**

```bash
adb shell am start -a android.intent.action.VIEW -d "cflhymnal://verify?token=test123&type=email"
```

**Expected:** App opens and shows verification dialog

---

## 🔐 **How to Test Password Reset:**

### **Test 1: Request Password Reset**

1. **In the app**, go to **Login screen**
2. Tap **"Forgot Password?"** (if you have this button)
   - If not, use Supabase Dashboard → Authentication → Users → User menu → "Send Password Recovery"
3. **Check your email inbox**
4. **Click the reset link** in the email
5. **Expected Result:**
   - Link format: `cflhymnal://reset?token=...&type=recovery`
   - App should open
   - Navigate to Reset Password screen
   - Enter new password
   - Tap "Reset Password"
   - Show success message
   - Navigate to Login screen

### **Test 2: Manual Deep Link Test (Android)**

```bash
adb shell am start -a android.intent.action.VIEW -d "cflhymnal://reset?token=test123&type=recovery"
```

**Expected:** App opens and shows Reset Password screen

---

## 📧 **Email Templates Summary:**

### **Verification Email:**
- **Link:** `cflhymnal://verify?token={{ .TokenHash }}&type=email`
- **Button:** Blue "Confirm Email Address"
- **Plain text link** included for copy/paste

### **Password Reset Email:**
- **Link:** `cflhymnal://reset?token={{ .TokenHash }}&type=recovery`
- **Button:** Blue "Reset Password"
- **Plain text link** included for copy/paste
- **Expires:** 1 hour

---

## 🐛 **Troubleshooting:**

### **Issue: Email link doesn't open the app**

**Possible causes:**
1. App not installed on device
2. Deep link not configured in `app.json`
3. Android app not built with the updated config

**Solutions:**
1. Make sure app is installed
2. Check `app.json` has:
   ```json
   "scheme": "cflhymnal"
   ```
3. Rebuild the app:
   ```bash
   npm start
   # or
   eas build --platform android --profile development
   ```

---

### **Issue: "Invalid token" error**

**Possible causes:**
1. Token expired (verification tokens expire after 24 hours, reset tokens after 1 hour)
2. Token already used
3. Token format incorrect

**Solutions:**
1. Request a new verification/reset email
2. Check console logs for the actual token format
3. In Supabase Dashboard, manually verify user or send new reset email

---

### **Issue: Email goes to spam**

**Solutions:**
1. Check spam folder
2. Add your Supabase sending domain to safe senders
3. For production, configure a custom SMTP server (SendGrid, Mailgun, etc.)

---

### **Issue: User still can't sign in after verification**

**Solution:**
Run this in Supabase SQL Editor:
```sql
-- Manually verify user
UPDATE auth.users 
SET email_confirmed_at = NOW()
WHERE email = 'user@example.com';
```

---

## ✅ **Success Criteria:**

- [ ] Email verification link opens the app
- [ ] Shows "Email Verified! ✅" message
- [ ] User can sign in after verification
- [ ] Password reset link opens the app
- [ ] Shows Reset Password screen
- [ ] User can enter new password
- [ ] Password is successfully updated
- [ ] User can sign in with new password

---

## 🎨 **Email Template Customization:**

You can customize the email templates in Supabase Dashboard:

**Location:** Authentication → Email Templates

**What to customize:**
- Colors (currently using #4F46E5 - Indigo)
- Logo (add your app logo)
- Footer text
- Company name
- Support email

**Example with logo:**
```html
<img src="https://yourdomain.com/logo.png" alt="CFL Hymnal" style="width: 120px; margin-bottom: 20px;">
```

---

## 📝 **Production Checklist:**

Before going live:

- [ ] Update email templates with production branding
- [ ] Add company logo to emails
- [ ] Set up custom SMTP (SendGrid/Mailgun) for better deliverability
- [ ] Test on both Android and iOS
- [ ] Test deep links on physical devices
- [ ] Update Site URL in Supabase to production domain
- [ ] Add production redirect URLs
- [ ] Test with real email addresses
- [ ] Verify emails don't go to spam

---

**Last Updated:** January 10, 2025



