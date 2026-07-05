# WhatsApp Business API Setup Guide

This guide will help you obtain the required WhatsApp Business API credentials for the SETU Civic Portal.

## Required Credentials

You need these three values for your `.env` file:
```env
WHATSAPP_ACCESS_TOKEN=your_token_here
WHATSAPP_PHONE_NUMBER_ID=your_phone_id_here
WHATSAPP_VERIFY_TOKEN=setu_whatsapp_webhook_token
```

---

## Step-by-Step Setup Process

### Step 1: Create Facebook Business Account

1. **Go to Facebook Business Manager**
   - Visit: https://business.facebook.com/
   - Click "Create Account" or "Sign In" if you have one

2. **Set up Business Account**
   - Enter your business name: "SETU Jharkhand Civic Portal"
   - Enter your business email
   - Complete the business verification process

### Step 2: Create WhatsApp Business Application

1. **Go to Meta for Developers**
   - Visit: https://developers.facebook.com/
   - Sign in with your Facebook account

2. **Create New App**
   - Click "Create App"
   - Select "Business" as app type
   - Click "Next"

3. **App Details**
   - **App Name**: "SETU Civic Portal WhatsApp"
   - **Business Account**: Select your business account
   - Click "Create App"

### Step 3: Add WhatsApp Business API Product

1. **In your App Dashboard**
   - Find "WhatsApp Business API" product
   - Click "Set Up" or "Add to App"

2. **Configure WhatsApp Product**
   - Accept the terms and conditions
   - Complete the setup flow

### Step 4: Get Your Phone Number ID

1. **In WhatsApp Business API Configuration**
   - Go to "Getting Started" section
   - Look for "From Phone Number ID"
   - **Copy this ID** - this is your `WHATSAPP_PHONE_NUMBER_ID`

   Example: `123456789012345`

### Step 5: Get Your Access Token

1. **Temporary Access Token (for Testing)**
   - In the "Getting Started" section
   - Look for "Temporary Access Token"
   - Click "Generate" or copy existing token
   - **Copy this token** - this is your `WHATSAPP_ACCESS_TOKEN`

   Example: `EAABwDfvLq8cBAxxxxxxxxxxxxxxx`

2. **Permanent Access Token (for Production)**
   - Go to "System Users" in Business Manager
   - Create a system user for your app
   - Generate a permanent token with WhatsApp Business API permissions

### Step 6: Configure Your Phone Number

1. **Add Phone Number**
   - In WhatsApp Business API settings
   - Click "Add Phone Number"
   - Enter your business phone number: `+919761912282`
   - Verify the number via SMS/Call

2. **Phone Number Status**
   - Make sure status shows "Verified"
   - Note down the Phone Number ID

### Step 7: Set Up Webhook

1. **Webhook Configuration**
   - In WhatsApp Business API settings
   - Go to "Webhooks" section
   - Enter webhook URL: `https://your-domain.com/api/whatsapp/webhook`
   - Enter verify token: `setu_whatsapp_webhook_token` (you create this)

2. **Subscribe to Events**
   - Select "messages" event
   - Save the configuration

### Step 8: Your Final Configuration

After completing all steps, your `.env` file should look like:

```env
# WhatsApp Business API Configuration
WHATSAPP_ACCESS_TOKEN=EAABwDfvLq8cBAxxxxxxxxxxxxxxx
WHATSAPP_PHONE_NUMBER_ID=123456789012345
WHATSAPP_VERIFY_TOKEN=setu_whatsapp_webhook_token
WHATSAPP_API_URL=https://graph.facebook.com/v18.0
```

---

## Detailed Breakdown of Each Credential

### 1. WHATSAPP_ACCESS_TOKEN

**What it is**: Authentication token to access WhatsApp Business API

**Where to find**:
- Meta for Developers → Your App → WhatsApp → Getting Started
- Look for "Temporary Access Token" section
- For production: Use System Users to generate permanent token

**Format**: `EAABwDfvLq8cBAxxxxxxxxxxxxxxx`

