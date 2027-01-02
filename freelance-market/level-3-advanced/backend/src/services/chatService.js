const mongoose = require("mongoose");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const HttpError = require("../utils/HttpError");
const { emitToUser } = require("../socket/io");

const PREVIEW_LENGTH = 120;

const roleIn = (conversation, userId) =>
  String(conversation.client) === String(userId) ? "client" : "freelancer";
const otherRole = (role) => (role === "client" ? "freelancer" : "client");

async function getConversationForUser(conversationId, userId) {
  if (!mongoose.isValidObjectId(conversationId)) {
    throw new HttpError(404, "Conversation not found");
  }
  const conversation = await Conversation.findById(conversationId).lean();
  if (!conversation) throw new HttpError(404, "Conversation not found");

  const isParticipant = [conversation.client, conversation.freelancer].some(
    (id) => String(id) === String(userId)
  );
  if (!isParticipant) throw new HttpError(403, "You are not part of this conversation");
  return conversation;
}

const serializeMessage = (m) => ({
  _id: String(m._id),
  conversation: String(m.conversation),
  sender: String(m.sender),
  text: m.text,
  createdAt: m.createdAt,
});

async function sendMessage(conversation, senderId, rawText) {
  const text = typeof rawText === "string" ? rawText.trim() : "";
  if (!text) throw new HttpError(400, "Validation failed", ["text is required"]);
  if (text.length > Message.MAX_LENGTH) {
    throw new HttpError(400, "Validation failed", [`text cannot exceed ${Message.MAX_LENGTH} characters`]);
  }

  const message = await Message.create({ conversation: conversation._id, sender: senderId, text });

  const me = roleIn(conversation, senderId);
  const updated = await Conversation.findByIdAndUpdate(
    conversation._id,
    {
      $set: {
        lastMessageAt: message.createdAt,
        lastMessageText: text.slice(0, PREVIEW_LENGTH),
        [`unread.${me}`]: 0, 
        [`lastReadAt.${me}`]: message.createdAt,
      },
      $inc: { [`unread.${otherRole(me)}`]: 1 },
    },
    { new: true }
  ).lean();

  return { message, conversation: updated };
}

async function markRead(conversation, userId) {
  const me = roleIn(conversation, userId);
  const readAt = new Date();
  const updated = await Conversation.findByIdAndUpdate(
    conversation._id,
    { $set: { [`unread.${me}`]: 0, [`lastReadAt.${me}`]: readAt } },
    { new: true }
  ).lean();
  return { conversation: updated, readAt };
}

function deliverMessage(conversation, message) {
  const payload = serializeMessage(message);
  for (const role of ["client", "freelancer"]) {
    emitToUser(conversation[role], "message:new", {
      conversationId: String(conversation._id),
      message: payload,
      unread: conversation.unread[role], 
    });
  }
}

function deliverReadReceipt(conversation, readerId, readAt) {
  const payload = { conversationId: String(conversation._id), userId: String(readerId), readAt };
  emitToUser(conversation.client, "messages:read", payload);
  emitToUser(conversation.freelancer, "messages:read", payload);
}

module.exports = {
  roleIn,
  otherRole,
  getConversationForUser,
  serializeMessage,
  sendMessage,
  markRead,
  deliverMessage,
  deliverReadReceipt,
};