# 👨‍👩‍👧‍👦 Family Upgrade Flow - TODO

**Feature Name:** FAMILY_UPGRADE_FLOW  
**Status:** 📋 Planned (Not Implemented Yet)  
**Priority:** Medium  
**Complexity:** Medium-High

---

## 🎯 Goal

Allow individual users to upgrade to Family Plan or join existing families from within the mobile app Settings.

---

## 📋 Requirements

### **Option A: Create Family (Become Admin)**
- Individual user wants to create their own family
- Checks for subscription conflicts
- Guides through canceling individual subscription if needed
- Subscribes to Family Plan via Google Play ($9.99/month)
- User becomes family admin

### **Option B: Join Existing Family (Become Member)**
- User receives invitation code (CFL-XXXXXX)
- Enters code in Settings → Family Plan
- Checks for subscription conflicts
- Joins family if no conflicts (already partially implemented)

---

## 🔧 Implementation Needed

### **1. Settings → Family Plan UI Updates**
**For Individual Users (No Family):**
```
- Show "Create Family Plan" button
- Show "Join Existing Family" button
- Display benefits comparison
- Show current subscription status
```

### **2. Create Family Flow**
```
1. Check for active individual subscription
2. If active → Show conflict warning + Play Store link
3. If not active → Show family name input
4. Redirect to Google Play for $9.99/month subscription
5. Webhook creates family in database
6. User can invite up to 5 members
```

### **3. Subscription Conflict Handling**
```
- Detect active Google Play subscriptions
- Block upgrade if individual subscription active
- Show clear instructions to cancel first
- Provide Play Store deep link
- Explain benefits of switching
```

---

## 🚨 Key Considerations

### **Subscription Conflicts:**
- ❌ NEVER allow both individual + family subscriptions
- ✅ User must cancel individual first
- ✅ They keep access until expiration
- ✅ Then can subscribe to family

### **Google Play Integration:**
- Product IDs: individual ($1.99), family ($9.99)
- Webhook handling for family subscription
- Proration (Google handles automatically)
- Subscription status tracking

### **Data Consistency:**
- `subscription_status` must match actual membership
- `families` table must exist if status is 'family'
- `family_members` must include user
- Audit log all changes

---

## 📱 UI Mockup

### **Settings → Family Plan (Individual User):**
```
┌─────────────────────────────────────────┐
│ FAMILY PLAN                             │
├─────────────────────────────────────────┤
│                                         │
│ Current Plan: Individual ($1.99/month) │
│                                         │
│ ─────────────────────────────────────── │
│                                         │
│ 👨‍👩‍👧‍👦 Upgrade to Family Plan          │
│ $9.99/month • Up to 6 members          │
│                                         │
│ ✓ Save money (vs 6 × $1.99)           │
│ ✓ Share with family                    │
│ ✓ Everyone gets premium                │
│                                         │
│ [Create Family Plan]                    │
│                                         │
│ ─────────────────────────────────────── │
│                                         │
│ Have an invitation code?                │
│                                         │
│ [Join Existing Family]                  │
│                                         │
└─────────────────────────────────────────┘
```

### **Create Family Modal:**
```
┌─────────────────────────────────────────┐
│ CREATE FAMILY PLAN                      │
├─────────────────────────────────────────┤
│                                         │
│ ⚠️ Active Subscription Detected         │
│                                         │
│ You have an active Individual           │
│ subscription ($1.99/month).            │
│                                         │
│ To create a Family Plan:                │
│ 1. Cancel Individual in Play Store     │
│ 2. Wait for it to expire               │
│ 3. Return here to subscribe            │
│                                         │
│ [Cancel in Play Store]                  │
│ [Remind Me Later]                       │
│                                         │
└─────────────────────────────────────────┘
```

---

## 🔗 Related Files

- `src/screens/SettingsScreen.js` - Add upgrade buttons
- `src/screens/FamilyManagementScreen.js` - Create family flow
- `src/services/FamilyService.js` - Add `createFamily` logic
- `src/services/SubscriptionService.js` - Check conflicts
- Database: `families`, `family_members` tables

---

## ✅ Acceptance Criteria

- [ ] Individual users see "Create Family" option
- [ ] Subscription conflict detection works
- [ ] Clear warning if individual subscription active
- [ ] Play Store link opens correctly
- [ ] Family creation successful after subscription
- [ ] User becomes family admin
- [ ] Can invite up to 5 members
- [ ] Audit log records the change
- [ ] UI is clear and user-friendly

---

## 🎯 Success Metrics

- % of individual users upgrading to family
- Average time from individual → family
- Subscription conflict rate
- User satisfaction with upgrade flow

---

## 📚 Documentation Needed

- User guide: How to upgrade to family plan
- Admin guide: How to handle upgrade issues
- Technical docs: Subscription conflict logic

---

**This feature will be implemented later when we're ready to tackle subscription upgrades!**



