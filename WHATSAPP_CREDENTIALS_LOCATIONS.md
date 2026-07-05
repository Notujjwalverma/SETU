# WhatsApp Business API - Credential Locations

## Quick Visual Guide: Where to Find Each Credential

### 🔗 Direct Links
- **Meta for Developers**: https://developers.facebook.com/
- **Business Manager**: https://business.facebook.com/
- **Graph API Explorer**: https://developers.facebook.com/tools/explorer/

---

## 1. 🔑 WHATSAPP_ACCESS_TOKEN

### Location Path:
```
Meta for Developers → Your App → WhatsApp → Getting Started → Temporary Access Token
```

### Visual Steps:
1. Go to https://developers.facebook.com/
2. Click on your app (or create one)
3. In left sidebar: Click "WhatsApp" → "Getting Started"
4. Look for section: **"Temporary Access Token"**
5. Copy the long token starting with `EAABwDfv...`

### Example Format:
```
EAABwDfvLq8cBAHZCxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

---

## 2. 📱 WHATSAPP_PHONE_NUMBER_ID  

### Location Path:
```
Meta for Developers → Your App → WhatsApp → Getting Started → From Phone Number ID
```

### Visual Steps:
1. Same page as Access Token
2. Look for section: **"Send Messages"**
3. Find: **"From Phone Number ID"**
4. Copy the numeric ID (NOT your phone number)

### Example Format:
```
123456789012345
```

### ⚠️ Important Notes:
- This is NOT your actual phone number (+919761912282)
- This is a unique ID assigned by Meta to your phone number
- It's always a long numeric string

---

## 3. 🔐 WHATSAPP_VERIFY_TOKEN

### Location: You Create This!
```
This is NOT found anywhere - you make it yourself
```

### How to Set:
1. Choose any secure string (recommended: `setu_whatsapp_webhook_token`)
2. Add to your `.env` file
3. Use the SAME string when setting up webhooks

### Example:
```
setu_whatsapp_webhook_token
```

---

## Screenshot Guide Locations

When you're in Meta for Developers, look for these specific sections:

### Getting Started Page Layout:
```
┌─────────────────────────────────────────┐
│ WhatsApp Business API - Getting Started │
├─────────────────────────────────────────┤
│ 📱 Send Messages                        │
│ ┌─────────────────────────────────────┐ │
│ │ From Phone Number ID:               │ │
│ │ 123456789012345        [Copy]       │ │ ← PHONE_NUMBER_ID
│ └─────────────────────────────────────┘ │
│                                         │
│ 🔑 Temporary Access Token               │
│ ┌─────────────────────────────────────┐ │
│ │ EAABwDfvLq8cBA...     [Generate]    │ │ ← ACCESS_TOKEN
│ └─────────────────────────────────────┘ │
└─────────────────────────────────────────┘
```

---

## Step-by-Step with Screenshots Reference

### Step 1: Find Your App
1. Go to https://developers.facebook.com/
2. Click "My Apps" in top navigation
3. Select your WhatsApp app (or create new one)

### Step 2: Navigate to WhatsApp
1. In left sidebar, look for "WhatsApp"
2. Click "Getting Started" under WhatsApp section

### Step 3: Copy Credentials
1. **Phone Number ID**: Copy from "From Phone Number ID" field
2. **Access Token**: Copy from "Temporary Access Token" field

### Step 4: Set Verify Token
1. Choose your own secure string
2. Remember it for webhook setup

---

## Testing Your Credentials

### Test Access Token:
```bash
curl -X GET \
  "https://graph.facebook.com/v18.0/YOUR_PHONE_NUMBER_ID" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

### Expected Response:
```json
{
  "verified_name": "Your Business Name",
  "display_phone_number": "+91 97619 12282",
  "id": "123456789012345",
  "quality_rating": "GREEN"
}
```

---

## Common Mistakes to Avoid

### ❌ Wrong Phone Number ID
- Don't use your actual phone number (+919761912282)
- Use the ID assigned by Meta (123456789012345)

### ❌ Expired Token
- Temporary tokens expire in 24 hours
- Generate new ones for testing
- Use System Users for permanent tokens

### ❌ Wrong Verify Token
- Must match exactly in webhook config
- Case-sensitive
- No extra spaces

---

## Quick Setup Checklist

- [ ] Created Facebook Business Account
- [ ] Created Meta for Developers App (Business type)
- [ ] Added WhatsApp Business API product
- [ ] Found and copied Phone Number ID
- [ ] Generated and copied Access Token
- [ ] Created custom Verify Token
- [ ] Added phone number and verified it
- [ ] Tested credentials with curl command

---

## Your Final .env Configuration

```env
# WhatsApp Business API Configuration
WHATSAPP_ACCESS_TOKEN=EAABwDfvLq8cBAxxxxxxxxxxxxxxx
WHATSAPP_PHONE_NUMBER_ID=123456789012345
WHATSAPP_VERIFY_TOKEN=setu_whatsapp_webhook_token
WHATSAPP_API_URL=https://graph.facebook.com/v18.0
```

---

## Need Help?

### If you can't find these sections:
1. Make sure you created a "Business" app (not "Consumer")
2. Ensure WhatsApp Business API product is added to your app
3. Check that your business account is verified
4. Try refreshing the page or logging out/in

### Still stuck?
- Check the full setup guide: `WHATSAPP_SETUP_GUIDE.md`
- Contact Meta Developer Support
- Join WhatsApp Business API community forums