const mongoose = require("mongoose");

const conversationSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    freelancer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    lastMessageAt: { type: Date, default: Date.now },
    lastMessageText: { type: String, default: "" },

    unread: {
      client: { type: Number, default: 0 },
      freelancer: { type: Number, default: 0 },
    },
    lastReadAt: {
      client: { type: Date, default: null },
      freelancer: { type: Date, default: null },
    },
  },
  { timestamps: true }
);

conversationSchema.index({ project: 1 }, { unique: true });
conversationSchema.index({ client: 1, lastMessageAt: -1 });
conversationSchema.index({ freelancer: 1, lastMessageAt: -1 });

module.exports = mongoose.model("Conversation", conversationSchema);