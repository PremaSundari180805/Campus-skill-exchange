const { pool } = require("../config/db");

function sanitizeUser(user) {
  const { password, ...safeUser } = user;
  return safeUser;
}

async function getUserRating(userId) {
  const [rows] = await pool.query(
    `SELECT
      ROUND(AVG(learner_rating), 1) AS rating,
      COUNT(learner_rating) AS rating_count
     FROM requests
     WHERE receiver_id = ?
       AND status = 'finished'
       AND learner_rating IS NOT NULL`,
    [userId]
  );

  return {
    rating: rows[0]?.rating ? Number(rows[0].rating) : null,
    rating_count: rows[0]?.rating_count ? Number(rows[0].rating_count) : 0,
  };
}

exports.register = async function register(req, res) {
  try {
    const { name, dept, year, email, password } = req.body;

    if (!name || !dept || !year || !email || !password) {
      return res.status(400).json({ message: "All fields are required." });
    }

    const trimmedEmail = email.trim().toLowerCase();
    const [existingUsers] = await pool.query(
      "SELECT id FROM users WHERE email = ?",
      [trimmedEmail]
    );

    if (existingUsers.length > 0) {
      return res.status(409).json({ message: "Email already registered." });
    }

    const [result] = await pool.query(
      "INSERT INTO users(name, dept, year, email, password) VALUES(?,?,?,?,?)",
      [name.trim(), dept.trim(), year, trimmedEmail, password]
    );

    return res.status(201).json({
      message: "Registration successful. Please login.",
      userId: result.insertId,
    });
  } catch (error) {
    return res.status(500).json({ message: "Unable to register user." });
  }
};

exports.login = async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }

    const [users] = await pool.query(
      "SELECT * FROM users WHERE email = ? AND password = ?",
      [email.trim().toLowerCase(), password]
    );

    if (users.length === 0) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const user = sanitizeUser(users[0]);
    const [skills] = await pool.query(
      "SELECT id, skill FROM skills WHERE user_id = ? ORDER BY skill ASC",
      [user.id]
    );
    const ratingData = await getUserRating(user.id);

    return res.json({
      message: "Login successful.",
      user: { ...user, skills: skills.map((item) => item.skill), ...ratingData },
    });
  } catch (error) {
    return res.status(500).json({ message: "Unable to login." });
  }
};

exports.getUserById = async function getUserById(req, res) {
  try {
    const { id } = req.params;
    const [users] = await pool.query(
      "SELECT id, name, dept, year, email FROM users WHERE id = ?",
      [id]
    );

    if (users.length === 0) {
      return res.status(404).json({ message: "User not found." });
    }

    const [skills] = await pool.query(
      "SELECT id, skill FROM skills WHERE user_id = ? ORDER BY skill ASC",
      [id]
    );
    const ratingData = await getUserRating(id);

    return res.json({
      user: { ...users[0], skills: skills.map((item) => item.skill), ...ratingData },
    });
  } catch (error) {
    return res.status(500).json({ message: "Unable to fetch user profile." });
  }
};

exports.updateUser = async function updateUser(req, res) {
  try {
    const { id } = req.params;
    const { name, dept, year, email } = req.body;

    if (!name || !dept || !year || !email) {
      return res.status(400).json({ message: "All profile fields are required." });
    }

    const trimmedEmail = email.trim().toLowerCase();
    const [existingUsers] = await pool.query(
      "SELECT id FROM users WHERE email = ? AND id <> ?",
      [trimmedEmail, id]
    );

    if (existingUsers.length > 0) {
      return res.status(409).json({ message: "Another user already uses this email." });
    }

    await pool.query(
      "UPDATE users SET name = ?, dept = ?, year = ?, email = ? WHERE id = ?",
      [name.trim(), dept.trim(), year, trimmedEmail, id]
    );

    const [users] = await pool.query(
      "SELECT id, name, dept, year, email FROM users WHERE id = ?",
      [id]
    );
    const [skills] = await pool.query(
      "SELECT id, skill FROM skills WHERE user_id = ? ORDER BY skill ASC",
      [id]
    );
    const ratingData = await getUserRating(id);

    return res.json({
      message: "Profile updated successfully.",
      user: { ...users[0], skills: skills.map((item) => item.skill), ...ratingData },
    });
  } catch (error) {
    return res.status(500).json({ message: "Unable to update profile." });
  }
};
