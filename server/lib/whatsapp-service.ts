import axios from 'axios';
import { storage } from '../storage';
import { aiService } from './ai-service';

export interface WhatsAppMessage {
  id: string;
  from: string;
  to: string;
  text?: {
    body: string;
  };
  type: 'text' | 'image' | 'location' | 'button' | 'interactive';
  timestamp: string;
  context?: {
    from: string;
    id: string;
  };
}

export interface ConversationState {
  phoneNumber: string;
  currentFlow: 'complaint' | 'tracking' | 'help' | null;
  step: number;
  data: Record<string, any>;
  lastActivity: Date;
}

export class WhatsAppService {
  private apiUrl: string;
  private accessToken: string;
  private phoneNumberId: string;
  private verifyToken: string;
  private conversations = new Map<string, ConversationState>();

  constructor() {
    // WhatsApp Business API credentials
    this.apiUrl = process.env.WHATSAPP_API_URL || 'https://graph.facebook.com/v18.0';
    this.accessToken = process.env.WHATSAPP_ACCESS_TOKEN || '';
    this.phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID || '';
    this.verifyToken = process.env.WHATSAPP_VERIFY_TOKEN || 'setu_whatsapp_webhook_token';

    if (!this.accessToken || !this.phoneNumberId) {
      console.warn('⚠️ WhatsApp API credentials not configured. Set WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID');
    } else {
      console.log('✅ WhatsApp Business API service initialized');
    }
  }

  // Verify webhook token for WhatsApp
  verifyWebhook(mode: string, token: string, challenge: string): string | null {
    if (mode === 'subscribe' && token === this.verifyToken) {
      console.log('✅ WhatsApp webhook verified');
      return challenge;
    }
    console.log('❌ WhatsApp webhook verification failed');
    return null;
  }

  // Process incoming WhatsApp message
  async processMessage(message: WhatsAppMessage): Promise<void> {
    try {
      const phoneNumber = message.from;
      const messageText = message.text?.body || '';
      
      console.log(`📱 WhatsApp message from ${phoneNumber}: ${messageText}`);

      // Get or create conversation state
      let conversation = this.conversations.get(phoneNumber);
      if (!conversation) {
        conversation = {
          phoneNumber,
          currentFlow: null,
          step: 0,
          data: {},
          lastActivity: new Date()
        };
      } else {
        conversation.lastActivity = new Date();
      }

      // Process message based on current state
      await this.handleMessage(conversation, messageText);
      
      // Update conversation state
      this.conversations.set(phoneNumber, conversation);
      
      // Clean up old conversations (older than 30 minutes)
      this.cleanupOldConversations();
      
    } catch (error) {
      console.error('❌ Error processing WhatsApp message:', error);
    }
  }

  private async handleMessage(conversation: ConversationState, messageText: string): Promise<void> {
    const phoneNumber = conversation.phoneNumber;
    const lowerText = messageText.toLowerCase().trim();

    // Handle greeting and menu options
    if (!conversation.currentFlow || lowerText === 'मेनू' || lowerText === 'menu' || lowerText === 'hi' || lowerText === 'hello') {
      await this.sendWelcomeMessage(phoneNumber);
      conversation.currentFlow = null;
      conversation.step = 0;
      conversation.data = {};
      return;
    }

    // Handle menu selections
    if (conversation.currentFlow === null) {
      if (lowerText.includes('शिकायत') || lowerText.includes('complaint') || lowerText === '1') {
        await this.startComplaintFlow(conversation);
      } else if (lowerText.includes('ट्रैक') || lowerText.includes('track') || lowerText.includes('स्थिति') || lowerText === '2') {
        await this.startTrackingFlow(conversation);
      } else if (lowerText.includes('help') || lowerText.includes('मदद') || lowerText === '3') {
        await this.sendHelpMessage(phoneNumber);
      } else {
        await this.sendWelcomeMessage(phoneNumber);
      }
      return;
    }

    // Handle specific flows
    if (conversation.currentFlow === 'complaint') {
      await this.handleComplaintFlow(conversation, messageText);
    } else if (conversation.currentFlow === 'tracking') {
      await this.handleTrackingFlow(conversation, messageText);
    }
  }

