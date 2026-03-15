const express = require("express");
const router = express.Router();

const auth = require("../controllers/authController");

router.post("/register", auth.register);
router.post("/login", auth.login);
router.get("/:id", auth.getUserById);
router.put("/:id", auth.updateUser);

module.exports = router;
