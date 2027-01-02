const User = require("../models/User");
const HttpError = require("../utils/HttpError");
const asyncHandler = require("../utils/asyncHandler");

const ROLES = ["client", "freelancer", "admin"];

// GET /api/users (admin only)
exports.listUsers = asyncHandler(async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 }).lean();
  const data = users.map(({ password, __v, ...rest }) => rest);
  res.status(200).json({ count: data.length, data });
});

// PATCH /api/users/:id/role (admin only)
exports.updateRole = asyncHandler(async (req, res) => {
  const { role } = req.body || {};
  if (!ROLES.includes(role)) {
    throw new HttpError(400, "Validation failed", [`role must be one of: ${ROLES.join(", ")}`]);
  }
  if (String(req.user._id) === req.params.id) {
    throw new HttpError(400, "You cannot change your own role");
  }

  const user = await User.findById(req.params.id);
  if (!user) throw new HttpError(404, `User with id ${req.params.id} not found`);

  user.role = role;
  await user.save();
  res.status(200).json({ data: user });
});