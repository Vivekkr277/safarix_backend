import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 465,
  secure: true,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS, // App Password
  },
});

export default async function sendEmail(to, subject, messageHTML, messageText) {
  await transporter.sendMail({
    from: `"Safarix Travels" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    text: messageText || "",
    html: messageHTML || "",
  });
}
