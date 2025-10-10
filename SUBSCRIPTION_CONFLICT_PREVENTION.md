# 🚨 Subscription Conflict Prevention System

## Overview

This system prevents users with **active individual subscriptions** from joining a **family plan** to avoid double-billing and subscription conflicts.

---

## 🎯 Business Logic

### **The Problem:**
- User has **Individual subscription** ($1.99/month)
- Family admin invites user to **Family plan** ($9.99/month for up to 6 members)
- Without protection, user would be charged for BOTH subscriptions

### **The Solution:**
- **BLOCK** users with active individual subscriptions from joining families
- Require them to **cancel** their individual subscription first
- After cancellation, they can join the family plan using their invitation code

---

## 🔄 User Flow

### **Scenario 1: User with Individual Subscription**

1. **Family admin sends invitation**
   - Invitation code generated (e.g., `CFL-ABC123`)
   - Email sent to user (if SMTP configured)
   - Code can be shared manually

2. **User tries to join family**
   - Opens app → Settings → Family Plan
   - Enters invitation code: `CFL-ABC123`
   - Clicks "Join Family"

3. **System checks subscription status**
   ```javascript
   if (userProfile.subscription_status === 'individual') {
     // BLOCK joining
     return {
       success: false,
       code: 'ACTIVE_INDIVIDUAL_SUBSCRIPTION',
       message: 'You have an active individual subscription...'
     };
   }
   ```

4. **Alert shown to user**
   ```
   ⚠️ Active Subscription Detected
   
   You have an active individual subscription (renews: Mar 15, 2025).
   
   To join a family plan:
   1. Cancel your individual subscription in Google Play Store
   2. Wait for it to expire
   3. Return here and use your invitation code to join
   
   You'll keep premium access through the family plan!
   
   [Cancel]  [Open Play Store]
   ```

5. **User cancels subscription**
   - Opens Google Play Store
   - Navigates to Subscriptions
   - Cancels CFL Hymnal subscription
   - Subscription remains active until end of billing period

6. **User returns after expiration**
   - Opens app → Settings → Family Plan
   - Enters same invitation code: `CFL-ABC123`
   - Clicks "Join Family"
   - ✅ **Success!** User joins family

7. **System updates user**
   ```javascript
   // Update subscription status
   subscription_status: 'family'
   previous_subscription_status: 'individual'
   subscription_migrated_at: NOW()
   ```

---

### **Scenario 2: User WITHOUT Individual Subscription**

1. **Family admin sends invitation**
   - Code: `CFL-XYZ789`
   - User receives email/manual code

2. **User joins immediately**
   - Enters code → Clicks "Join Family"
   - ✅ **Success!** No blocking

3. **User gets premium access**
   - All features unlocked
   - Premium access through family subscription

---

## 💻 Implementation Details

### **1. FamilyService.acceptInvitation()**

**Location:** `src/services/FamilyService.js`

**What it does:**
- Checks user's `subscription_status` from database
- If `'individual'` → BLOCKS joining and returns error
- If not `'individual'` → Proceeds with joining
- Updates user's subscription status to `'family'` on success

**Code:**
```javascript
// Check if user has active individual subscription
const { data: userProfile } = await supabase
  .from('users')
  .select('subscription_status, subscription_end_date')
  .eq('id', userId)
  .single();

if (userProfile?.subscription_status === 'individual') {
  return {
    success: false,
    code: 'ACTIVE_INDIVIDUAL_SUBSCRIPTION',
    subscriptionEndDate: userProfile.subscription_end_date,
    message: '...'
  };
}

// If no conflict, add to family
await supabase.from('family_members').insert({ ... });

// Update subscription status
await supabase.from('users').update({
  subscription_status: 'family',
  previous_subscription_status: userProfile?.subscription_status,
  subscription_migrated_at: new Date().toISOString(),
});
```

---

### **2. FamilyManagementScreen**

**Location:** `src/screens/FamilyManagementScreen.js`

**What it does:**
- Handles the error code `ACTIVE_INDIVIDUAL_SUBSCRIPTION`
- Shows user-friendly alert with actionable steps
- Provides "Open Play Store" button for easy cancellation

**Code:**
```javascript
const result = await FamilyService.acceptInvitationByCode(code, userId, email);

if (result.code === 'ACTIVE_INDIVIDUAL_SUBSCRIPTION') {
  Alert.alert(
    '⚠️ Active Subscription Detected',
    result.message,
    [
      { text: 'Cancel', style: 'cancel' },
      { 
        text: 'Open Play Store',
        onPress: () => Linking.openURL('https://play.google.com/store/account/subscriptions')
      }
    ]
  );
}
```

---

### **3. Database Tracking Columns**

**Location:** `admin-panel/database/add-subscription-tracking.sql`

**New columns added to `users` table:**

| Column | Type | Purpose |
|--------|------|---------|
| `previous_subscription_status` | TEXT | Stores previous status (e.g., 'individual') |
| `subscription_migrated_at` | TIMESTAMP | When user migrated subscriptions |
| `subscription_paused_reason` | TEXT | Why subscription was paused (future use) |
| `subscription_end_date` | TIMESTAMP | When current subscription expires |

