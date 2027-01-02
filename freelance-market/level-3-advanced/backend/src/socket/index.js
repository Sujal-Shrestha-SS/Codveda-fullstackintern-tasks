const { Server } = require("socket.io");
const cookie = require("cookie");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Conversation = require("../models/Conversation");
const chat = require("../services/chatService");
const { COOKIE_NAME } = require("../utils/token");
const { setIO, emitToUser, emitVolatileToUser } = require("./io");

const online = new Map(); 
const partnerCache = new Map(); 


function loadPartners(userId) {
  if (!partnerCache.has(userId)) {
    const promise = Conversation.find({ $or: [{ client: userId }, { freelancer: userId }] })
      .select("client freelancer")
      .lean()
      .then((list) => new Set(list.map((c) => (String(c.client) === userId ? String(c.freelancer) : String(c.client)))))
      .catch((err) => {
        partnerCache.delete(userId);
        throw err;
      });
    partnerCache.set(userId, promise);
  }
  return partnerCache.get(userId);
}

async function announcePresence(userId, isOnline) {
  try {
    const partners = await loadPartners(userId);
    partners.forEach((p) => emitToUser(p, "presence:update", { userId, online: isOnline }));
  } catch (err) {
    console.error("presence announce failed:", err.message);
  }
}

async function linkUsers(a, b) {
  a = String(a);
  b = String(b);
  for (const [x, y] of [[a, b], [b, a]]) {
    if (partnerCache.has(x)) (await partnerCache.get(x)).add(y);
    if (online.has(y)) emitToUser(x, "presence:update", { userId: y, online: true });
  }
}

const isOnline = (userId) => online.has(String(userId));

function allowMessage(socket) {
  const bucket = (socket.data.bucket ||= { tokens: 10, last: Date.now() });
  const now = Date.now();
  bucket.tokens = Math.min(10, bucket.tokens + (now - bucket.last) / 500);
  bucket.last = now;
  if (bucket.tokens < 1) return false;
  bucket.tokens -= 1;
  return true;
}

async function otherParticipant(socket, conversationId) {
  const cache = (socket.data.conversations ||= new Map());
  const key = String(conversationId);
  if (cache.has(key)) return cache.get(key);

  const conversation = await chat.getConversationForUser(key, socket.data.user.id);
  const other =
    String(conversation.client) === socket.data.user.id
      ? String(conversation.freelancer)
      : String(conversation.client);
  cache.set(key, other);
  return other;
}

function failure(err) {
  if (err && err.status) return { ok: false, status: err.status, error: err.message, details: err.details };
  console.error("socket handler error:", err);
  return { ok: false, status: 500, error: "Something went wrong" };
}

async function authenticate(socket, next) {
  try {
    const token = cookie.parse(socket.handshake.headers.cookie || "")[COOKIE_NAME];
    if (!token) return next(new Error("Not authenticated"));

    const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
    const user = await User.findById(decoded.id).select("name role").lean();
    if (!user) return next(new Error("Not authenticated"));

    socket.data.user = { id: String(user._id), name: user.name, role: user.role };
    next();
  } catch {
    next(new Error("Not authenticated"));
  }
}

function initSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: { origin: process.env.CLIENT_URL || "http://localhost:5173", credentials: true },
    maxHttpBufferSize: 1e5, 
  });
  setIO(io);
  io.use(authenticate);

  io.on("connection", (socket) => {
    const me = socket.data.user.id;
    socket.join(`user:${me}`);

    const sockets = online.get(me) || new Set();
    const firstConnection = sockets.size === 0;
    sockets.add(socket.id);
    online.set(me, sockets);
    if (firstConnection) announcePresence(me, true);

    socket.emit("ready", { user: socket.data.user });

    socket.on("message:send", async (payload, ack) => {
      const reply = typeof ack === "function" ? ack : () => {};
      try {
        if (!allowMessage(socket)) {
          throw Object.assign(new Error("You are sending messages too quickly"), { status: 429 });
        }
        const { conversationId, text } = payload || {};
        const conversation = await chat.getConversationForUser(conversationId, me);
        const result = await chat.sendMessage(conversation, me, text);
        chat.deliverMessage(result.conversation, result.message);
        reply({ ok: true, message: chat.serializeMessage(result.message) });
      } catch (err) {
        reply(failure(err));
      }
    });

    socket.on("typing", async (payload) => {
      try {
        const { conversationId, isTyping } = payload || {};
        const other = await otherParticipant(socket, conversationId);
        emitVolatileToUser(other, "typing", {
          conversationId: String(conversationId),
          userId: me,
          isTyping: Boolean(isTyping),
        });
      } catch {
        
      }
    });

    socket.on("messages:read", async (payload, ack) => {
      const reply = typeof ack === "function" ? ack : () => {};
      try {
        const conversation = await chat.getConversationForUser((payload || {}).conversationId, me);
        const { conversation: updated, readAt } = await chat.markRead(conversation, me);
        chat.deliverReadReceipt(updated, me, readAt);
        reply({ ok: true, readAt });
      } catch (err) {
        reply(failure(err));
      }
    });

    socket.on("presence:check", async (payload, ack) => {
      const reply = typeof ack === "function" ? ack : () => {};
      try {
        const partners = await loadPartners(me);
        const ids = Array.isArray((payload || {}).userIds) ? payload.userIds.map(String) : [];
        reply({ ok: true, online: ids.filter((id) => partners.has(id) && isOnline(id)) });
      } catch (err) {
        reply(failure(err));
      }
    });

    socket.on("disconnect", () => {
      const set = online.get(me);
      if (!set) return;
      set.delete(socket.id);
      if (set.size === 0) {
        online.delete(me);
        announcePresence(me, false).finally(() => {
          if (!online.has(me)) partnerCache.delete(me);
        });
      }
    });
  });

  return io;
}

module.exports = { initSocket, linkUsers, isOnline };