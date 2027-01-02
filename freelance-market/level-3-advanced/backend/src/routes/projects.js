const express = require("express");
const {
  getProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
} = require("../controllers/projectController");
const { createProposal, getProposals } = require("../controllers/proposalController");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

router.route("/").get(getProjects).post(protect, authorize("client"), createProject);

router
  .route("/:id")
  .get(getProjectById)
  .put(protect, updateProject) 
  .delete(protect, deleteProject);

router
  .route("/:id/proposals")
  .get(protect, getProposals)
  .post(protect, authorize("freelancer"), createProposal);

module.exports = router;