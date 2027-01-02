const mongoose = require("mongoose");

const STATUSES = ["pending", "accepted", "rejected"];

const proposalSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: [true, "project is required"],
    },
    freelancer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "freelancer is required"],
    },
    bidAmount: {
      type: Number,
      required: [true, "bidAmount is required"],
      min: [1, "bidAmount must be at least 1"],
    },
    coverNote: {
      type: String,
      required: [true, "coverNote is required"],
      trim: true,
      minlength: [10, "coverNote must be at least 10 characters"],
      maxlength: [2000, "coverNote cannot exceed 2000 characters"],
    },
    status: {
      type: String,
      enum: { values: STATUSES, message: `status must be one of: ${STATUSES.join(", ")}` },
      default: "pending",
    },
  },
  { timestamps: true }
);


proposalSchema.index({ project: 1, freelancer: 1 }, { unique: true });

proposalSchema.index({ project: 1, status: 1 });

proposalSchema.index({ freelancer: 1, createdAt: -1 });

module.exports = mongoose.model("Proposal", proposalSchema);