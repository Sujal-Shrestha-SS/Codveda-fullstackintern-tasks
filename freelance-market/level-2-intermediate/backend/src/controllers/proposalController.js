const Project = require("../models/Project");
const Proposal = require("../models/Proposal");
const User = require("../models/User");
const HttpError = require("../utils/HttpError");
const asyncHandler = require("../utils/asyncHandler");

// POST /api/projects/:id/proposals
exports.createProposal = asyncHandler(async (req, res) => {
  const { freelancer, bidAmount, coverNote } = req.body || {};

  const project = await Project.findById(req.params.id).lean();
  if (!project) throw new HttpError(404, `Project with id ${req.params.id} not found`);
  if (project.status !== "open") {
    throw new HttpError(409, "This project is no longer accepting proposals");
  }

  if (!freelancer) throw new HttpError(400, "Validation failed", ["freelancer is required"]);
  const user = await User.findById(freelancer).lean();
  if (!user) throw new HttpError(400, "Validation failed", ["freelancer does not exist"]);
  if (user.role !== "freelancer") {
    throw new HttpError(403, "Only users with the freelancer role can send proposals");
  }

  const proposal = await Proposal.create({
    project: project._id,
    freelancer: user._id,
    bidAmount,
    coverNote,
  });
  res.status(201).json({ data: proposal });
});

// GET /api/projects/:id/proposals?status=pending
exports.getProposals = asyncHandler(async (req, res) => {
  const exists = await Project.exists({ _id: req.params.id });
  if (!exists) throw new HttpError(404, `Project with id ${req.params.id} not found`);

  const filter = { project: req.params.id };
  if (req.query.status) filter.status = req.query.status;

  const proposals = await Proposal.find(filter)
    .sort({ bidAmount: 1 })
    .populate("freelancer", "name skills")
    .lean();

  res.status(200).json({ count: proposals.length, data: proposals });
});