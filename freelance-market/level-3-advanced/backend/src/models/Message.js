const mongoose = require("mongoose");

const MAX_LENGTH = 2000;

const messageSchema = new mongoose.Schema(
  {
    conversation: { type: mongoose.Schema.Types.ObjectId, ref: "Conversation", required: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: {
      type: String,
      required: [true, "text is required"],
      trim: true,
      minlength: [1, "text is required"],
      maxlength: [MAX_LENGTH, `text cannot exceed ${MAX_LENGTH} characters`],
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

messageSchema.index({ conversation: 1, _id: -1 });

messageSchema.statics.MAX_LENGTH = MAX_LENGTH;

module.exports = mongoose.model("Message", messageSchema);