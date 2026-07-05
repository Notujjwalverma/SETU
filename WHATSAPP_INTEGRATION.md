# WhatsApp Integration for SETU Civic Portal

This document explains how to set up and use the WhatsApp Business API integration for complaint raising and tracking via WhatsApp.

## Features

🤖 **Automated Chatbot**: Interactive conversation flow for complaint submission
📱 **Multi-language Support**: Hindi and English support
🔍 **Complaint Tracking**: Check status using complaint ID via WhatsApp
📢 **Status Updates**: Automatic notifications when complaint status changes
🛡️ **State Management**: Maintains conversation context for multi-step processes

## User Flow

### 1. Starting a Conversation
Users can send "Hi" or "Hello" to the WhatsApp number to start the conversation.

### 2. Main Menu Options
```
🙏 नमस्ते! SETU झारखंड सिविक पोर्टल में आपका स्वागत है।

मैं आपकी सहायता कैसे कर सकता हूँ?

1️⃣ नई शिकायत दर्ज करें
2️⃣ शिकायत की स्थिति देखें  
3️⃣ सहायता और जानकारी

कृपया अपना विकल्प चुनें या संबंधित नंबर भेजें।
```

### 3. Complaint Registration Flow
When user selects option 1 or types "शिकायत" or "complaint":

1. **Title**: Ask for complaint title/subject
2. **Description**: Ask for detailed description
3. **Category**: Select from 6 categories:
   - सड़क और परिवहन (Road & Transport)
   - जल आपूर्ति (Water Supply)
   - बिजली (Electricity)
   - कचरा प्रबंधन (Waste Management)
   - सफाई व्यवस्था (Sanitation)
   - अन्य (Others)
4. **Address**: Full address/location
5. **City**: City name
6. **Name**: Reporter's name
7. **Confirmation**: Complaint created with ID

### 4. Complaint Tracking Flow
When user selects option 2 or types "ट्रैक" or "track":

1. Ask for complaint ID (format: JH2024123456)
2. Validate ID format
3. Display complete complaint details and status history

### 5. Help & Information
Provides comprehensive information about the portal, services, and contact details.

## Technical Implementation

### Architecture

```
WhatsApp Business API
        ↓
    Webhook URL
        ↓
  WhatsApp Service
        ↓
  Conversation State
        ↓
   Storage Layer
```

### Key Components

1. **WhatsApp Service** (`server/lib/whatsapp-service.ts`)
   - Handles message processing
   - Manages conversation state
   - Integrates with Facebook Graph API

2. **Webhook Routes** (`server/routes.ts`)
   - Webhook verification (GET)
   - Message processing (POST)
   - Simple webhook for testing

3. **Conversation State Management**
   - Tracks user flow progress
   - Stores temporary data
   - Auto-cleanup after 30 minutes

## Setup Instructions

### 1. WhatsApp Business API Setup

