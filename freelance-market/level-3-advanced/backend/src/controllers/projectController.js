const Project = require("../models/Project");
const Proposal = require("../models/Proposal");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const HttpError = require("../utils/HttpError");
const asyncHandler = require("../utils/asyncHandler");

const SORTS = {
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  budget_asc: { budget: 1, _id: 1 },
  budget_desc: { budget: -1, _id: -1 },
};

const UPDATABLE = ["title", "description", "budget", "deadline", "skills", "status"];

const canManage = (project, user) =>
  user.role === "admin" || String(project.client) === String(user._id);

// GET /api/projects?status=open&skill=react&q=landing&minBudget=100&maxBudget=900&sort=budget_desc&page=1&limit=10
exports.getProjects = asyncHandler(async (req, res) => {
  const { status, skill, q, minBudget, maxBudget, sort } = req.query;

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));

  const filter = {};
  if (status) filter.status = String(status);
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

// GET /api/projects/:id (public)
exports.getProjectById = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id).populate("client", "name").lean();
  if (!project) throw new HttpError(404, `Project with id ${req.params.id} not found`);
  res.status(200).json({ data: project });
});

// POST /api/projects (client only)
exports.createProject = asyncHandler(async (req, res) => {
  const { title, description, budget, deadline, skills } = req.body || {};
  const project = await Project.create({
    client: req.user._id,
    title,
    description,
    budget,
    deadline,
    skills,
  });
  res.status(201).json({ data: project });
});

// PUT /api/projects/:id (owner or admin)
exports.updateProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) throw new HttpError(404, `Project with id ${req.params.id} not found`);
  if (!canManage(project, req.user)) {
    throw new HttpError(403, "You can only modify your own projects");
  }

  for (const field of UPDATABLE) {
    if (req.body && req.body[field] !== undefined) project.set(field, req.body[field]);
  }
  await project.save();
  res.status(200).json({ data: project });
});

exports.deleteProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) throw new HttpError(404, `Project with id ${req.params.id} not found`);
  if (!canManage(project, req.user)) {
    throw new HttpError(403, "You can only delete your own projects");
  }

  await project.deleteOne();
  const { deletedCount } = await Proposal.deleteMany({ project: project._id });

  const conversations = await Conversation.find({ project: project._id }).select("_id").lean();
  if (conversations.length) {
    await Message.deleteMany({ conversation: { $in: conversations.map((c) => c._id) } });
    await Conversation.deleteMany({ project: project._id });
  }
  res.status(200).json({ message: "Project deleted", proposalsRemoved: deletedCount, data: project });
});