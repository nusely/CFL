# 📧 Email Redirect Setup - app.cflhymnal.com

## ✅ **What Changed:**

Updated email templates to use:
```
https://app.cflhymnal.com/email-redirect
```

Instead of:
```
https://admin.cflhymnal.com/email-redirect
```

---

## 🚀 **Deployment Options:**

### **Option 1: Add Domain to Existing Vercel Project** ⭐ Easiest

1. Go to **Vercel Dashboard** → Your project (cflhymnal-admin)
2. Click **Settings** → **Domains**
3. Click **"Add Domain"**
4. Enter: `app.cflhymnal.com`
5. Follow DNS instructions
6. **Done!** Both domains will work:
   - `admin.cflhymnal.com` (admin panel)
   - `app.cflhymnal.com` (user-facing pages)

### **Option 2: Create Separate Vercel Project**

1. Create new folder: `user-facing-pages`
2. Copy `email-redirect.js` to it
3. Deploy to Vercel
4. Point `app.cflhymnal.com` to new project

---

## 📝 **DNS Configuration:**

Add this to your domain DNS (GoDaddy, Cloudflare, etc.):

```
Type: CNAME
Name: app
Value: cname.vercel-dns.com
TTL: Auto
```

---

## 🧪 **Testing:**

### **Test URLs:**

**Verification:**
```
https://app.cflhymnal.com/email-redirect?type=verify&token=test123
```

**Password Reset:**
```
https://app.cflhymnal.com/email-redirect?type=reset&token=test456
```

**Expected:** Beautiful coral red page with "Open CFL Hymnal Now" button

---

## 📧 **Update Supabase Email Templates:**

After deployment, update in Supabase:

1. **Supabase Dashboard** → **Authentication** → **Email Templates**
2. **"Reset Password"** → Copy from: `admin-panel/email-templates/password-reset-email.html`
3. **"Confirm signup"** → Copy from: `admin-panel/email-templates/email-verification.html`
4. Click **"Save"** for each

---

## ✅ **Verification Checklist:**

- [ ] Domain `app.cflhymnal.com` added to Vercel
- [ ] DNS configured (CNAME)
- [ ] Test URL works: https://app.cflhymnal.com/email-redirect?type=verify&token=test
- [ ] Email templates updated in Supabase
- [ ] Send test verification email
- [ ] Click button in email → Opens redirect page
- [ ] Redirect page opens app
- [ ] Email verified successfully

---

## 🔧 **How to Resend Verification Email:**

### **Method 1: Supabase Dashboard**

1. **Authentication** → **Users**
2. Find user → Click **⋮** menu
3. Click **"Send Magic Link"** or **"Send Verification Email"**

### **Method 2: Manually Verify User (SQL)**

```sql
-- Manually mark user as verified
UPDATE auth.users 
SET email_confirmed_at = NOW()
WHERE email = 'user@example.com';

-- Verify it worked
SELECT email, email_confirmed_at 
FROM auth.users 
WHERE email = 'user@example.com';
```

---

## 🎯 **Same Redirect for Both:**

The **same page** handles both verification AND password reset!

**How it works:**
```javascript
// Reads the 'type' parameter:
const { type, token } = router.query;

if (type === 'verify') {
  // Opens: cflhymnal://verify?token=...
}
if (type === 'reset') {
  // Opens: cflhymnal://reset?token=...
}
```

**URLs:**
- Verification: `?type=verify&token=...`
- Password Reset: `?type=reset&token=...`

---

## 📊 **Domain Structure:**

```
cflhymnal.com (main website)
  ├─ admin.cflhymnal.com (admin panel)
  └─ app.cflhymnal.com (user-facing pages)
      └─ /email-redirect (handles email links)
```

---

## 🐛 **Troubleshooting:**

### **"Invalid Link" error:**

**This is normal!** The page needs parameters:
```
https://app.cflhymnal.com/email-redirect
❌ Invalid Link (no parameters)

https://app.cflhymnal.com/email-redirect?type=verify&token=abc123
✅ Works correctly (has parameters)
```

### **Domain not working:**

1. Check DNS propagation: https://dnschecker.org
2. Wait up to 24 hours for DNS
3. Check Vercel domain status
4. Verify CNAME record is correct

### **Button not clickable:**

- Make sure email templates are updated in Supabase
- Check that `https://app.cflhymnal.com` is used, not `cflhymnal://`

---

**Updated:** January 10, 2025



