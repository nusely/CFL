# 📧 Email Verification Setup Guide

## 🎯 **The Problem:**

When users sign up, Supabase sends a verification email with a link like:
```
https://...supabase.co/auth/v1/verify?token=...&redirect_to=http://localhost:3000
```

This redirects to `localhost:3000` which doesn't work for a mobile app.

---

## ✅ **The Solution:**

Configure Supabase to use deep links that open your app instead.

---

## 📋 **Setup Steps:**

### **Step 1: Configure Redirect URLs in Supabase**

1. Go to **Supabase Dashboard** → Your Project
2. Click **Authentication** → **URL Configuration**
3. Under **"Redirect URLs"**, add these:
   ```
   cflhymnal://verify
   cflhymnal://reset
   cflhymnal://invite
   http://localhost:19006
   http://localhost:19000
   exp://localhost:19000
   ```
4. Click **"Save"**

---

### **Step 2: Update Site URL**

In the same **URL Configuration** page:

1. Set **"Site URL"** to:
   ```
   cflhymnal://
   ```
2. Click **"Save"**

---

### **Step 3: Update Email Templates**

1. Go to **Authentication** → **Email Templates**
2. Click **"Confirm signup"**
3. Find the confirmation button/link in the template
4. Change the `href` attribute:

**From:**
```html
<a href="{{ .ConfirmationURL }}">Confirm your email</a>
```

**To:**
```html
<a href="cflhymnal://verify?token={{ .TokenHash }}&type=email">Confirm your email</a>
```

5. Click **"Save"**

---

### **Step 4: (Optional) Password Reset Template**

1. Click **"Reset Password"** template
2. Update the reset link:

**From:**
```html
<a href="{{ .ConfirmationURL }}">Reset Password</a>
```

**To:**
```html
<a href="cflhymnal://reset?token={{ .TokenHash }}&type=recovery">Reset Password</a>
```

3. Click **"Save"**

---

## 🧪 **Testing:**

1. **Reload the app** (press `r`)
2. **Sign up** with a new email
3. **Check your email**
4. **Click the verification link**
5. **It should open the app** and show "Email Verified! ✅"

---

## 🔧 **Manual Verification (Workaround):**

If you need to verify an email manually while testing:

1. Go to **Supabase Dashboard** → **Authentication** → **Users**
2. Find the user
3. Click the **3-dot menu** → **"Confirm email"**
4. The user can now sign in without verification

---

## 🐛 **Troubleshooting:**

### **Issue: Link still goes to localhost**

**Solution:** Make sure you saved the email template changes and clicked "Save" at the bottom.

### **Issue: App doesn't open from email**

**Solution:** 
- Make sure the app is installed on your device
- Try manually testing the deep link:
  ```bash
  adb shell am start -a android.intent.action.VIEW -d "cflhymnal://verify?token=test"
  ```
- Check that `DeepLinkHandler` is properly initialized in `AppNavigator.js`

### **Issue: "Invalid token" error**

**Solution:**
- Verification links expire after a certain time
- Request a new verification email from the login screen
- Or manually verify the user in Supabase Dashboard

---

## 📝 **Alternative: Web Redirect Page**

If you want a more robust solution, create a web page that:
1. Receives the verification link
2. Extracts the token
3. Redirects to the app's deep link

**Example:** `https://yourwebsite.com/verify?token=...` → `cflhymnal://verify?token=...`

This ensures it works even if the user's device doesn't have the app installed.

---

## ✅ **Quick Test Command:**

Test if your app handles verification links:

```bash
# Android
adb shell am start -a android.intent.action.VIEW -d "cflhymnal://verify?token=test123&type=email"

# iOS (in Simulator)
xcrun simctl openurl booted "cflhymnal://verify?token=test123&type=email"
```

---

**Last Updated:** January 10, 2025



