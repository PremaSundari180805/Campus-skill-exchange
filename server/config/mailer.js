const nodemailer = require("nodemailer");
require("./loadEnv");

function getTransporter() {
  const { MAIL_HOST, MAIL_PORT, MAIL_USER, MAIL_PASS } = process.env;

  if (!MAIL_HOST || !MAIL_PORT || !MAIL_USER || !MAIL_PASS) {
    return null;
  }

  return nodemailer.createTransport({
    host: MAIL_HOST,
    port: Number(MAIL_PORT),
    secure: Number(MAIL_PORT) === 465,
    auth: {
      user: MAIL_USER,
      pass: MAIL_PASS,
    },
  });
}

async function sendRequestNotification({ receiverEmail, receiverName, senderName, skill }) {
  const transporter = getTransporter();
  const configuredFrom = process.env.MAIL_FROM || "";
  const fromAddress =
    configuredFrom.includes("your_email@example.com") || !configuredFrom
      ? process.env.MAIL_USER
      : configuredFrom;

  if (!transporter || !fromAddress || !receiverEmail) {
    return { sent: false, reason: "Mail configuration missing." };
  }

  await transporter.verify();

  await transporter.sendMail({
    from: fromAddress,
    to: receiverEmail,
    subject: "New Campus Skill Exchange request",
    text: `${receiverName}, ${senderName} requested to learn ${skill} from you on Campus Skill Exchange Platform.`,
    html: `
      <div style="font-family: Arial, sans-serif; color: #10243e;">
        <h2>New Skill Request</h2>
        <p>Hello ${receiverName},</p>
        <p><strong>${senderName}</strong> requested to learn <strong>${skill}</strong> from you.</p>
        <p>Please login to the Campus Skill Exchange Platform and respond to the request.</p>
      </div>
    `,
  });

  return { sent: true };
}

async function sendRequestDecisionNotification({
  learnerEmail,
  learnerName,
  tutorName,
  skill,
  status,
  meetingLink,
}) {
  const transporter = getTransporter();
  const configuredFrom = process.env.MAIL_FROM || "";
  const fromAddress =
    configuredFrom.includes("your_email@example.com") || !configuredFrom
      ? process.env.MAIL_USER
      : configuredFrom;

  if (!transporter || !fromAddress || !learnerEmail) {
    return { sent: false, reason: "Mail configuration missing." };
  }

  await transporter.verify();

  const normalizedStatus = status === "approved" ? "approved" : "rejected";
  const subject =
    normalizedStatus === "approved"
      ? "Your Campus Skill Exchange request was approved"
      : "Your Campus Skill Exchange request was rejected";
  const text =
    normalizedStatus === "approved"
      ? `${learnerName}, ${tutorName} approved your request to learn ${skill}. Meeting link: ${meetingLink}`
      : `${learnerName}, ${tutorName} rejected your request to learn ${skill} on Campus Skill Exchange Platform.`;
  const html =
    normalizedStatus === "approved"
      ? `
      <div style="font-family: Arial, sans-serif; color: #10243e;">
        <h2>Request Approved</h2>
        <p>Hello ${learnerName},</p>
        <p><strong>${tutorName}</strong> approved your request to learn <strong>${skill}</strong>.</p>
        <p>Your meeting link: <a href="${meetingLink}">${meetingLink}</a></p>
        <p>Please login to the Campus Skill Exchange Platform for more details.</p>
      </div>
    `
      : `
      <div style="font-family: Arial, sans-serif; color: #10243e;">
        <h2>Request Rejected</h2>
        <p>Hello ${learnerName},</p>
        <p><strong>${tutorName}</strong> rejected your request to learn <strong>${skill}</strong>.</p>
        <p>Please login to the Campus Skill Exchange Platform to explore other available skills.</p>
      </div>
    `;

  await transporter.sendMail({
    from: fromAddress,
    to: learnerEmail,
    subject,
    text,
    html,
  });

  return { sent: true };
}

module.exports = { sendRequestNotification, sendRequestDecisionNotification };
