# 🚀 Local Development Setup - Admin Panel

**Quick guide to run the admin panel on localhost**

---

## ⚠️ IMPORTANT: Fix the Environment Variables Error

You're getting this error because the **Service Role Key** is missing:
```
Error: supabaseKey is required.
Source: components\UserDetailModal.js (5:3)
```

---

## 🔧 Step-by-Step Fix

### **Step 1: Create `.env.local` file**

1. **Navigate to:** `hymn-app/admin-panel/`
2. **Create a new file:** `.env.local` (note the dot at the beginning)
3. **Add the following content:**

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://afqdelwszavqcrzxdbvp.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFmcWRlbHdzemF2cWNyenhkYnZwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTk3NDEyNDEsImV4cCI6MjA3NTMxNzI0MX0.LrS06OAaC5EW9STkuMrgggn1lkkWKa8RlNvWfzqmykE

# Supabase Service Role Key (REQUIRED for UserDetailModal)
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY_HERE
```

---

### **Step 2: Get Your Service Role Key**

1. **Go to:** [Supabase Dashboard](https://supabase.com/dashboard)
2. **Select your project:** `afqdelwszavqcrzxdbvp`
3. **Navigate to:** Settings (gear icon) → API
4. **Find:** `service_role` key under "Project API keys"
5. **Click:** "Reveal" button
6. **Copy** the long key (starts with `eyJhbG...`)

---

### **Step 3: Update `.env.local`**

Replace `YOUR_SERVICE_ROLE_KEY_HERE` with the actual service role key you just copied.

**Example:**
```env
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFmcWRlbHdzemF2cWNyenhkYnZwIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1OTc0MTI0MSwiZXhwIjoyMDc1MzE3MjQxfQ...
```

---

### **Step 4: Restart the Development Server**

1. **Stop the server:** Press `Ctrl + C` in the terminal
2. **Start it again:** 
   ```bash
   cd C:\CFL\hymn-app\admin-panel
   npm run dev
   ```
3. **Open browser:** http://localhost:3000

---

## ✅ Verification

After restarting, the error should be gone and you should be able to:
- ✅ Log in to admin panel
- ✅ Navigate to Users page
- ✅ Click "View Details" on any user
- ✅ See user analytics and perform admin actions

---

## 🔒 Security Note

**IMPORTANT:** The `.env.local` file is already in `.gitignore`, so it won't be committed to Git. This keeps your Service Role Key secure.

**Never share or commit:**
- ❌ Service Role Key
- ❌ `.env.local` file
- ❌ Any API keys or secrets

---

## 🧪 Test the User Detail Feature

Once the server is running:

1. **Log in** to admin panel
2. **Click "Users"** in sidebar
3. **Scroll to "App Users"** section
4. **Click "👁️ View Details"** on any user
5. **Explore all 4 tabs:**
   - Overview (stats & most played hymns)
   - Activity (favorites & recent)
   - Family (membership info)
   - Admin (password reset & subscription)

---

## 🐛 Troubleshooting

### **Still getting the error?**

1. **Check file name:** Must be `.env.local` (not `env.local` or `.env`)
2. **Check location:** Must be in `hymn-app/admin-panel/` directory
3. **Check key:** Service role key must be correct (no extra spaces)
4. **Restart server:** Must restart after creating/editing `.env.local`

### **Can't find Service Role Key?**

1. **Supabase Dashboard** → Your Project
2. **Settings** (gear icon) → **API**
3. **Project API keys** section
4. Look for **`service_role`** (not `anon`)
5. Click **"Reveal"** to see the key

### **Server won't start?**

```bash
# Make sure you're in the right directory
cd C:\CFL\hymn-app\admin-panel

# Install dependencies if needed
npm install

# Start the server
npm run dev
```

---

## 📝 Quick Commands

```bash
# Navigate to admin panel
cd C:\CFL\hymn-app\admin-panel

# Install dependencies (first time only)
npm install

# Start development server
npm run dev

# Stop server
# Press Ctrl + C

# Build for production
npm run build

# Start production server
npm start
```

---

## 🌐 URLs

- **Local Development:** http://localhost:3000
- **Production:** https://admin.cflhymnal.com
- **Supabase Dashboard:** https://supabase.com/dashboard/project/afqdelwszavqcrzxdbvp

---

## ✅ Summary

**To fix the error:**
1. Create `.env.local` file in `admin-panel/` folder
2. Add the Service Role Key from Supabase Dashboard
3. Restart the development server
4. Test the User Detail feature

**That's it!** The error will be gone and you can test the new feature. 🚀

---

**Need help?** Check the Supabase Dashboard or the troubleshooting section above.

