const Project = require("../models/Project");
const Proposal = require("../models/Proposal");
const Conversation = require("../models/Conversation");
const HttpError = require("../utils/HttpError");
const asyncHandler = require("../utils/asyncHandler");
const { notify } = require("../services/notificationService");
const { emitToUser } = require("../socket/io");
const { linkUsers } = require("../socket");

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

  await notify(project.client, {
    type: "proposal_received",
    title: `New proposal from ${req.user.name} on "${project.title}"`,
    link: `/projects/${project._id}`,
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

async function loadForOwner(req) {
  const proposal = await Proposal.findById(req.params.id);
  if (!proposal) throw new HttpError(404, `Proposal with id ${req.params.id} not found`);

  const project = await Project.findById(proposal.project).lean();
  if (!project) throw new HttpError(404, "The project for this proposal no longer exists");
  if (String(project.client) !== String(req.user._id)) {
    throw new HttpError(403, "Only the project owner can respond to proposals");
  }
  if (proposal.status !== "pending") {
    throw new HttpError(409, `This proposal has already been ${proposal.status}`);
  }
  return { proposal, project };
}

// PATCH /api/proposals/:id/accept (project owner)

exports.acceptProposal = asyncHandler(async (req, res) => {
  const { proposal, project } = await loadForOwner(req);

 
  const lockedProject = await Project.findOneAndUpdate(
    { _id: project._id, status: "open" },
    { status: "in_progress" },
    { new: true }
  );
  if (!lockedProject) throw new HttpError(409, "This project is no longer open");

  let conversation;
  let rejected = [];
  try {
    conversation = await Conversation.create({
      project: project._id,
      client: project.client,
      freelancer: proposal.freelancer,
    });

    proposal.status = "accepted";
    await proposal.save();

    rejected = await Proposal.find({
      project: project._id,
      _id: { $ne: proposal._id },
      status: "pending",
    })
      .select("freelancer")
      .lean();
    if (rejected.length) {
      await Proposal.updateMany({ _id: { $in: rejected.map((p) => p._id) } }, { status: "rejected" });
    }
  } catch (err) {
    await Project.updateOne({ _id: project._id }, { status: "open" }).catch(() => {});
    if (conversation) await Conversation.deleteOne({ _id: conversation._id }).catch(() => {});
    await Proposal.updateOne({ _id: proposal._id }, { status: "pending" }).catch(() => {});
    throw err;
  }

  await Promise.allSettled([
    notify(proposal.freelancer, {
      type: "proposal_accepted",
      title: `Your proposal for "${project.title}" was accepted`,
      link: `/chat/${conversation._id}`,
    }),
    ...rejected.map((p) =>
      notify(p.freelancer, {
        type: "proposal_rejected",
        title: `Your proposal for "${project.title}" was not selected`,
        link: `/projects/${project._id}`,
      })
    ),
    linkUsers(project.client, proposal.freelancer),
  ]);
  const created = { conversationId: String(conversation._id), project: { _id: project._id, title: project.title } };
  emitToUser(project.client, "conversation:created", created);
  emitToUser(proposal.freelancer, "conversation:created", created);

  res.status(200).json({ data: { proposal, project: lockedProject, conversation } });
});

// PATCH /api/proposals/:id/reject (project owner)
exports.rejectProposal = asyncHandler(async (req, res) => {
  const { proposal, project } = await loadForOwner(req);

  proposal.status = "rejected";
  await proposal.save();

  await notify(proposal.freelancer, {
    type: "proposal_rejected",
    title: `Your proposal for "${project.title}" was not selected`,
    link: `/projects/${project._id}`,
  });

  res.status(200).json({ data: proposal });
});