  private async sendWelcomeMessage(phoneNumber: string): Promise<void> {
    const message = `🙏 नमस्ते! SETU झारखंड सिविक पोर्टल में आपका स्वागत है।

मैं आपकी सहायता कैसे कर सकता हूँ?

1️⃣ नई शिकायत दर्ज करें
2️⃣ शिकायत की स्थिति देखें  
3️⃣ सहायता और जानकारी

कृपया अपना विकल्प चुनें या संबंधित नंबर भेजें।

📞 हेल्पलाइन: 9761912282
🌐 वेबसाइट: https://setu.jharkhand.gov.in`;

    await this.sendMessage(phoneNumber, message);
  }

  private async startComplaintFlow(conversation: ConversationState): Promise<void> {
    conversation.currentFlow = 'complaint';
    conversation.step = 1;
    conversation.data = {};

    const message = `📝 नई शिकायत दर्ज करें

कृपया अपनी शिकायत का विषय/शीर्षक लिखें:
(उदाहरण: "सड़क पर गड्ढे" या "पानी की समस्या")`;

    await this.sendMessage(conversation.phoneNumber, message);
  }

  private async handleComplaintFlow(conversation: ConversationState, messageText: string): Promise<void> {
    const phoneNumber = conversation.phoneNumber;

    switch (conversation.step) {
      case 1: // Title
        if (messageText.trim().length < 5) {
          await this.sendMessage(phoneNumber, "कृपया कम से कम 5 अक्षरों का विषय लिखें।");
          return;
        }
        conversation.data.title = messageText.trim();
        conversation.step = 2;
        await this.sendMessage(phoneNumber, "✅ विषय सहेजा गया।\n\nअब कृपया समस्या का विस्तृत विवरण दें:");
        break;

      case 2: // Description
        if (messageText.trim().length < 10) {
          await this.sendMessage(phoneNumber, "कृपया कम से कम 10 अक्षरों में विस्तृत विवरण दें।");
          return;
        }
        conversation.data.description = messageText.trim();
        conversation.step = 3;
        
        const categoryMessage = `✅ विवरण सहेजा गया।\n\nकृपया समस्या की श्रेणी चुनें:\n\n1️⃣ सड़क और परिवहन\n2️⃣ जल आपूर्ति\n3️⃣ बिजली\n4️⃣ कचरा प्रबंधन\n5️⃣ सफाई व्यवस्था\n6️⃣ अन्य\n\nकृपया संख्या भेजें (1-6):`;
        
        await this.sendMessage(phoneNumber, categoryMessage);
        break;

      case 3: // Category
        const categories = {
          '1': 'सड़क और परिवहन',
          '2': 'जल आपूर्ति', 
          '3': 'बिजली',
          '4': 'कचरा प्रबंधन',
          '5': 'सफाई व्यवस्था',
          '6': 'अन्य'
        };

        if (!categories[messageText.trim()]) {
          await this.sendMessage(phoneNumber, "कृपया 1 से 6 के बीच एक वैध संख्या चुनें।");
          return;
        }

        conversation.data.category = categories[messageText.trim()];
        conversation.step = 4;
        await this.sendMessage(phoneNumber, `✅ श्रेणी: ${conversation.data.category}\n\nकृपया अपना पूरा पता/स्थान बताएं:`);
        break;

      case 4: // Address
        if (messageText.trim().length < 10) {
          await this.sendMessage(phoneNumber, "कृपया पूरा पता दें (कम से कम 10 अक्षर)।");
          return;
        }
        conversation.data.address = messageText.trim();
        conversation.step = 5;
        await this.sendMessage(phoneNumber, "✅ पता सहेजा गया।\n\nकृपया अपना शहर बताएं:");
        break;

      case 5: // City
        if (messageText.trim().length < 2) {
          await this.sendMessage(phoneNumber, "कृपया वैध शहर का नाम दें।");
          return;
        }
        conversation.data.city = messageText.trim();
        conversation.step = 6;
        await this.sendMessage(phoneNumber, "✅ शहर सहेजा गया।\n\nकृपया अपना नाम दें:");
        break;

      case 6: // Reporter Name
        if (messageText.trim().length < 2) {
          await this.sendMessage(phoneNumber, "कृपया वैध नाम दें।");
          return;
        }
        conversation.data.reporterName = messageText.trim();
        conversation.step = 7;
        
        // Create complaint
        await this.createComplaint(conversation);
        break;
    }
  }

