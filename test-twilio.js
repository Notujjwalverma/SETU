// Test script to verify Twilio SMS functionality
// Run with: node test-twilio.js

require('dotenv').config();
const { twilioService } = require('./server/lib/twilio-service');

async function testTwilioIntegration() {
  console.log('🧪 Testing Twilio SMS Integration...\n');
  
  // Check if Twilio is configured
  console.log('📋 Configuration Check:');
  console.log(`Account SID: ${process.env.TWILIO_ACCOUNT_SID ? '✅ Set' : '❌ Missing'}`);
  console.log(`Auth Token: ${process.env.TWILIO_AUTH_TOKEN ? '✅ Set' : '❌ Missing'}`);
  console.log(`Phone Number: ${process.env.TWILIO_PHONE_NUMBER ? '✅ Set' : '❌ Missing'}`);
  console.log(`Is Configured: ${twilioService.isConfigured() ? '✅ Yes' : '❌ No'}\n`);
  
  if (!twilioService.isConfigured()) {
    console.log('❌ Twilio is not properly configured!');
    console.log('Please check your .env file and ensure all Twilio credentials are set.');
    return;
  }
  
  // Test phone number (replace with your test number)
  const testPhoneNumber = '+919761912282'; // Replace with your number for testing
  
  console.log('📱 Testing OTP SMS...');
  try {
    const otpResult = await twilioService.sendOTPSMS(testPhoneNumber, '123456');
    console.log(`OTP SMS Result: ${otpResult ? '✅ Success' : '❌ Failed'}\n`);
  } catch (error) {
    console.error('❌ OTP SMS Error:', error.message, '\n');
  }
  
  console.log('📱 Testing Status Update SMS...');
  try {
    const statusResult = await twilioService.sendStatusUpdateSMS(
      testPhoneNumber, 
      'JH2024123456', 
      'Reported'
    );
    console.log(`Status SMS Result: ${statusResult ? '✅ Success' : '❌ Failed'}\n`);
  } catch (error) {
    console.error('❌ Status SMS Error:', error.message, '\n');
  }
  
  console.log('🏁 Twilio test completed!');
}

// Run the test
testTwilioIntegration().catch(console.error);