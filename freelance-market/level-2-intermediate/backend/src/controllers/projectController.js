const Project = require("../models/Project");
const Proposal = require("../models/Proposal");
const User = require("../models/User");
const HttpError = require("../utils/HttpError");
const asyncHandler = require("../utils/asyncHandler");

const SORTS = {
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  budget_asc: { budget: 1, _id: 1 },
  budget_desc: { budget: -1, _id: -1 },
};


const UPDATABLE = ["title", "description", "budget", "deadline", "skills", "status"];


exports.getProjects = asyncHandler(async (req, res) => {
  const { status, skill, q, minBudget, maxBudget, sort } = req.query;

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));

  const filter = {};
  if (status) filter.status = status;
  if (skill) filter.skills = String(skill).toLowerCase();
  if (q) filter.$text = { $search: String(q) };
  if (minBudget || maxBudget) {
    filter.budget = {};
    if (Number(minBudget) > 0) filter.budget.$gte = Number(minBudget);
    if (Number(maxBudget) > 0) filter.budget.$lte = Number(maxBudget);
  }


  const [data, total] = await Promise.all([
    Project.find(filter)
      .sort(SORTS[sort] || SORTS.newest)
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("client", "name") 
      .lean(),
    Project.countDocuments(filter),
  ]);

  res.status(200).json({
    data,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

// GET /api/projects/:id
exports.getProjectById = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id)
    .populate("client", "name email")
    .lean();
  if (!project) throw new HttpError(404, `Project with id ${req.params.id} not found`);
  res.status(200).json({ data: project });
});

// POST /api/projects
exports.createProject = asyncHandler(async (req, res) => {
  const { client, title, description, budget, deadline, skills } = req.body || {};

  if (!client) throw new HttpError(400, "Validation failed", ["client is required"]);
  const owner = await User.findById(client).lean();
  if (!owner) throw new HttpError(400, "Validation failed", ["client does not exist"]);
  if (owner.role !== "client") {
    throw new HttpError(403, "Only users with the client role can post projects");
  }

  const project = await Project.create({ client, title, description, budget, deadline, skills });
  res.status(201).json({ data: project });
});

// PUT /api/projects/:id
exports.updateProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) throw new HttpError(404, `Project with id ${req.params.id} not found`);

  for (const field of UPDATABLE) {
    if (req.body && req.body[field] !== undefined) project.set(field, req.body[field]);
  }
  await project.save(); 
  res.status(200).json({ data: project });
});

// DELETE /api/projects/:id
exports.deleteProject = asyncHandler(async (req, res) => {
  const project = await Project.findByIdAndDelete(req.params.id);
  if (!project) throw new HttpError(404, `Project with id ${req.params.id} not found`);


  const { deletedCount } = await Proposal.deleteMany({ project: project._id });
  res.status(200).json({ message: "Project deleted", proposalsRemoved: deletedCount, data: project });
});