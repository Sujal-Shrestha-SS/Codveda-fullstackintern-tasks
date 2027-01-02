const Notification = require("../models/Notification");
const HttpError = require("../utils/HttpError");
const asyncHandler = require("../utils/asyncHandler");

// GET /api/notifications
exports.listNotifications = asyncHandler(async (req, res) => {
  const [data, unreadCount] = await Promise.all([
    Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(30).lean(),
    Notification.countDocuments({ user: req.user._id, read: false }),
  ]);
  res.status(200).json({ unreadCount, data });
});

// PATCH /api/notifications/:id/read
exports.markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { read: true },
    { new: true }
  ).lean();
  if (!notification) throw new HttpError(404, "Notification not found");
  res.status(200).json({ data: notification });
});

// POST /api/notifications/read-all
exports.markAllRead = asyncHandler(async (req, res) => {
  const { modifiedCount } = await Notification.updateMany(
    { user: req.user._id, read: false },
    { read: true }
  );
  res.status(200).json({ updated: modifiedCount });
});