const mongoose = require("mongoose");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const HttpError = require("../utils/HttpError");
const asyncHandler = require("../utils/asyncHandler");
const chat = require("../services/chatService");

// GET /api/conversations: the logged-in user's inbox
exports.listConversations = asyncHandler(async (req, res) => {
  const me = String(req.user._id);
  const conversations = await Conversation.find({ $or: [{ client: me }, { freelancer: me }] })
    .sort({ lastMessageAt: -1 })
    .populate("project", "title status")
    .populate("client", "name")
    .populate("freelancer", "name")
    .lean();

  const data = conversations.map((c) => {
    const role = String(c.client._id) === me ? "client" : "freelancer";
    const other = role === "client" ? c.freelancer : c.client;
    return {
      _id: c._id,
      project: c.project,
      other: { _id: other._id, name: other.name },
      unread: (c.unread && c.unread[role]) || 0,
      lastMessageText: c.lastMessageText,
      lastMessageAt: c.lastMessageAt,
      otherLastReadAt: (c.lastReadAt && c.lastReadAt[chat.otherRole(role)]) || null,
    };
  });

  const totalUnread = data.reduce((sum, c) => sum + c.unread, 0);
  res.status(200).json({ count: data.length, totalUnread, data });
});

// GET /api/conversations/:id/messages?limit=30&before=<messageId>
exports.getMessages = asyncHandler(async (req, res) => {
  const conversation = await chat.getConversationForUser(req.params.id, req.user._id);

  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 30));
  const filter = { conversation: conversation._id };
  if (req.query.before) {
    if (!mongoose.isValidObjectId(req.query.before)) {
      throw new HttpError(400, "Validation failed", ["before must be a valid message id"]);
    }
    filter._id = { $lt: req.query.before };
  }

  const docs = await Message.find(filter)
    .sort({ _id: -1 })
    .limit(limit + 1) 
    .lean();
  const hasMore = docs.length > limit;
  if (hasMore) docs.pop();
  docs.reverse(); 

  const role = chat.roleIn(conversation, req.user._id);
  res.status(200).json({
    data: docs.map(chat.serializeMessage),
    hasMore,
    nextCursor: hasMore ? String(docs[0]._id) : null,
    otherLastReadAt: (conversation.lastReadAt && conversation.lastReadAt[chat.otherRole(role)]) || null,
  });
});

// POST /api/conversations/:id/messages 
exports.postMessage = asyncHandler(async (req, res) => {
  const conversation = await chat.getConversationForUser(req.params.id, req.user._id);
  const result = await chat.sendMessage(conversation, req.user._id, (req.body || {}).text);
  chat.deliverMessage(result.conversation, result.message);
  res.status(201).json({ data: chat.serializeMessage(result.message) });
});

// POST /api/conversations/:id/read
exports.markConversationRead = asyncHandler(async (req, res) => {
  const conversation = await chat.getConversationForUser(req.params.id, req.user._id);
  const { conversation: updated, readAt } = await chat.markRead(conversation, req.user._id);
  chat.deliverReadReceipt(updated, req.user._id, readAt);
  res.status(200).json({ unread: 0, readAt });
});