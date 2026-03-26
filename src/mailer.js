const nodemailer = require("nodemailer");

const { email: emailConfig } = require("./config");

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function sendContactEmail({ name, email, phone, subject, message }) {
  if (!emailConfig.user || !emailConfig.pass) {
    const error = new Error("Email credentials are missing in the environment.");
    error.statusCode = 500;
    throw error;
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: emailConfig.user,
      pass: emailConfig.pass,
    },
  });

  const safeMessage = escapeHtml(message).replace(/\n/g, "<br>");

  await transporter.sendMail({
    from: `"Santhosh's Watch Collection" <${emailConfig.user}>`,
    to: emailConfig.user,
    replyTo: email,
    subject: `Store Contact: ${subject}`,
    text: [
      `Name: ${name}`,
      `Email: ${email}`,
      `Phone: ${phone || "Not provided"}`,
      "",
      message,
    ].join("\n"),
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1c241d;">
        <h2 style="margin-bottom: 8px;">New message from Santhosh's Watch Collection</h2>
        <p><strong>Name:</strong> ${escapeHtml(name)}</p>
        <p><strong>Email:</strong> ${escapeHtml(email)}</p>
        <p><strong>Phone:</strong> ${escapeHtml(phone || "Not provided")}</p>
        <p><strong>Subject:</strong> ${escapeHtml(subject)}</p>
        <p><strong>Message:</strong><br>${safeMessage}</p>
      </div>
    `,
  });
}

module.exports = {
  sendContactEmail,
};