  private async createComplaint(conversation: ConversationState): Promise<void> {
    const phoneNumber = conversation.phoneNumber;
    
    try {
      // Format phone number for storage
      const formattedPhone = phoneNumber.startsWith('+') ? phoneNumber : `+${phoneNumber}`;
      
      // Create complaint data
      const complaintData = {
        title: conversation.data.title,
        description: conversation.data.description,
        category: conversation.data.category,
        city: conversation.data.city,
        address: conversation.data.address,
        reporterName: conversation.data.reporterName,
        reporterPhone: formattedPhone,
        smsUpdates: true,
      };

      // Create complaint in storage
      const complaint = await storage.createComplaint(complaintData);
      
      // Store WhatsApp request
      await storage.createWhatsAppRequest({
        phoneNumber: formattedPhone,
        message: `Complaint created: ${conversation.data.title}`,
        requestType: 'complaint',
        status: 'processed',
        complaintId: complaint.id,
      });

      const successMessage = `✅ आपकी शिकायत सफलतापूर्वक दर्ज हो गई है!

📋 शिकायत ID: ${complaint.complaintId}
📝 विषय: ${complaint.title}
🏛️ स्थिति: ${complaint.status}
📅 दिनांक: ${new Date(complaint.createdAt).toLocaleDateString('hi-IN')}

आप इस ID से अपनी शिकायत की स्थिति ट्रैक कर सकते हैं।

🔗 ऑनलाइन ट्रैक करें: https://setu.jharkhand.gov.in/track?id=${complaint.complaintId}

आपको SMS अपडेट भी मिलते रहेंगे।

धन्यवाद! 🙏

मुख्य मेनू के लिए "मेनू" टाइप करें।`;

      await this.sendMessage(phoneNumber, successMessage);
      
      // Reset conversation
      conversation.currentFlow = null;
      conversation.step = 0;
      conversation.data = {};

    } catch (error) {
      console.error('❌ Error creating complaint via WhatsApp:', error);
      await this.sendMessage(phoneNumber, `❌ शिकायत दर्ज करने में त्रुटि हुई। कृपया बाद में पुनः प्रयास करें।\n\n📞 सहायता के लिए: 9761912282`);
    }
  }

  private async startTrackingFlow(conversation: ConversationState): Promise<void> {
    conversation.currentFlow = 'tracking';
    conversation.step = 1;
    conversation.data = {};

    const message = `🔍 शिकायत की स्थिति देखें

कृपया अपनी शिकायत ID दर्ज करें:
(उदाहरण: JH2024123456)`;

    await this.sendMessage(conversation.phoneNumber, message);
  }

  private async handleTrackingFlow(conversation: ConversationState, messageText: string): Promise<void> {
    const phoneNumber = conversation.phoneNumber;
    const complaintId = messageText.trim().toUpperCase();

    // Validate complaint ID format
    if (!complaintId.match(/^JH\d{10}$/)) {
      await this.sendMessage(phoneNumber, "❌ गलत फॉर्मेट। कृपया सही शिकायत ID दें (उदाहरण: JH2024123456)");
      return;
    }

    try {
      // Get complaint details
      const complaint = await storage.getComplaint(complaintId);
      
      if (!complaint) {
        await this.sendMessage(phoneNumber, `❌ शिकायत ID "${complaintId}" नहीं मिली। कृपया सही ID जांचें।`);
        // Reset conversation
        conversation.currentFlow = null;
        conversation.step = 0;
        return;
      }

      // Get status history
      const statusHistory = await storage.getStatusHistory(complaintId);
      
      // Create status message
      let statusMessage = `📋 शिकायत विवरण\n\n`;
      statusMessage += `🆔 ID: ${complaint.complaintId}\n`;
      statusMessage += `📝 विषय: ${complaint.title}\n`;
      statusMessage += `📂 श्रेणी: ${complaint.category}\n`;
      statusMessage += `🏛️ वर्तमान स्थिति: ${complaint.status}\n`;
      statusMessage += `📅 दर्ज दिनांक: ${new Date(complaint.createdAt).toLocaleDateString('hi-IN')}\n`;
      statusMessage += `📍 स्थान: ${complaint.address}, ${complaint.city}\n\n`;

      // Add status history
      if (statusHistory.length > 0) {
        statusMessage += `📚 स्थिति का इतिहास:\n\n`;
        statusHistory.reverse().forEach((history, index) => {
          const date = new Date(history.createdAt).toLocaleDateString('hi-IN');
          const time = new Date(history.createdAt).toLocaleTimeString('hi-IN');
          statusMessage += `${index + 1}. ${history.status}\n`;
          statusMessage += `   📅 ${date} ${time}\n`;
          if (history.description) {
            statusMessage += `   📄 ${history.description}\n`;
          }
          statusMessage += `\n`;
        });
      }

      statusMessage += `🔗 ऑनलाइन देखें: https://setu.jharkhand.gov.in/track?id=${complaintId}\n\n`;
      statusMessage += `मुख्य मेनू के लिए "मेनू" टाइप करें।`;

      await this.sendMessage(phoneNumber, statusMessage);

      // Store tracking request
      await storage.createWhatsAppRequest({
        phoneNumber,
        message: `Tracked complaint: ${complaintId}`,
        requestType: 'tracking',
        status: 'processed',
        complaintId: complaint.id,
      });

      // Reset conversation
      conversation.currentFlow = null;
      conversation.step = 0;
      conversation.data = {};

    } catch (error) {
      console.error('❌ Error tracking complaint via WhatsApp:', error);
      await this.sendMessage(phoneNumber, `❌ शिकायत की जानकारी प्राप्त करने में त्रुटि हुई।\n\n📞 सहायता के लिए: 9761912282`);
    }
  }

