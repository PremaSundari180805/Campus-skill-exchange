const express = require("express");
const router = express.Router();

const skill = require("../controllers/skillController");

router.post("/add", skill.addSkill);
router.get("/all", skill.getSkills);
router.get("/user/:userId", skill.getUserSkills);
router.delete("/:id", skill.deleteSkill);

module.exports = router;
