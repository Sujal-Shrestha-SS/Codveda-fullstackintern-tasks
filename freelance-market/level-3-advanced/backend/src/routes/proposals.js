const express = require("express");
const { acceptProposal, rejectProposal } = require("../controllers/proposalController");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

router.use(protect, authorize("client"));
router.patch("/:id/accept", acceptProposal);
router.patch("/:id/reject", rejectProposal);

module.exports = router;