**Usage:**
```sql
-- Run the migration
\i admin-panel/database/add-subscription-tracking.sql

-- Check users who migrated
SELECT email, previous_subscription_status, subscription_status, subscription_migrated_at
FROM users
WHERE subscription_migrated_at IS NOT NULL;

-- Find expiring subscriptions
SELECT email, subscription_end_date
FROM users
WHERE subscription_end_date <= NOW() + INTERVAL '7 days';
```

---

## 🧪 Testing Guide

### **Test Case 1: Block Individual Subscriber**

**Setup:**
1. Create User A with individual subscription:
   ```sql
   UPDATE users 
   SET subscription_status = 'individual',
       subscription_end_date = NOW() + INTERVAL '30 days'
   WHERE email = 'usera@example.com';
   ```

2. Create User B with family plan (admin)
3. User B invites User A

**Expected Result:**
- ❌ User A is **BLOCKED** from joining
- Alert shows: "You have an active individual subscription..."
- "Open Play Store" button appears

**Pass/Fail:**
- [ ] User A cannot join family
- [ ] Alert message is clear and helpful
- [ ] Play Store link works

---

### **Test Case 2: Allow Non-Subscriber**

**Setup:**
1. Create User C with NO subscription (or expired):
   ```sql
   UPDATE users 
   SET subscription_status = 'individual',
       subscription_end_date = NOW() - INTERVAL '1 day'
   WHERE email = 'userc@example.com';
   ```

2. User B invites User C

**Expected Result:**
- ✅ User C can join family
- Success message shown
- User C gets premium access

**Pass/Fail:**
- [ ] User C successfully joins family
- [ ] Subscription status updated to 'family'
- [ ] Premium features unlocked

---

### **Test Case 3: Subscription Expiration & Join**

**Setup:**
1. User A has individual subscription expiring in 2 days
2. User A tries to join family → BLOCKED
3. Wait for subscription to expire
4. User A tries again → SUCCESS

**Expected Result:**
- ❌ Day 1: Blocked (active subscription)
- ❌ Day 2: Blocked (still active)
- ✅ Day 3: Success (subscription expired)

**Pass/Fail:**
- [ ] Blocked before expiration
- [ ] Allowed after expiration
- [ ] Migration tracked in database

---

## 📊 Database Queries for Testing

### **Check User's Subscription Status**
```sql
SELECT 
  email,
  subscription_status,
  subscription_end_date,
  previous_subscription_status,
  subscription_migrated_at
FROM users
WHERE email = 'test@example.com';
```

### **Simulate Active Individual Subscription**
```sql
UPDATE users 
SET 
  subscription_status = 'individual',
  subscription_end_date = NOW() + INTERVAL '30 days'
WHERE email = 'test@example.com';
```

### **Simulate Expired Individual Subscription**
```sql
UPDATE users 
SET 
  subscription_status = 'individual',
  subscription_end_date = NOW() - INTERVAL '1 day'
WHERE email = 'test@example.com';
```

### **Clear Subscription (Free User)**
```sql
UPDATE users 
SET 
  subscription_status = 'individual',
  subscription_end_date = NULL,
  previous_subscription_status = NULL,
  subscription_migrated_at = NULL
WHERE email = 'test@example.com';
```

### **Check Family Memberships**
```sql
SELECT 
  u.email,
  u.first_name,
  u.subscription_status,
  f.name as family_name,
  fm.role as family_role
FROM users u
JOIN family_members fm ON fm.user_id = u.id
JOIN families f ON f.id = fm.family_id
WHERE u.email = 'test@example.com';
```

---

## 🔐 Security Considerations

1. **RLS Policies**: Ensure users can only update their own `subscription_status` through the app, not directly
2. **Admin Override**: Consider adding admin ability to force-migrate users if needed
3. **Audit Trail**: `subscription_migrated_at` provides audit trail for subscription changes
4. **Refund Policy**: Document refund policy for users who cancel individual subscriptions

---

## 🚀 Future Enhancements

### **Automatic Subscription Migration**
- Integrate with Google Play Billing API
- Auto-cancel individual subscription when joining family
- Auto-resume individual subscription when leaving family

### **Grace Period**
- Allow users to join family even with active subscription
- Automatically pause individual subscription
- Resume if they leave family

### **Proactive Alerts**
- Email users when invited to family if they have active individual subscription
- Suggest cancellation before invitation expires

### **Admin Dashboard**
- Show subscription conflicts in admin panel
- Allow manual resolution of conflicts
- Track revenue impact of migrations

---

## 📝 Notes

- **Invitation codes don't expire** when a subscription conflict occurs
- User can return later (after cancellation) and use the same code
- Family admin doesn't need to resend invitation
- Premium access is maintained during transition (individual → family)

---

## ✅ Summary

| Feature | Status | Notes |
|---------|--------|-------|
| Block individual subscribers | ✅ Implemented | Prevents double-billing |
| User-friendly alert | ✅ Implemented | Clear instructions provided |
| Play Store link | ✅ Implemented | One-tap access to cancel |
| Subscription tracking | ✅ Implemented | Database columns added |
| Migration history | ✅ Implemented | Audit trail maintained |
| Testing guide | ✅ Complete | SQL queries provided |

---

**Last Updated:** October 10, 2025  
**Version:** 1.0

