const express = require("express");
const { listUsers, updateRole } = require("../controllers/userController");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();


router.use(protect, authorize("admin"));

router.get("/", listUsers);
router.patch("/:id/role", updateRole);

module.exports = router;