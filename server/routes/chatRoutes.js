const express = require("express");
const router = express.Router();

const chat = require("../controllers/chatController");

router.post("/send", chat.sendMessage);
router.post("/read", chat.markConversationRead);
router.post("/read-all", chat.markAllRead);
router.get("/unread/:userId", chat.getUnreadCount);
router.get("/:sender/:receiver", chat.getMessages);

module.exports = router;
