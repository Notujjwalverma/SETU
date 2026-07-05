import twilio from 'twilio';

export class TwilioService {
  private client: twilio.Twilio;
  private fromNumber: string;

  constructor() {
    // Twilio credentials - these should be in environment variables
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    this.fromNumber = process.env.TWILIO_PHONE_NUMBER || '+1234567890'; // Replace with your Twilio number

    if (!accountSid || !authToken || !accountSid.startsWith('AC')) {
      console.warn('⚠️ Twilio credentials not properly configured. SMS functionality disabled.');
      console.warn('Please set TWILIO_ACCOUNT_SID (starts with AC), TWILIO_AUTH_TOKEN, and TWILIO_PHONE_NUMBER in .env file');
      // Initialize with dummy credentials to prevent crashes, but mark as not configured
      this.client = null as any; // We'll check for null before using
    } else {
      this.client = twilio(accountSid, authToken);
      console.log('✅ Twilio SMS service initialized successfully');
    }
  }

  /**
   * Send OTP SMS to a phone number
   * @param phoneNumber - The recipient phone number (should include country code)
   * @param otp - The OTP code to send
   * @returns Promise<boolean> - Success status
   */
  async sendOTPSMS(phoneNumber: string, otp: string): Promise<boolean> {
    if (!this.client) {
      console.log(`⚠️ SMS service not configured. OTP for ${phoneNumber}: ${otp}`);
      return false;
    }

    try {
      // Format phone number - ensure it starts with country code
      const formattedNumber = this.formatPhoneNumber(phoneNumber);
      
      const message = `Your SETU verification code is: ${otp}. This code will expire in 5 minutes. Do not share this code with anyone.`;
      
      console.log(`📱 Sending OTP SMS to ${formattedNumber}`);
      
      const messageResponse = await this.client.messages.create({
        body: message,
        from: this.fromNumber,
        to: formattedNumber
      });

      console.log(`✅ SMS sent successfully. Message SID: ${messageResponse.sid}`);
      return true;

    } catch (error) {
      console.error('❌ Failed to send SMS:', error);
      
      // Log specific Twilio errors
      if (error instanceof Error) {
        console.error('Error message:', error.message);
      }
      
      return false;
    }
  }

  /**
   * Send complaint status update SMS
   * @param phoneNumber - The recipient phone number
   * @param complaintId - The complaint ID
   * @param status - The new status
   * @returns Promise<boolean> - Success status
   */
  async sendStatusUpdateSMS(phoneNumber: string, complaintId: string, status: string): Promise<boolean> {
    if (!this.client) {
      console.log(`⚠️ SMS service not configured. Would send status update for ${complaintId} to ${phoneNumber}`);
      return false;
    }

    try {
      const formattedNumber = this.formatPhoneNumber(phoneNumber);
      
      const statusMessages: Record<string, string> = {
        'Reported': 'आपकी शिकायत सफलतापूर्वक दर्ज हो गई है।',
        'Verified': 'आपकी शिकायत की जांच की जा चुकी है और इसे वैध पाया गया है।',
        'Assigned': 'आपकी शिकायत कार्य दल को सौंपी गई है और समाधान की दिशा में कार्य शुरू हो गया है।',
        'Resolved': 'आपकी शिकायत का समाधान हो गया है। धन्यवाद!'
      };

      const message = `SETU Update: ${statusMessages[status] || 'आपकी शिकायत की स्थिति अपडेट की गई है।'} शिकायत ID: ${complaintId}. Track: https://setu.jharkhand.gov.in/track?id=${complaintId}`;
      
      console.log(`📱 Sending status update SMS to ${formattedNumber}`);
      
      const messageResponse = await this.client.messages.create({
        body: message,
        from: this.fromNumber,
        to: formattedNumber
      });

      console.log(`✅ Status update SMS sent. Message SID: ${messageResponse.sid}`);
      return true;

    } catch (error) {
      console.error('❌ Failed to send status update SMS:', error);
      return false;
    }
  }

  /**
   * Format phone number to ensure it has proper country code
   * @param phoneNumber - Input phone number
   * @returns Formatted phone number with country code
   */
  private formatPhoneNumber(phoneNumber: string): string {
    // Remove any spaces, dashes, or parentheses
    let cleaned = phoneNumber.replace(/[\s\-\(\)]/g, '');
    
    // If number starts with +, it already has country code
    if (cleaned.startsWith('+')) {
      return cleaned;
    }
    
    // If number starts with 91 (India country code), add +
    if (cleaned.startsWith('91') && cleaned.length === 12) {
      return '+' + cleaned;
    }
    
    // If number starts with 0, remove it and add India country code
    if (cleaned.startsWith('0')) {
      cleaned = cleaned.substring(1);
    }
    
    // If it's a 10-digit number, assume it's Indian and add country code
    if (cleaned.length === 10 && /^\d{10}$/.test(cleaned)) {
      return '+91' + cleaned;
    }
    
    // Return as is if we can't determine format
    return cleaned.startsWith('+') ? cleaned : '+' + cleaned;
  }

  /**
   * Check if Twilio service is properly configured
   * @returns boolean - Configuration status
   */
  public isConfigured(): boolean {
    return !!(this.client && process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_PHONE_NUMBER);
  }
}

// Export singleton instance
export const twilioService = new TwilioService();