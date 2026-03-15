const { pool } = require("../config/db");
const {
  sendRequestNotification,
  sendRequestDecisionNotification,
} = require("../config/mailer");

exports.sendRequest = async function sendRequest(req, res) {
  try {
    const { sender_id, receiver_id, skill } = req.body;

    if (!sender_id || !receiver_id || !skill) {
      return res.status(400).json({ message: "Sender, receiver, and skill are required." });
    }

    if (Number(sender_id) === Number(receiver_id)) {
      return res.status(400).json({ message: "You cannot send a request to yourself." });
    }

    const [existingRequest] = await pool.query(
      `SELECT id FROM requests
       WHERE sender_id = ? AND receiver_id = ? AND LOWER(skill) = LOWER(?) AND status IN ('pending', 'approved', 'meeting scheduled')`,
      [sender_id, receiver_id, skill.trim()]
    );

    if (existingRequest.length > 0) {
      return res.status(409).json({ message: "A request for this skill already exists." });
    }

    await pool.query(
      "INSERT INTO requests(sender_id, receiver_id, skill, status, meeting_link) VALUES(?, ?, ?, 'pending', NULL)",
      [sender_id, receiver_id, skill.trim()]
    );

    const [senderResult, receiverResult] = await Promise.all([
      pool.query("SELECT name, email FROM users WHERE id = ?", [sender_id]),
      pool.query("SELECT name, email FROM users WHERE id = ?", [receiver_id]),
    ]);

    const sender = senderResult[0][0];
    const receiver = receiverResult[0][0];

    if (sender && receiver) {
      try {
        const mailResult = await sendRequestNotification({
          receiverEmail: receiver.email,
          receiverName: receiver.name,
          senderName: sender.name,
          skill: skill.trim(),
        });
        if (!mailResult.sent) {
          console.warn("Request email skipped:", mailResult.reason);
        }
      } catch (mailError) {
        console.error("Request email error:", mailError.message);
      }
    }

    return res.status(201).json({ message: "Request sent successfully." });
  } catch (error) {
    return res.status(500).json({ message: "Unable to send request." });
  }
};

exports.getRequests = async function getRequests(req, res) {
  try {
    const userId = req.params.id;
    const [requests] = await pool.query(
      `SELECT
        requests.id,
        requests.sender_id,
        requests.receiver_id,
        requests.skill,
        requests.status,
        requests.meeting_link,
        requests.learner_rating,
        requests.learner_review,
        sender.name AS sender_name,
        receiver.name AS receiver_name
      FROM requests
      JOIN users AS sender ON sender.id = requests.sender_id
      JOIN users AS receiver ON receiver.id = requests.receiver_id
      WHERE (requests.receiver_id = ? OR requests.sender_id = ?)
        AND requests.status <> 'finished'
      ORDER BY requests.id DESC`,
      [userId, userId]
    );

    return res.json({
      incoming: requests.filter((item) => Number(item.receiver_id) === Number(userId)),
      outgoing: requests.filter((item) => Number(item.sender_id) === Number(userId)),
    });
  } catch (error) {
    return res.status(500).json({ message: "Unable to fetch requests." });
  }
};

exports.finishRequest = async function finishRequest(req, res) {
  try {
    const { id, learner_id, rating, review } = req.body;

    if (!id || !learner_id || !rating) {
      return res.status(400).json({ message: "Class id, learner, and rating are required." });
    }

    const numericRating = Number(rating);
    if (Number.isNaN(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ message: "Rating must be between 1 and 5." });
    }

    const [requests] = await pool.query("SELECT * FROM requests WHERE id = ?", [id]);

    if (!requests.length) {
      return res.status(404).json({ message: "Class request not found." });
    }

    const request = requests[0];

    if (Number(request.sender_id) !== Number(learner_id)) {
      return res.status(403).json({ message: "Only the learner can finish and rate this class." });
    }

    await pool.query(
      `UPDATE requests
       SET status = 'finished',
           learner_rating = ?,
           learner_review = ?,
           finished_at = NOW()
       WHERE id = ?`,
      [numericRating, review?.trim() || null, id]
    );

    return res.json({ message: "Class finished and rating submitted." });
  } catch (error) {
    return res.status(500).json({ message: "Unable to finish class." });
  }
};

exports.approveRequest = async function approveRequest(req, res) {
  try {
    const { id, meeting_link } = req.body;

    if (!id || !meeting_link) {
      return res.status(400).json({ message: "Request id and meeting link are required." });
    }

    const [requests] = await pool.query("SELECT * FROM requests WHERE id = ?", [id]);

    if (requests.length === 0) {
      return res.status(404).json({ message: "Request not found." });
    }

    const request = requests[0];
    const trimmedMeetingLink = meeting_link.trim();

    await pool.query(
      "UPDATE requests SET status = 'meeting scheduled', meeting_link = ? WHERE id = ?",
      [trimmedMeetingLink, id]
    );

    const [learnerResult, tutorResult] = await Promise.all([
      pool.query("SELECT name, email FROM users WHERE id = ?", [request.sender_id]),
      pool.query("SELECT name, email FROM users WHERE id = ?", [request.receiver_id]),
    ]);

    const learner = learnerResult[0][0];
    const tutor = tutorResult[0][0];

    if (learner && tutor) {
      try {
        const mailResult = await sendRequestDecisionNotification({
          learnerEmail: learner.email,
          learnerName: learner.name,
          tutorName: tutor.name,
          skill: request.skill,
          status: "approved",
          meetingLink: trimmedMeetingLink,
        });
        if (!mailResult.sent) {
          console.warn("Approval email skipped:", mailResult.reason);
        }
      } catch (mailError) {
        console.error("Approval email error:", mailError.message);
      }
    }

    return res.json({ message: "Request approved and meeting scheduled." });
  } catch (error) {
    return res.status(500).json({ message: "Unable to approve request." });
  }
};

exports.rejectRequest = async function rejectRequest(req, res) {
  try {
    const { id } = req.body;

    if (!id) {
      return res.status(400).json({ message: "Request id is required." });
    }

    const [requests] = await pool.query("SELECT * FROM requests WHERE id = ?", [id]);

    if (requests.length === 0) {
      return res.status(404).json({ message: "Request not found." });
    }

    const request = requests[0];

    await pool.query(
      "UPDATE requests SET status = 'rejected', meeting_link = NULL WHERE id = ?",
      [id]
    );

    const [learnerResult, tutorResult] = await Promise.all([
      pool.query("SELECT name, email FROM users WHERE id = ?", [request.sender_id]),
      pool.query("SELECT name, email FROM users WHERE id = ?", [request.receiver_id]),
    ]);

    const learner = learnerResult[0][0];
    const tutor = tutorResult[0][0];

    if (learner && tutor) {
      try {
        const mailResult = await sendRequestDecisionNotification({
          learnerEmail: learner.email,
          learnerName: learner.name,
          tutorName: tutor.name,
          skill: request.skill,
          status: "rejected",
        });
        if (!mailResult.sent) {
          console.warn("Rejection email skipped:", mailResult.reason);
        }
      } catch (mailError) {
        console.error("Rejection email error:", mailError.message);
      }
    }

    return res.json({ message: "Request rejected." });
  } catch (error) {
    return res.status(500).json({ message: "Unable to reject request." });
  }
};
