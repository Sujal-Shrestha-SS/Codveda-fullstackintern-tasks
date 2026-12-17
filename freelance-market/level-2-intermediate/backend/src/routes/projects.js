const express = require("express");
const {
  getProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
} = require("../controllers/projectController");
const { createProposal, getProposals } = require("../controllers/proposalController");

const router = express.Router();

router.route("/").get(getProjects).post(createProject);
router.route("/:id").get(getProjectById).put(updateProject).delete(deleteProject);


router.route("/:id/proposals").get(getProposals).post(createProposal);

module.exports = router;