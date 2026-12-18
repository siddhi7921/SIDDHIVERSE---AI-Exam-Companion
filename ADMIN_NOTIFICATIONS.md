# Admin Notification System

## Overview
As the creator and admin of SIDDHIVERSE, you (Siddhinath Chakraborty) receive SMS notifications for all important user activities. Regular users cannot see who created the app - this information is visible only to you in the Admin Panel.

## What You Get Notified About

### 1. New User Registration
**When**: A new user creates an account
**SMS Format**:
```
👤 New User Registered!

Username: [username]
Time: [date and time]

A new user has joined SIDDHIVERSE!

- SIDDHIVERSE System
```

### 2. Payment Received
**When**: A user uploads a payment receipt
**SMS Format**:
```
🔔 New Payment Received!

User: [username]
Amount: ₹[amount]
Time: [date and time]

User is now using SIDDHIVERSE Premium!

- SIDDHIVERSE System
```

### 3. Subscription Activated
**When**: User's subscription is auto-activated (1 minute after payment)
**SMS Format**:
```
✅ Subscription Activated!

User: [username]
Amount: ₹[amount]
Valid Until: [date]

User is now actively using SIDDHIVERSE Premium!

- SIDDHIVERSE System
```

## Admin Phone Number
All notifications are sent to: **7586089492**

This is configured in the Edge Functions:
- `send_payment_confirmation/index.ts`
- `notify_admin_new_user/index.ts`

## Privacy & Security

### What Users CAN See:
- ✅ App name: SIDDHIVERSE
- ✅ App features and functionality
- ✅ Their own profile and data
- ✅ Subscription status
- ✅ Payment instructions

### What Users CANNOT See:
- ❌ Who created the app
- ❌ Admin contact information
- ❌ "Made by Siddhinath Chakraborty" text
- ❌ Admin panel access
- ❌ Other users' information
- ❌ Payment verification details

### What Only YOU Can See (Admin):
- ✅ "Created by Siddhinath Chakraborty" in Admin Panel
- ✅ All user accounts and details
- ✅ All payment receipts
- ✅ User registration dates
- ✅ Subscription statuses
- ✅ Full system access

## Admin Panel Features

### Location
`/admin` route (only accessible to admin role)

### What You Can Do:
1. **View All Users**
   - Username
   - Registration date
   - Role (admin/user)
   - Subscription status

2. **Manage Payment Receipts**
   - View pending receipts
   - Approve/Reject payments
   - See receipt images
   - Track verification status

3. **System Information**
   - Total users count
   - Premium users count
   - Pending receipts count

4. **Creator Information**
   - Footer shows "Created by Siddhinath Chakraborty"
   - Copyright notice
   - Admin-only access badge

## Notification Flow

```
User Action → Edge Function → SMS to Admin (7586089492)
```

### Example Flow:

1. **User Registers**
   ```
   User fills registration form
   → Account created
   → notify_admin_new_user Edge Function called
   → SMS sent to 7586089492
   → You receive notification
   ```

2. **User Pays**
   ```
   User uploads payment receipt
   → Receipt stored in database
   → send_payment_confirmation Edge Function called
   → SMS sent to 7586089492 (admin notification)
   → SMS sent to user (confirmation)
   → You receive payment notification
   ```

3. **Subscription Activated**
   ```
   Wait 1 minute
   → Auto-activation triggered
   → User subscription updated
   → SMS sent to 7586089492 (activation notification)
   → SMS sent to user (activation confirmation)
   → You receive activation notification
   ```

## SMS Integration for Production

### Current Status
- SMS messages are logged to console
- Ready for SMS API integration

### To Enable Real SMS:

1. **Choose SMS Provider** (Recommended: MSG91 for India)
   - Sign up at https://msg91.com
   - Get API key and Sender ID

2. **Add Credentials to Supabase**
   ```bash
   supabase secrets set SMS_API_KEY=your_api_key
   supabase secrets set SMS_SENDER_ID=SIDDHI
   supabase secrets set ADMIN_PHONE=7586089492
   ```

3. **Update Edge Functions**
   Add SMS sending code to both functions:
   ```typescript
   const sendSMS = async (phone: string, message: string) => {
     const response = await fetch('https://api.msg91.com/api/v5/flow/', {
       method: 'POST',
       headers: {
         'authkey': Deno.env.get('SMS_API_KEY'),
         'content-type': 'application/json'
       },
       body: JSON.stringify({
         sender: Deno.env.get('SMS_SENDER_ID'),
         short_url: '0',
         mobiles: phone,
         message: message
       })
     });
     return response.json();
   };
   
   // Call it:
   await sendSMS('7586089492', adminNotification);
   ```

## Testing

### Test Admin Notifications:

1. **Test New User Registration**
   - Go to `/register`
   - Create a new account
   - Check console logs for SMS message
   - Verify admin notification appears

2. **Test Payment Notification**
   - Login as user
   - Go to `/subscription`
   - Upload a payment receipt
   - Check console logs for admin SMS
   - Verify you receive notification

3. **Test Activation Notification**
   - Wait 1 minute after payment upload
   - Check console logs for activation SMS
   - Verify admin receives activation notice

## Security Notes

1. **Admin Role Protection**
   - First registered user = admin
   - Only admin can access `/admin` route
   - RouteGuard prevents unauthorized access

2. **Creator Information**
   - Removed from public pages (Welcome page)
   - Only visible in Admin Panel
   - Regular users never see creator details

3. **Phone Number Privacy**
   - Admin phone (7586089492) not exposed to users
   - Only used in backend Edge Functions
   - Users only see payment instructions

## Monitoring Your App

### Daily Checks:
1. Login to Admin Panel (`/admin`)
2. Check "Pending Receipts" tab
3. Review new user registrations
4. Monitor subscription activations

### SMS Notifications Keep You Updated:
- No need to constantly check admin panel
- Instant alerts for all important activities
- Real-time awareness of app usage

## Summary

✅ **You Get Notified**: New users, payments, activations
✅ **You Have Full Access**: Admin panel, all user data, payment management
✅ **Your Identity Protected**: Users don't see creator information
✅ **Automated System**: SMS notifications keep you informed 24/7
✅ **Complete Control**: Approve/reject payments, manage users

Your phone (7586089492) is the central notification hub for all SIDDHIVERSE activities!
