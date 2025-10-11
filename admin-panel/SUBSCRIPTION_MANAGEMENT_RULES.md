# 🔒 Subscription Management Rules - Admin Panel

**CRITICAL: This is a PAID app with Google Play subscriptions!**

---

## ⚠️ IMPORTANT PRINCIPLES

1. **Google Play is the source of truth** - We don't create subscriptions, Google Play does
2. **Admin can only OVERRIDE** - For special cases (VIPs, testing, support)
3. **Never conflict with active payments** - Can't have both individual AND family
4. **Always log changes** - Audit trail for billing disputes

---

## 💰 Subscription Status Types

### **Individual** ($1.99/month)
- User paying via Google Play
- Single user access
- All features

### **Family** ($9.99/month)
- Family admin paying via Google Play
- Up to 6 members
- All members get premium access
- Members inherit from family, don't pay individually

### **Premium** (FREE - Admin granted)
- Owner/admin access
- For VIPs, influencers, staff, testing
- Not tied to payments
- Admin can revoke anytime

---

## ✅ SAFE Admin Actions

### **1. Grant Premium (Free Access)**
**Scenario:** VIP user, influencer, staff member, testing
```
Current: Individual or Family
Action: Change to Premium
Checks: None needed (admin override)
Result: User gets free premium access
Log: "Admin [name] granted premium to [user]"
```

### **2. Revoke Premium**
**Scenario:** Remove VIP access
```
Current: Premium
Action: Change to Individual (default)
Checks: 
  - NOT in a family
  - No active Google Play subscription
Result: User becomes regular individual
Log: "Admin [name] revoked premium from [user]"
Warning: "User will need to subscribe via Google Play for continued access"
```

### **3. Remove from Family (Support)**
**Scenario:** User wants to leave family, family admin kicked them out
```
Current: Family member
Action: Change to Individual
Checks:
  - Remove from family_members table
  - Check if they have individual Google Play subscription
Result: User is individual (needs to subscribe if no active payment)
Log: "Admin [name] removed [user] from family [family_name]"
Warning: "User will need individual subscription for continued access"
```

---

## ⚠️ DANGEROUS Admin Actions (Require Confirmation)

### **4. Individual → Family**
**⚠️ WARNING: This can create payment conflicts!**

**Scenario 1: User joining existing family**
```
Current: Individual (with active Google Play subscription)
Action: Add to family
Checks:
  ❌ BLOCK if active individual subscription
  ✅ Show error: "User has active subscription. They must:
     1. Cancel subscription in Google Play
     2. Wait for it to expire
     3. Accept family invitation
     This prevents double-charging."
```

**Scenario 2: Admin override (support case)**
```
Current: Individual (subscription expired/cancelled)
Action: Add to family
Checks:
  ✅ Verify no active subscription
  ✅ Get family invitation code
  ✅ Confirm family has space (max 6 members)
Result: User added to family
Log: "Admin [name] manually added [user] to family [family_name]"
Warning: "Verify user cancelled their individual subscription first!"
```

---

## 🚫 FORBIDDEN Admin Actions

### **5. Create Subscriptions**
**❌ NEVER DO THIS:**
- Admin cannot create Google Play subscriptions
- Admin cannot charge users
- Admin cannot change payment status

**✅ ONLY Google Play can:**
- Create subscriptions
- Process payments
- Handle renewals/cancellations
- Send webhooks to update our database

---

## 🔄 How Subscriptions SHOULD Work

### **User Flow (Normal):**

1. **New User Signs Up**
   ```
   → Creates account (no subscription)
   → Selects plan in app
   → Google Play processes payment
   → Google Play webhook → Update our DB
   → User gets access
   ```

2. **User Joins Family**
   ```
   → Receives invitation code
   → Checks if they have individual subscription
   → If YES: Shows warning to cancel first
   → If NO: Can join immediately
   → Inherits family premium access
   ```

3. **User Leaves Family**
   ```
   → Leaves family group
   → Loses premium access
   → App prompts to subscribe individually
   → If subscribes → Google Play webhook → Update DB
   ```

---

## 🛠️ Admin Panel Rules

### **When Admin Can Change Subscription:**

✅ **Premium Grant/Revoke**
- Anytime (admin override for special cases)
- No payment involved
- Just changes access level

✅ **Support Cases**
- User locked out due to payment issue
- Family plan issues
- Subscription not syncing from Google Play
- ALWAYS verify payment status first

❌ **Normal Operation**
- Admin should NOT routinely change subscriptions
- Let Google Play webhooks handle it
- Admin is for EXCEPTIONS only

---

## 📋 Required Checks Before Any Change

```javascript
Before changing subscription:

1. Check current subscription_status
2. Check subscription_end_date (is payment active?)
3. Check family_members (are they in a family?)
4. Check Google Play API (do they have active subscription?)
5. Show admin ALL this info
6. Require admin to confirm with typed reason
7. Log everything
```

---

## 🔐 Security Considerations

### **Prevent Fraud:**
- User can't have BOTH individual AND family subscriptions
- User can't bypass payment by admin changing status
- Family invitations check for active subscriptions
- All changes are logged with admin name and timestamp

### **Audit Trail:**
Create `subscription_changes` table:
```sql
CREATE TABLE subscription_changes (
  id UUID PRIMARY KEY,
  user_id UUID,
  admin_id UUID,
  old_status TEXT,
  new_status TEXT,
  reason TEXT,
  changed_at TIMESTAMP,
  admin_note TEXT
);
```

---

## 💡 Recommended Admin Panel Changes

### **Update Subscription Button Should:**

1. **Show Current Status:**
   ```
   Current: Individual
   Payment: Active (renews Dec 15, 2025)
   Google Play Subscription: ACTIVE
   Family: None
   ```

2. **Show Available Actions:**
   ```
   ✅ Grant Premium (free VIP access)
   ⚠️ Remove from Family (if in family)
   ❌ Change to Family (BLOCKED - active subscription)
   ```

3. **Require Confirmation:**
   ```
   Modal:
   "Change subscription from [old] to [new]?"
   
   Reason (required): [text input]
   
   Warnings:
   - User will lose family access
   - User needs to subscribe individually
   - This action is logged
   
   [Cancel] [Confirm Change]
   ```

4. **Log the Change:**
   ```
   Admin: John Doe
   User: user@example.com
   Change: Individual → Premium
   Reason: "VIP influencer with 10K followers"
   Timestamp: Oct 10, 2025 3:45 PM
   ```

---

## 🎯 Summary

**What Admin CAN do:**
- ✅ Grant Premium (free VIP access)
- ✅ Revoke Premium
- ✅ Remove users from families (support)
- ✅ View subscription details

**What Admin CANNOT do:**
- ❌ Create Google Play subscriptions
- ❌ Bypass payment checks
- ❌ Add users to families if they have active subscriptions
- ❌ Change subscriptions without logging reason

**Golden Rule:**
> "Admin actions are for EXCEPTIONS and SUPPORT, not routine operation. Google Play manages subscriptions, we just display the status."

---

## 🚨 Red Flags

If admin is frequently changing subscriptions, something is WRONG:
- Google Play webhooks not working
- Payment sync issues
- Users exploiting system
- Need to investigate root cause

**Subscription changes should be RARE!**

---

**Next Steps:**
1. Implement subscription change checks
2. Add confirmation modal with reason input
3. Create subscription_changes audit log table
4. Add Google Play subscription status check
5. Show warnings for dangerous actions
6. Test with real scenarios



