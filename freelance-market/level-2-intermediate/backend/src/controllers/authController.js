const bcrypt = require("bcryptjs");
const User = require("../models/User");
const HttpError = require("../utils/HttpError");
const asyncHandler = require("../utils/asyncHandler");
const { COOKIE_NAME, signToken, cookieOptions } = require("../utils/token");


const SIGNUP_ROLES = ["client", "freelancer"];


const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);

const publicUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  skills: u.skills,
  bio: u.bio,
});

function sendAuthResponse(res, user, status) {
  res.cookie(COOKIE_NAME, signToken(user), cookieOptions());
  res.status(status).json({ user: publicUser(user) });
}

// POST /api/auth/signup
exports.signup = asyncHandler(async (req, res) => {
  const { name, email, password, role, skills, bio } = req.body || {};

  const errors = [];
  if (typeof name !== "string") errors.push("name is required");
  if (typeof email !== "string") errors.push("email is required");
  if (typeof password !== "string") errors.push("password is required");
  if (role !== undefined && !SIGNUP_ROLES.includes(role)) {
    errors.push(`role must be one of: ${SIGNUP_ROLES.join(", ")}`);
  }
  if (errors.length) throw new HttpError(400, "Validation failed", errors);

  const user = await User.create({
    name,
    email,
    password,
    role,
    skills: Array.isArray(skills) ? skills : undefined,
    bio: typeof bio === "string" ? bio : undefined,
  });

  sendAuthResponse(res, user, 201);
});

// POST /api/auth/login
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== "string" || typeof password !== "string") {
    throw new HttpError(400, "Validation failed", ["email and password are required"]);
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+password");

  let valid = false;
  if (user) {
    valid = await user.comparePassword(password);
  } else {
    await bcrypt.compare(password, DUMMY_HASH);
  }

  if (!valid) throw new HttpError(401, "Invalid email or password");

  sendAuthResponse(res, user, 200);
});

// POST /api/auth/logout
exports.logout = (req, res) => {
  const { maxAge, ...options } = cookieOptions();
  res.clearCookie(COOKIE_NAME, options);
  res.status(200).json({ message: "Logged out" });
};

// GET /api/auth/me
exports.me = (req, res) => {
  res.status(200).json({ user: publicUser(req.user) });
};