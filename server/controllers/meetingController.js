const { pool } = require("../config/db");

exports.getMeetings = async function getMeetings(req, res) {
  try {
    const { userId } = req.params;

    const [meetings] = await pool.query(
      `SELECT
        requests.id,
        requests.sender_id AS user_a,
        requests.receiver_id AS user_b,
        requests.skill,
        requests.meeting_link,
        COALESCE(userA.name, 'Student') AS user_a_name,
        COALESCE(userB.name, 'Student') AS user_b_name
      FROM requests
      LEFT JOIN users AS userA ON userA.id = requests.sender_id
      LEFT JOIN users AS userB ON userB.id = requests.receiver_id
      WHERE (requests.sender_id = ? OR requests.receiver_id = ?)
        AND requests.status = 'meeting scheduled'
        AND requests.meeting_link IS NOT NULL
        AND requests.meeting_link <> ''
      ORDER BY requests.id DESC`,
      [userId, userId]
    );

    return res.json({ meetings });
  } catch (error) {
    console.error("Meetings fetch error:", error.message);
    return res.json({ meetings: [] });
  }
};
