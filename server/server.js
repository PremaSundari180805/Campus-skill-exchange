const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
  },
});

app.use(cors());
app.use(express.json());

const authRoutes = require("./routes/authRoutes");
const skillRoutes = require("./routes/skillRoutes");
const requestRoutes = require("./routes/requestRoutes");
const meetingRoutes = require("./routes/meetingRoutes");
const chatRoutes = require("./routes/chatRoutes");
const { ensureSchema, pool, testConnection } = require("./config/db");

app.use("/users", authRoutes);
app.use("/skills", skillRoutes);
app.use("/requests", requestRoutes);
app.use("/meetings", meetingRoutes);
app.use("/chat", chatRoutes);

testConnection();
ensureSchema();

io.on("connection", (socket) => {
  socket.on("register_user", (userId) => {
    if (!userId) {
      return;
    }

    socket.join(`user:${userId}`);
  });

  socket.on("send_message", async (payload) => {
    if (!payload?.sender_id || !payload?.receiver_id || !payload?.message?.trim()) {
      return;
    }

    let messageId = payload.id || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    try {
      const [result] = await pool.query(
        "INSERT INTO messages(sender_id, receiver_id, message) VALUES(?, ?, ?)",
        [payload.sender_id, payload.receiver_id, payload.message.trim()]
      );
      messageId = result.insertId;
    } catch (error) {
      console.error("Socket message save error:", error.message);
      return;
    }

    const messagePayload = {
      id: messageId,
      sender_id: payload.sender_id,
      receiver_id: payload.receiver_id,
      message: payload.message.trim(),
      created_at: new Date().toISOString(),
    };

    io.to(`user:${payload.sender_id}`).emit("receive_message", messagePayload);
    io.to(`user:${payload.receiver_id}`).emit("receive_message", messagePayload);
  });
});

server.listen(5000, function () {
    console.log("Server running on port 5000");
});
