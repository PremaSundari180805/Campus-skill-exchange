const mysql = require("mysql2/promise");
require("./loadEnv");

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "@prema180805",
  database: process.env.DB_NAME || "campus_skill",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log("MySQL Connected");
    connection.release();
  } catch (error) {
    console.error("DB Error:", error.message);
  }
}

async function ensureSchema() {
  try {
    const [columns] = await pool.query("SHOW COLUMNS FROM requests");
    const existingColumns = new Set(columns.map((column) => column.Field));

    if (!existingColumns.has("learner_rating")) {
      await pool.query(
        "ALTER TABLE requests ADD COLUMN learner_rating DECIMAL(3, 2) NULL"
      );
    }

    if (!existingColumns.has("learner_review")) {
      await pool.query(
        "ALTER TABLE requests ADD COLUMN learner_review TEXT NULL"
      );
    }

    if (!existingColumns.has("finished_at")) {
      await pool.query(
        "ALTER TABLE requests ADD COLUMN finished_at DATETIME NULL"
      );
    }

    const [messageColumns] = await pool.query("SHOW COLUMNS FROM messages");
    const existingMessageColumns = new Set(
      messageColumns.map((column) => column.Field)
    );

    if (!existingMessageColumns.has("is_read")) {
      await pool.query(
        "ALTER TABLE messages ADD COLUMN is_read TINYINT(1) NOT NULL DEFAULT 0"
      );
    }
  } catch (error) {
    console.error("Schema sync error:", error.message);
  }
}

module.exports = { pool, testConnection, ensureSchema };
