const { pool } = require("../config/db");

exports.addSkill = async function addSkill(req, res) {
  try {
    const { user_id, skill } = req.body;

    if (!user_id || !skill) {
      return res.status(400).json({ message: "User and skill are required." });
    }

    const formattedSkill = skill.trim();
    const [existingSkill] = await pool.query(
      "SELECT id FROM skills WHERE user_id = ? AND LOWER(skill) = LOWER(?)",
      [user_id, formattedSkill]
    );

    if (existingSkill.length > 0) {
      return res.status(409).json({ message: "Skill already added." });
    }

    await pool.query("INSERT INTO skills(user_id, skill) VALUES(?, ?)", [
      user_id,
      formattedSkill,
    ]);

    return res.status(201).json({ message: "Skill added successfully." });
  } catch (error) {
    return res.status(500).json({ message: "Unable to add skill." });
  }
};

exports.deleteSkill = async function deleteSkill(req, res) {
  try {
    const { id } = req.params;
    await pool.query("DELETE FROM skills WHERE id = ?", [id]);
    return res.json({ message: "Skill deleted successfully." });
  } catch (error) {
    return res.status(500).json({ message: "Unable to delete skill." });
  }
};

exports.getUserSkills = async function getUserSkills(req, res) {
  try {
    const { userId } = req.params;
    const [skills] = await pool.query(
      "SELECT id, skill FROM skills WHERE user_id = ? ORDER BY skill ASC",
      [userId]
    );
    return res.json({ skills });
  } catch (error) {
    return res.status(500).json({ message: "Unable to fetch skills." });
  }
};

exports.getSkills = async function getSkills(req, res) {
  try {
    const search = (req.query.search || "").trim();
    const normalizedSearch = search.toLowerCase();
    let sql = `
      SELECT
        users.id,
        users.name,
        users.dept,
        users.year,
        users.email,
        GROUP_CONCAT(DISTINCT skills.skill ORDER BY skills.skill SEPARATOR ', ') AS skills,
        (
          SELECT COUNT(*)
          FROM requests AS finished_requests
          WHERE finished_requests.receiver_id = users.id
            AND finished_requests.status = 'finished'
            AND finished_requests.learner_rating IS NOT NULL
            ${search ? "AND LOWER(finished_requests.skill) LIKE ?" : ""}
        ) AS rating_count,
        (
          SELECT ROUND(AVG(finished_requests.learner_rating), 1)
          FROM requests AS finished_requests
          WHERE finished_requests.receiver_id = users.id
            AND finished_requests.status = 'finished'
            AND finished_requests.learner_rating IS NOT NULL
            ${search ? "AND LOWER(finished_requests.skill) LIKE ?" : ""}
        ) AS rating
      FROM users
      LEFT JOIN skills ON users.id = skills.user_id
    `;
    const values = [];

    if (search) {
      const ratingKeyword = `%${normalizedSearch}%`;
      values.push(ratingKeyword, ratingKeyword);

      sql += `
        WHERE users.name LIKE ?
           OR users.dept LIKE ?
           OR EXISTS (
             SELECT 1
             FROM skills AS search_skills
             WHERE search_skills.user_id = users.id
               AND search_skills.skill LIKE ?
           )
      `;
      const keyword = `%${search}%`;
      values.push(keyword, keyword, keyword);
    }

    sql += `
      GROUP BY users.id, users.name, users.dept, users.year, users.email
      ORDER BY users.name ASC
    `;

    const [profiles] = await pool.query(sql, values);
    return res.json({
      profiles: profiles.map((profile) => ({
        ...profile,
        skills: profile.skills ? profile.skills.split(", ") : [],
        rating: profile.rating ? Number(profile.rating) : null,
        rating_count: Number(profile.rating_count || 0),
        rating_skill: search || null,
      })),
    });
  } catch (error) {
    return res.status(500).json({ message: "Unable to fetch skill profiles." });
  }
};
