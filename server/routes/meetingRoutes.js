const express = require("express");
const router = express.Router();

const meeting = require("../controllers/meetingController");

router.get("/:userId", meeting.getMeetings);

module.exports = router;