### 2. WHATSAPP_PHONE_NUMBER_ID

**What it is**: Unique ID for your WhatsApp Business phone number

**Where to find**:
- Meta for Developers → Your App → WhatsApp → Getting Started
- Look for "From Phone Number ID" section
- This is NOT your actual phone number, but an ID assigned by Meta

**Format**: `123456789012345` (numeric ID)

### 3. WHATSAPP_VERIFY_TOKEN

**What it is**: Secret token you create for webhook verification

**How to set**:
- You create this yourself (any secure string)
- Use: `setu_whatsapp_webhook_token`
- Must match what you enter in webhook configuration

**Format**: Any string you choose, e.g., `setu_whatsapp_webhook_token`

---

## Troubleshooting Common Issues

### Issue 1: Can't Find WhatsApp Business API
**Solution**: 
- Make sure you created a "Business" app type
- WhatsApp Business API is only available for business apps

### Issue 2: Phone Number Verification Failed
**Solution**:
- Use a real phone number you can access
- Make sure the number isn't already used with another WhatsApp account
- Try verification via call instead of SMS

### Issue 3: Access Token Expired
**Solution**:
- Temporary tokens expire after 24 hours
- Generate permanent tokens using System Users for production
- Set up token refresh automation for production

### Issue 4: Webhook Verification Failed
**Solution**:
- Make sure your server is running and accessible
- Verify the webhook URL is correct: `https://your-domain.com/api/whatsapp/webhook`
- Check that WHATSAPP_VERIFY_TOKEN matches exactly

---

## Testing Your Setup

### Test 1: Configuration Check
```bash
# Check if credentials are set in your .env file
cat .env | grep WHATSAPP
```

### Test 2: API Connection Test
Use this curl command to test your access token:

```bash
curl -X GET \
  "https://graph.facebook.com/v18.0/YOUR_PHONE_NUMBER_ID" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

### Test 3: Send Test Message
```bash
curl -X POST \
  "https://graph.facebook.com/v18.0/YOUR_PHONE_NUMBER_ID/messages" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "messaging_product": "whatsapp",
    "to": "919761912282",
    "type": "text",
    "text": {
      "body": "Hello from SETU Portal!"
    }
  }'
```

---

## Security Best Practices

### 1. Token Security
- Never commit tokens to version control
- Use environment variables only
- Rotate tokens regularly in production

### 2. Webhook Security
- Use HTTPS for webhook URLs
- Implement proper request validation
- Log all webhook activities

### 3. Phone Number Management
- Verify phone number ownership
- Keep number status active
- Monitor usage limits

---

## Production Considerations

### 1. Business Verification
- Complete Meta Business Verification for higher limits
- Provide business documentation
- Can take 1-3 business days

### 2. Rate Limits
- Free tier: 1,000 messages per month
- Business verification increases limits
- Monitor usage and upgrade as needed

### 3. Message Templates
- Create approved message templates for notifications
- Required for proactive messaging (non-reply messages)
- Submit templates for approval

---

## Quick Reference

| Credential | Location | Example Format |
|------------|----------|----------------|
| Access Token | App Dashboard → WhatsApp → Getting Started | `EAABwDfvLq8cBAxxxxx` |
| Phone Number ID | App Dashboard → WhatsApp → Getting Started | `123456789012345` |
| Verify Token | Your choice (set in webhook config) | `setu_whatsapp_webhook_token` |

---

## Support Resources

- **Meta for Developers**: https://developers.facebook.com/docs/whatsapp
- **WhatsApp Business API Guide**: https://developers.facebook.com/docs/whatsapp/getting-started
- **Graph API Explorer**: https://developers.facebook.com/tools/explorer/
- **Business Manager Help**: https://www.facebook.com/business/help

---

**Need Help?** If you encounter issues:
1. Check Meta for Developers documentation
2. Verify your business account status
3. Ensure all prerequisites are met
4. Contact Meta Business Support if needed

The WhatsApp integration will work in mock mode without these credentials, but you'll need them for actual WhatsApp message sending and receiving.