import nodemailer from 'nodemailer';
import config from '../config/config.js';

// Create transporter
const transporter = nodemailer.createTransport({
    host: config.email.host,
    port: config.email.port,
    secure: false, // true for 465, false for other ports
    auth: {
        user: config.email.user,
        pass: config.email.password,
    },
});

/**
 * Send email
 * @param {Object} options - Email options
 */
const sendEmail = async (options) => {
    const mailOptions = {
        from: config.email.from,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        console.log('Email sent:', info.messageId);
        return info;
    } catch (error) {
        console.error('Email sending failed:', error);
        throw new Error('Failed to send email');
    }
};

/**
 * Send email verification
 */
export const sendVerificationEmail = async (user, token) => {
    const verificationUrl = `${config.clientUrl}/verify-email?token=${token}`;

    const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #000; color: #CDFF00; padding: 20px; text-align: center; }
        .content { padding: 30px; background: #f9f9f9; }
        .button { display: inline-block; padding: 12px 30px; background: #CDFF00; color: #000; text-decoration: none; border-radius: 5px; font-weight: bold; }
        .footer { padding: 20px; text-align: center; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Skillify</h1>
        </div>
        <div class="content">
          <h2>Welcome to Skillify, ${user.name}!</h2>
          <p>Thank you for registering. Please verify your email address to activate your account.</p>
          <p style="text-align: center; margin: 30px 0;">
            <a href="${verificationUrl}" class="button">Verify Email</a>
          </p>
          <p>Or copy and paste this link into your browser:</p>
          <p style="word-break: break-all; color: #666;">${verificationUrl}</p>
          <p>This link will expire in 24 hours.</p>
        </div>
        <div class="footer">
          <p>&copy; ${new Date().getFullYear()} Skillify. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `;

    await sendEmail({
        to: user.email,
        subject: 'Verify Your Email - Skillify',
        html,
    });
};

/**
 * Send password reset email
 */
export const sendPasswordResetEmail = async (user, token) => {
    const resetUrl = `${config.clientUrl}/reset-password?token=${token}`;

    const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #000; color: #CDFF00; padding: 20px; text-align: center; }
        .content { padding: 30px; background: #f9f9f9; }
        .button { display: inline-block; padding: 12px 30px; background: #CDFF00; color: #000; text-decoration: none; border-radius: 5px; font-weight: bold; }
        .footer { padding: 20px; text-align: center; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Skillify</h1>
        </div>
        <div class="content">
          <h2>Password Reset Request</h2>
          <p>Hi ${user.name},</p>
          <p>We received a request to reset your password. Click the button below to create a new password:</p>
          <p style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}" class="button">Reset Password</a>
          </p>
          <p>Or copy and paste this link into your browser:</p>
          <p style="word-break: break-all; color: #666;">${resetUrl}</p>
          <p>This link will expire in 1 hour.</p>
          <p>If you didn't request a password reset, please ignore this email.</p>
        </div>
        <div class="footer">
          <p>&copy; ${new Date().getFullYear()} Skillify. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `;

    await sendEmail({
        to: user.email,
        subject: 'Reset Your Password - Skillify',
        html,
    });
};

/**
 * Send welcome email
 */
export const sendWelcomeEmail = async (user) => {
    const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #000; color: #CDFF00; padding: 20px; text-align: center; }
        .content { padding: 30px; background: #f9f9f9; }
        .button { display: inline-block; padding: 12px 30px; background: #CDFF00; color: #000; text-decoration: none; border-radius: 5px; font-weight: bold; }
        .footer { padding: 20px; text-align: center; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Skillify</h1>
        </div>
        <div class="content">
          <h2>Welcome to Skillify!</h2>
          <p>Hi ${user.name},</p>
          <p>Your email has been verified successfully. You're all set to start your learning journey!</p>
          <p style="text-align: center; margin: 30px 0;">
            <a href="${config.clientUrl}/courses" class="button">Browse Courses</a>
          </p>
          <p>Happy learning!</p>
        </div>
        <div class="footer">
          <p>&copy; ${new Date().getFullYear()} Skillify. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `;

    await sendEmail({
        to: user.email,
        subject: 'Welcome to Skillify!',
        html,
    });
};

/**
 * Send enrollment confirmation
 */
export const sendEnrollmentEmail = async (user, course) => {
    const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #000; color: #CDFF00; padding: 20px; text-align: center; }
        .content { padding: 30px; background: #f9f9f9; }
        .button { display: inline-block; padding: 12px 30px; background: #CDFF00; color: #000; text-decoration: none; border-radius: 5px; font-weight: bold; }
        .footer { padding: 20px; text-align: center; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Skillify</h1>
        </div>
        <div class="content">
          <h2>Enrollment Confirmed!</h2>
          <p>Hi ${user.name},</p>
          <p>You've successfully enrolled in <strong>${course.title}</strong>!</p>
          <p style="text-align: center; margin: 30px 0;">
            <a href="${config.clientUrl}/student/courses/${course._id}" class="button">Start Learning</a>
          </p>
          <p>Happy learning!</p>
        </div>
        <div class="footer">
          <p>&copy; ${new Date().getFullYear()} Skillify. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `;

    await sendEmail({
        to: user.email,
        subject: `Enrollment Confirmed - ${course.title}`,
        html,
    });
};

export default sendEmail;
