# Twilio OTP Service - Temporarily Disabled

## Changes Made to Disable Twilio

This document outlines the changes made to temporarily disable Twilio SMS service and use a basic OTP system instead.

### Server Changes (`server/routes.ts`)

1. **Commented out Twilio import** (line 10):
   ```typescript
   // import { twilioService } from "./lib/twilio-service"; // Temporarily disabled
   ```

2. **Modified OTP send endpoint** (line 742+):
   - Commented out Twilio SMS sending logic
   - Always shows OTP in console and returns it in response
   - Added clear logging about basic OTP mode

3. **Commented out SMS notifications in complaint creation** (line 190+):
   - Disabled welcome SMS when complaint is created
   - Added logging to show what would have been sent

4. **Commented out SMS notifications in status updates** (line 376+ and 1036+):
   - Disabled SMS notifications when complaint status is updated
   - Added logging to show what would have been sent

### Client Changes (`client/src/pages/report-issue.tsx`)

1. **Enhanced OTP display** (line 77+):
   - Shows OTP prominently in toast message
   - Displays browser alert with OTP for better visibility
   - Extended toast duration to 10 seconds
   - Clear messaging about SMS service being disabled

## How the Basic OTP System Works

1. User enters phone number and clicks "Send OTP"
2. Server generates 6-digit OTP and stores in database
3. OTP is displayed in:
   - Server console logs
   - API response (always includes `otp` field)
   - Client-side alert popup
   - Client-side toast notification
4. User manually enters the OTP to verify their phone number
5. Normal verification flow continues

## Files Modified

- `server/routes.ts` - Main OTP and SMS logic
- `client/src/pages/report-issue.tsx` - Client-side OTP display
- `TWILIO_DISABLED_README.md` - This documentation file

## To Re-enable Twilio Later

1. Uncomment the import: `import { twilioService } from "./lib/twilio-service";`
2. Restore the original OTP send logic (remove basic OTP system code)
3. Restore SMS notification code in complaint creation and status updates
4. Revert client-side OTP display changes
5. Ensure Twilio credentials are configured in environment variables
6. Delete this README file

## Environment Variables Needed for Twilio (when re-enabling)

```env
TWILIO_ACCOUNT_SID=ACxxxxx...
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_PHONE_NUMBER=+1234567890
```

## Testing the Basic OTP System

1. Go to report issue page
2. Fill in phone number
3. Click "Send OTP"
4. Check console logs or alert popup for OTP
5. Enter the OTP to verify phone number
6. Submit complaint normally

---
*Created: $(date)*
*System: Basic OTP System Active*