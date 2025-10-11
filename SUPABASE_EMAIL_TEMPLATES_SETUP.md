# 📧 Supabase Email Templates Setup Guide

## 🎯 **Quick Setup Instructions**

Follow these steps to configure your email templates in Supabase Dashboard.

---

## 📝 **Step 1: Email Verification Template**

1. Go to **Supabase Dashboard** → **Authentication** → **Email Templates**
2. Click **"Confirm signup"**
3. Copy the **entire content** from: `admin-panel/email-templates/email-verification.html`
4. Paste it into the template editor
5. Click **"Save"**

### **Key Features:**
- ✅ Deep link: `cflhymnal://verify?token={{ .TokenHash }}&type=email`
- ✅ Beautiful gradient header
- ✅ Welcome message with benefits
- ✅ Copy/paste link option
- ✅ Mobile responsive

---

## 🔐 **Step 2: Password Reset Template**

1. Still in **Email Templates**, click **"Reset Password"**
2. Copy the **entire content** from: `admin-panel/email-templates/password-reset-email.html`
3. Paste it into the template editor
4. Click **"Save"**

### **Key Features:**
- ✅ Deep link: `cflhymnal://reset?token={{ .TokenHash }}&type=recovery`
- ✅ Security tips section
- ✅ 1-hour expiry notice
- ✅ Copy/paste link option
- ✅ Warning for unauthorized requests

---

## 🎨 **Template Customization (Optional)**

You can customize these templates further:

### **Brand Colors:**
- **Primary:** `#4F46E5` (Indigo) - used in headers
- **Success:** `#10B981` (Green) - used in verification button
- **Warning:** `#f6ad55` (Orange) - used in warning boxes

### **Add Your Logo:**
```html
<!-- Add after opening <div class="header"> -->
<img src="https://yourdomain.com/logo.png" alt="CFL Hymnal" style="width: 120px; margin-bottom: 20px;">
```

### **Update Support Email:**
Replace `support@cflhymnal.com` with your actual support email throughout the templates.

### **Update Website Links:**
Replace `https://cflhymnal.com` with your actual website URL in the footer.

---

## 🧪 **Testing Your Templates**

### **Test Email Verification:**

1. **Sign up a new user** in your app
2. **Check the email** - should receive verification email
3. **Click the button** or link - should open app with deep link
4. **Expected:** App opens and shows "Email Verified! ✅"

### **Test Password Reset:**

1. In **Supabase Dashboard** → Authentication → Users
2. Find a user → Click **⋮** menu → **"Send Password Recovery"**
3. **Check the email** - should receive reset email
4. **Click the button** or link - should open app
5. **Expected:** App opens to Reset Password screen

### **Test Deep Links Manually (Android):**

```bash
# Test verification
adb shell am start -a android.intent.action.VIEW -d "cflhymnal://verify?token=test123&type=email"

# Test password reset
adb shell am start -a android.intent.action.VIEW -d "cflhymnal://reset?token=test456&type=recovery"
```

---

## 📱 **Important Deep Link Configuration**

Make sure your `app.json` has:

```json
{
  "expo": {
    "scheme": "cflhymnal",
    "android": {
      "intentFilters": [
        {
          "action": "VIEW",
          "autoVerify": true,
          "data": [
            {
              "scheme": "cflhymnal",
              "host": "*"
            }
          ],
          "category": ["BROWSABLE", "DEFAULT"]
        }
      ]
    }
  }
}
```

---

## 🚨 **Troubleshooting**

### **Email links don't open the app:**

1. Make sure app is installed on device
2. Rebuild app after adding deep link config:
   ```bash
   npm start
   # or
   eas build --platform android --profile development
   ```
3. Test with manual deep link command first

### **"Invalid token" error:**

1. Token may have expired (verify: 24h, reset: 1h)
2. Request a new email
3. Check console logs for actual token value

### **Emails go to spam:**

1. Check spam folder
2. Add Supabase sending domain to safe senders
3. For production, configure custom SMTP server

### **Email not received:**

1. Check email address is correct
2. Check Supabase logs: Dashboard → Logs → Auth
3. Verify SMTP settings in Supabase Dashboard

---

## ✅ **Success Checklist**

- [ ] Email verification template copied to Supabase
- [ ] Password reset template copied to Supabase
- [ ] Templates saved successfully
- [ ] Deep link configuration in `app.json`
- [ ] App rebuilt with new config
- [ ] Test verification email works
- [ ] Test password reset email works
- [ ] Links open the app correctly
- [ ] Support email updated (optional)
- [ ] Logo added (optional)
- [ ] Brand colors customized (optional)

---

## 📚 **Related Documentation**

- **Testing Guide:** `EMAIL_VERIFICATION_TEST_GUIDE.md`
- **Deep Link Service:** `src/services/DeepLinkService.js`
- **Reset Password Screen:** `src/screens/ResetPasswordScreen.js`

---

## 🎉 **You're All Set!**

Your email templates are now configured with beautiful designs and proper deep linking. Users will receive professional-looking emails that seamlessly open your app.

**Questions?** Check the testing guide or contact support.

---

**Last Updated:** January 10, 2025



