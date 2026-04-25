/**
 * server/services/mailer.ts
 * Helper to send emails using nodemailer.
 */

import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export async function sendOTPEmail(to: string, otp: string) {
  const mailOptions = {
    from: `"DPHePP Support" <${process.env.SMTP_USER || 'noreply@dphepp.com'}>`,
    to,
    subject: 'Verification Code - DPHePP Access Request',
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
        <h2 style="color: #ef4444;">DPHePP Medical Access</h2>
        <p>A doctor has requested access to your medical records. Please share the verification code below only if you are currently with the doctor.</p>
        <div style="background: #f9fafb; padding: 20px; text-align: center; border-radius: 8px; margin: 20px 0;">
          <span style="font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #111827;">${otp}</span>
        </div>
        <p style="color: #6b7280; font-size: 14px;">This code will expire in 10 minutes. If you did not request this, please ignore this email.</p>
        <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
        <p style="font-size: 12px; color: #9ca3af;">&copy; 2026 Digital Patient Health & e-Prescription Portal (DPHePP)</p>
      </div>
    `,
  };

  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log(`\n📧 [DEV MODE] Email OTP for ${to}: ${otp}\n`);
    return { sent: false, devMode: true };
  }

  try {
    await transporter.sendMail(mailOptions);
    return { sent: true };
  } catch (err: any) {
    console.error('❌ SMTP Error:', err.message);
    throw new Error(`Email delivery failed: ${err.message}`);
  }
}
