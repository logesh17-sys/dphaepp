import twilio from 'twilio';

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;

// Export null if not configured to allow dev mode without crashing
export const twilioClient = accountSid && authToken 
  ? twilio(accountSid, authToken) 
  : null;