1. **Create Facebook Business Account**
   - Go to [Facebook Business Manager](https://business.facebook.com/)
   - Create or use existing business account

2. **Create WhatsApp Business API Application**
   - Navigate to Meta for Developers
   - Create new app with WhatsApp Business API
   - Get your Access Token and Phone Number ID

3. **Configure Webhook**
   - Set webhook URL: `https://your-domain.com/api/whatsapp/webhook`
   - Use verification token from environment variables
   - Subscribe to `messages` events

### 2. Environment Configuration

Copy `.env.example` to `.env` and configure:

```env
# WhatsApp Business API Configuration
WHATSAPP_ACCESS_TOKEN=your_whatsapp_access_token_here
WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id_here
WHATSAPP_VERIFY_TOKEN=setu_whatsapp_webhook_token
WHATSAPP_API_URL=https://graph.facebook.com/v18.0
```

### 3. Webhook Verification

The system supports webhook verification automatically:
- GET `/api/whatsapp/webhook` - Webhook verification
- POST `/api/whatsapp/webhook` - Message processing

### 4. Testing Without API

For development/testing without WhatsApp API:
- Service runs in mock mode when credentials not provided
- Use POST `/api/whatsapp/webhook/simple` for testing
- Messages are logged to console

## API Endpoints

### Webhook Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/whatsapp/webhook` | Webhook verification |
| POST | `/api/whatsapp/webhook` | Process WhatsApp messages |
| POST | `/api/whatsapp/webhook/simple` | Testing endpoint |

### Admin Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/whatsapp/requests` | Get WhatsApp requests |
| PUT | `/api/whatsapp/requests/:id/status` | Update request status |

## Message Examples

### Complaint Creation Success
```
✅ आपकी शिकायत सफलतापूर्वक दर्ज हो गई है!

📋 शिकायत ID: JH2024123456
📝 विषय: सड़क पर गड्ढे
🏛️ स्थिति: Reported
📅 दिनांक: 20/09/2024

आप इस ID से अपनी शिकायत की स्थिति ट्रैक कर सकते हैं।

🔗 ऑनलाइन ट्रैक करें: https://setu.jharkhand.gov.in/track?id=JH2024123456
```

### Status Update Notification
```
📢 शिकायत अपडेट

🆔 शिकायत ID: JH2024123456
📝 विषय: सड़क पर गड्ढे
🏛️ नई स्थिति: Assigned
📅 अपडेट समय: 20/09/2024, 2:30:00 PM

🔗 विस्तार से देखें: https://setu.jharkhand.gov.in/track?id=JH2024123456
```

### Complaint Status Inquiry
```
📋 शिकायत विवरण

🆔 ID: JH2024123456
📝 विषय: सड़क पर गड्ढे
📂 श्रेणी: सड़क और परिवहन
🏛️ वर्तमान स्थिति: Assigned
📅 दर्ज दिनांक: 20/09/2024
📍 स्थान: Main Road, Ranchi

📚 स्थिति का इतिहास:

1. Reported
   📅 20/09/2024 10:30:00 AM
   📄 Complaint successfully submitted

2. Assigned  
   📅 20/09/2024 2:30:00 PM
   📄 Assigned to field staff
```

## Security & Privacy

### Data Protection
- Conversation state is temporary (30-minute timeout)
- Personal data is stored securely
- Phone numbers are validated and formatted

### Rate Limiting
- Automatic conversation cleanup
- Message processing validation
- Error handling and recovery

### Error Handling
- Graceful error messages in Hindi/English
- Fallback to help menu on errors
- Logging for debugging

## Monitoring & Analytics

### Logging
- All messages logged with timestamps
- Conversation flow tracking
- Error reporting and debugging

### Metrics
- Message processing success rate
- Complaint creation via WhatsApp
- User engagement analytics
- Response time monitoring

## Troubleshooting

### Common Issues

1. **Webhook Verification Failed**
   - Check WHATSAPP_VERIFY_TOKEN matches webhook setup
   - Ensure webhook URL is accessible

2. **Messages Not Processing**
   - Verify webhook subscription to 'messages' events
   - Check access token validity
   - Review server logs for errors

3. **Mock Mode Running**
   - Set WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID
   - Verify credentials are correct

### Debug Mode

Enable debug logging by setting environment variable:
```env
DEBUG=whatsapp:*
```

## Integration with Existing Features

### Complaint Management
- Automatic complaint creation
- Integration with existing storage system
- Priority assignment using AI
- Spam detection integration

### Status Updates
- Real-time notifications via WhatsApp
- Integration with admin status changes
- Multi-channel notification support

### User Management
- Phone number validation
- User identification and tracking
- Conversation history management

## Future Enhancements

### Planned Features
1. **Media Support**: Image/video attachment support
2. **Location Sharing**: GPS location integration  
3. **Voice Messages**: Audio complaint submission
4. **Rich Messages**: Interactive buttons and lists
5. **Multi-language**: Additional regional languages
6. **Analytics Dashboard**: WhatsApp metrics and insights

### API Extensions
1. **Bulk Messaging**: Mass status updates
2. **Template Messages**: Pre-approved message templates
3. **Chat Analytics**: Conversation flow analysis
4. **Integration APIs**: Third-party service integration

## Support & Maintenance

### Regular Tasks
- Monitor webhook health
- Update access tokens when expired
- Clean up old conversation states
- Review and optimize message templates

### Scaling Considerations
- Implement message queuing for high volume
- Add database persistence for conversation states
- Load balancing for webhook endpoints
- Caching for frequently accessed data

---

For technical support or questions about WhatsApp integration, contact the development team or refer to the main project documentation.