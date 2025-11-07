import nodemailer from "nodemailer";

// Create reusable transporter (only once)
const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 465,
  secure: true,
  auth: {
    user: "rohit.fablead@gmail.com", 
    pass: "vqqe adhg kyxx ficu",
  },
});

/**
 * Send an email
 * @param {string} to - Recipient email
 * @param {string} subject - Email subject
 * @param {string} text - Plain text message
 * @param {string} [html] - Optional HTML content
 */
export const sendEmail = async ({ to, subject, text, html }) => {
  try {
    const mailOptions = {
      from: `"Library Management" rohit.fablead@gmail.com`,
      to,
      subject,
      text,
      html: html || null, // optional HTML
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`✅ Email sent to ${to} | Message ID: ${info.messageId}`);
    return info;
  } catch (err) {
    console.error(`❌ Failed to send email to ${to}:`, err.message);
    throw err; // throw error so caller can handle it
  }
};
