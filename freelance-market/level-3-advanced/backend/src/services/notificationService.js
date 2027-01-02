const Notification = require("../models/Notification");
const { emitToUser } = require("../socket/io");


async function notify(userId, { type, title, link }) {
  try {
    const doc = await Notification.create({ user: userId, type, title, link });
    const plain = typeof doc.toObject === "function" ? doc.toObject() : doc;
    emitToUser(userId, "notification:new", plain);
    return plain;
  } catch (err) {
    console.error("Could not create notification:", err.message);
    return null;
  }
}

module.exports = { notify };