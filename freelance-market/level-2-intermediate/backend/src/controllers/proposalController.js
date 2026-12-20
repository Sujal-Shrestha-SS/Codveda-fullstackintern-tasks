const Project = require("../models/Project");
const Proposal = require("../models/Proposal");
const HttpError = require("../utils/HttpError");
const asyncHandler = require("../utils/asyncHandler");

// POST /api/projects/:id/proposals (freelancer only)
exports.createProposal = asyncHandler(async (req, res) => {
  const { bidAmount, coverNote } = req.body || {};

  const project = await Project.findById(req.params.id).lean();
  if (!project) throw new HttpError(404, `Project with id ${req.params.id} not found`);
  if (project.status !== "open") {
    throw new HttpError(409, "This project is no longer accepting proposals");
  }

  const proposal = await Proposal.create({
    project: project._id,
    freelancer: req.user._id,
    bidAmount,
    coverNote,
  });
  res.status(201).json({ data: proposal });
});

// GET /api/projects/:id/proposals?status=pending
exports.getProposals = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id).select("client").lean();
  if (!project) throw new HttpError(404, `Project with id ${req.params.id} not found`);

  const isOwner = String(project.client) === String(req.user._id);
  const filter = { project: req.params.id };

  if (isOwner || req.user.role === "admin") {
    // full list
  } else if (req.user.role === "freelancer") {
    filter.freelancer = req.user._id;
  } else {
    throw new HttpError(403, "You do not have permission to view these proposals");
  }
  if (req.query.status) filter.status = String(req.query.status);

  const proposals = await Proposal.find(filter)
    .sort({ bidAmount: 1 })
    .populate("freelancer", "name skills")
    .lean();

  res.status(200).json({ count: proposals.length, data: proposals });
});