const { pool } = require("../config/db");

exports.sendMessage = async function sendMessage(req, res) {
  try {
    const { sender_id, receiver_id, message } = req.body;

    if (!sender_id || !receiver_id || !message) {
      return res.status(400).json({ message: "Sender, receiver, and message are required." });
    }

    await pool.query(
      "INSERT INTO messages(sender_id, receiver_id, message) VALUES(?, ?, ?)",
      [sender_id, receiver_id, message.trim()]
    );

    return res.status(201).json({ message: "Message sent successfully." });
  } catch (error) {
    return res.status(500).json({ message: "Unable to send message." });
  }
};

exports.getMessages = async function getMessages(req, res) {
  try {
    const { sender, receiver } = req.params;

    await pool.query(
      `UPDATE messages
       SET is_read = 1
       WHERE sender_id = ? AND receiver_id = ? AND is_read = 0`,
      [receiver, sender]
    );

    const [messages] = await pool.query(
      `SELECT
        messages.id,
        messages.sender_id,
        messages.receiver_id,
        messages.message,
        messages.is_read
      FROM messages
      WHERE (sender_id = ? AND receiver_id = ?)
         OR (sender_id = ? AND receiver_id = ?)
      ORDER BY messages.id ASC`,
      [sender, receiver, receiver, sender]
    );

    return res.json({ messages });
  } catch (error) {
    return res.status(500).json({ message: "Unable to fetch messages." });
  }
};

exports.getUnreadCount = async function getUnreadCount(req, res) {
  try {
    const { userId } = req.params;

    const [rows] = await pool.query(
      `SELECT COUNT(*) AS unread_count
       FROM messages
       WHERE receiver_id = ? AND is_read = 0`,
      [userId]
    );

    return res.json({ unreadCount: Number(rows[0]?.unread_count || 0) });
  } catch (error) {
    return res.status(500).json({ message: "Unable to fetch unread count." });
  }
};

exports.markConversationRead = async function markConversationRead(req, res) {
  try {
    const { user_id, contact_id } = req.body;

    if (!user_id || !contact_id) {
      return res.status(400).json({ message: "User and contact are required." });
    }

    await pool.query(
      `UPDATE messages
       SET is_read = 1
       WHERE sender_id = ? AND receiver_id = ? AND is_read = 0`,
      [contact_id, user_id]
    );

    return res.json({ message: "Conversation marked as read." });
  } catch (error) {
    return res.status(500).json({ message: "Unable to mark messages as read." });
  }
};

exports.markAllRead = async function markAllRead(req, res) {
  try {
    const { user_id } = req.body;

    if (!user_id) {
      return res.status(400).json({ message: "User is required." });
    }

    await pool.query(
      `UPDATE messages
       SET is_read = 1
       WHERE receiver_id = ? AND is_read = 0`,
      [user_id]
    );

    return res.json({ message: "All messages marked as read." });
  } catch (error) {
    return res.status(500).json({ message: "Unable to mark all messages as read." });
  }
};
