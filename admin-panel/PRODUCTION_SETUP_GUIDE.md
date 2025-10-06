# 🚀 Production Setup Guide - CFL Hymnal Admin Panel

## Overview
This guide will help you set up the production-ready authentication system with Supabase database and bcrypt password hashing.

---

## ✅ Prerequisites

- ✅ Supabase project (already set up)
- ✅ Supabase API keys in `.env` file
- ✅ Node.js and npm installed
- ✅ Admin panel code updated with new features

---

## 📋 Setup Steps

### **Step 1: Run the Database Migration**

1. Go to your Supabase Dashboard: https://supabase.com/dashboard
2. Select your CFL Hymnal project
3. Click on **SQL Editor** in the left sidebar
4. Click **New Query**
5. Copy the entire contents of `admin-panel/database/admin-users-schema.sql`
6. Paste it into the SQL editor
7. Click **Run** or press `Ctrl+Enter`

**What this does:**
- Creates `admin_users` table for storing admin and moderator accounts
- Creates `admin_activity_log` table for tracking all changes
- Sets up Row Level Security (RLS) policies
- Creates indexes for performance
- **Seeds the super admin account** with your credentials

---

### **Step 2: Install Required Dependencies**

```bash
cd admin-panel
npm install bcryptjs
```

**What this does:**
- Installs `bcryptjs` for secure password hashing
- This is the only new dependency needed

---

### **Step 3: Verify Super Admin**

After running the SQL migration, verify the admin account was created:

1. In Supabase Dashboard, go to **Table Editor**
2. Click on `admin_users` table
3. You should see one row:
   - **Name**: Admin User
   - **Email**: admin@cflhymnal.com
   - **Role**: admin
   - **Status**: active

**Default Admin Credentials:**
- Email: `admin@cflhymnal.com`
- Password: `@Cimon$1tista`

---

### **Step 4: Start the Dev Server**

```bash
cd hymn-app/admin-panel
npm run dev
```

The admin panel should now be running on `http://localhost:3000`

---

## 🧪 Testing the Setup

### **Test 1: Admin Login**
1. Go to `http://localhost:3000/login`
2. Enter:
   - Email: `admin@cflhymnal.com`
   - Password: `@Cimon$1tista`
3. Click "Sign In"
4. ✅ You should be logged in and see the dashboard

### **Test 2: Create a Moderator**
1. Once logged in as admin, click "Users" in the sidebar
2. Click "Add Moderator"
3. Fill in:
   - Name: `Test Moderator`
   - Email: `test@cflhymnal.com`
   - Password: `TestPass123` (min 8 characters)
4. Click "Add Moderator"
5. ✅ You should see a success message
6. ✅ The moderator should appear in the Supabase `admin_users` table

### **Test 3: Moderator Login**
1. Logout (click Logout button in top right)
2. Go to login page
3. Enter moderator credentials:
   - Email: `test@cflhymnal.com`
   - Password: `TestPass123`
4. ✅ Password change modal should appear
5. Change the password:
   - Current: `TestPass123`
   - New: `NewSecure123`
   - Confirm: `NewSecure123`
6. ✅ Password should be changed successfully
7. ✅ You should see limited menu (no Users, Analytics, Settings)

### **Test 4: Password Security**
1. Go to Supabase → Table Editor → `admin_users`
2. Look at the `password_hash` column
3. ✅ Passwords should be hashed (start with `$2b$10$`)
4. ✅ Passwords are NOT stored in plain text

### **Test 5: Activity Logs**
1. Go to Supabase → Table Editor → `admin_activity_log`
2. ✅ You should see entries for:
   - login (when you logged in)
   - create_moderator (when you created the moderator)
   - change_password (when moderator changed password)

---

## 🔒 Security Features

### ✅ **What's Now Secure:**

1. **Password Hashing** 🔐
   - All passwords stored as bcrypt hashes (10 rounds)
   - Cannot be reversed or read in plain text
   - Industry-standard security

2. **Database Storage** 💾
   - All users stored in Supabase (PostgreSQL)
   - Persistent across devices and browsers
   - Centralized management

3. **Row Level Security (RLS)** 🛡️
   - Admins can only access admin functions
   - Moderators can only see their own profile
   - Database-level security policies

4. **Activity Logging** 📝
   - All actions tracked (logins, changes, deletions)
   - Audit trail for compliance
   - User accountability

5. **Forced Password Change** ⚠️
   - New moderators must change default password
   - Improves security posture
   - Best practice enforcement

---

## 📊 Database Schema

### **admin_users Table**
```sql
- id (UUID, primary key)
- name (TEXT)
- email (TEXT, unique)
- password_hash (TEXT) -- bcrypt hash
- role (TEXT: 'admin' or 'moderator')
- status (TEXT: 'active', 'inactive', 'suspended')
- password_change_required (BOOLEAN)
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)
- last_login (TIMESTAMP)
- created_by (UUID, reference to admin_users)
```

### **admin_activity_log Table**
```sql
- id (UUID, primary key)
- user_id (UUID, reference to admin_users)
- action (TEXT) -- 'login', 'create_moderator', 'change_password', etc.
- entity_type (TEXT) -- 'user', 'hymn', 'audio', 'settings'
- entity_id (TEXT)
- details (JSONB) -- Additional context
- created_at (TIMESTAMP)
```

---

## 🔄 Migration from LocalStorage

### **Old System (Development)**
- Moderators stored in browser localStorage
- Passwords in plain text
- No persistence across browsers
- No activity logging

### **New System (Production)**
- Moderators stored in Supabase database
- Passwords hashed with bcrypt
- Works across all devices
- Full activity logging
- Proper security

**Note:** Old moderators in localStorage will NOT be migrated automatically. You'll need to re-create them through the new system.

---

## 🐛 Troubleshooting

### **Issue: "Invalid email or password" when logging in as admin**

**Solution:**
1. Check that the SQL migration ran successfully
2. Verify in Supabase Table Editor that admin exists
3. Check password hash matches the one in the SQL file
4. Try running the SQL migration again

### **Issue: "Failed to create moderator"**

**Solution:**
1. Check browser console for errors
2. Verify Supabase API keys in `.env` file
3. Check that `admin_users` table exists
4. Verify RLS policies are set correctly

### **Issue: "bcryptjs not found"**

**Solution:**
```bash
cd admin-panel
npm install bcryptjs
```

### **Issue: Can't see activity logs**

**Solution:**
1. Check that `admin_activity_log` table exists
2. Verify RLS policies allow admin to view logs
3. Check browser console for errors

---

## 📈 Next Steps

After completing this setup, you can:

1. **Deploy to Production**
   - Set up production environment variables
   - Configure domain (cflhymnal.com)
   - Enable SSL/HTTPS

2. **Add More Features**
   - Email notifications
   - Advanced audio upload to R2
   - Enhanced activity logs with filters
   - User management (suspend/activate)

3. **Monitor & Maintain**
   - Review activity logs regularly
   - Monitor failed login attempts
   - Backup database regularly
   - Update passwords periodically

---

## 🎉 You're Done!

Your admin panel now has **production-grade security** with:
- ✅ Secure password hashing
- ✅ Database persistence
- ✅ Role-based access control
- ✅ Activity logging
- ✅ Proper authentication flow

**Test everything thoroughly before deploying to production!**

---

## 📞 Support

If you encounter any issues:
1. Check browser console for errors
2. Check Supabase logs
3. Verify all SQL tables were created
4. Ensure environment variables are set

---

**Last Updated:** October 6, 2025  
**Version:** 1.0.0 (Production Ready)