  private async sendHelpMessage(phoneNumber: string): Promise<void> {
    const helpMessage = `ℹ️ सहायता और जानकारी

🏛️ SETU - झारखंड सिविक पोर्टल
आपकी सिविक समस्याओं का डिजिटल समाधान

📋 आप यहाँ क्या कर सकते हैं:
• नई शिकायत दर्ज करना
• शिकायत की स्थिति देखना
• अपडेट प्राप्त करना

🏷️ शिकायत की श्रेणियां:
• सड़क और परिवहन
• जल आपूर्ति
• बिजली की समस्याएं
• कचरा प्रबंधन
• सफाई व्यवस्था
• अन्य नागरिक समस्याएं

📞 संपर्क जानकारी:
हेल्पलाइन: 9761912282
ईमेल: setu@jharkhand.gov.in

🌐 वेबसाइट: https://setu.jharkhand.gov.in

🕐 कार्य समय:
सोमवार - शुक्रवार: 9:00 AM - 6:00 PM
शनिवार: 9:00 AM - 1:00 PM

मुख्य मेनू के लिए "मेनू" टाइप करें।`;

    await this.sendMessage(phoneNumber, helpMessage);
  }

  private async sendMessage(phoneNumber: string, message: string): Promise<void> {
    if (!this.accessToken || !this.phoneNumberId) {
      console.log(`📱 [WhatsApp Mock] To ${phoneNumber}: ${message}`);
      return;
    }

    try {
      const response = await axios.post(
        `${this.apiUrl}/${this.phoneNumberId}/messages`,
        {
          messaging_product: 'whatsapp',
          to: phoneNumber,
          text: {
            body: message
          },
          type: 'text'
        },
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      console.log(`✅ WhatsApp message sent to ${phoneNumber}`);
    } catch (error) {
      console.error('❌ Failed to send WhatsApp message:', error);
      throw error;
    }
  }

  private cleanupOldConversations(): void {
    const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000);
    
    for (const [phoneNumber, conversation] of this.conversations.entries()) {
      if (conversation.lastActivity < thirtyMinutesAgo) {
        this.conversations.delete(phoneNumber);
        console.log(`🧹 Cleaned up old conversation for ${phoneNumber}`);
      }
    }
  }

  // Send proactive updates (for complaint status changes)
  async sendComplaintUpdate(phoneNumber: string, complaint: any, newStatus: string): Promise<void> {
    const message = `📢 शिकायत अपडेट

🆔 शिकायत ID: ${complaint.complaintId}
📝 विषय: ${complaint.title}
🏛️ नई स्थिति: ${newStatus}
📅 अपडेट समय: ${new Date().toLocaleString('hi-IN')}

🔗 विस्तार से देखें: https://setu.jharkhand.gov.in/track?id=${complaint.complaintId}

धन्यवाद!
SETU झारखंड सिविक पोर्टल`;

    await this.sendMessage(phoneNumber, message);
  }

  // Check if service is configured
  isConfigured(): boolean {
    return !!(this.accessToken && this.phoneNumberId);
  }
}

export const whatsappService = new WhatsAppService();