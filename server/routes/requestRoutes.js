const express = require("express");
const router = express.Router();

const request = require("../controllers/requestController");

router.post("/send", request.sendRequest);
router.get("/:id", request.getRequests);
router.post("/approve", request.approveRequest);
router.post("/reject", request.rejectRequest);
router.post("/finish", request.finishRequest);

module.exports = router;
