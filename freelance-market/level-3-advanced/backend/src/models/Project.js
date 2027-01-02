const mongoose = require("mongoose");

const STATUSES = ["open", "in_progress", "completed", "cancelled"];

const projectSchema = new mongoose.Schema(
  {
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "client is required"],
    },
    title: {
      type: String,
      required: [true, "title is required"],
      trim: true,
      minlength: [3, "title must be at least 3 characters"],
      maxlength: [120, "title cannot exceed 120 characters"],
    },
    description: {
      type: String,
      required: [true, "description is required"],
      trim: true,
      minlength: [10, "description must be at least 10 characters"],
      maxlength: [5000, "description cannot exceed 5000 characters"],
    },
    budget: {
      type: Number,
      required: [true, "budget is required"],
      min: [1, "budget must be at least 1"],
    },
    deadline: {
      type: Date,
      validate: {
        validator: (value) => {
          if (!value) return true;
          const startOfToday = new Date();
          startOfToday.setHours(0, 0, 0, 0);
          return value >= startOfToday;
        },
        message: "deadline cannot be in the past",
      },
    },
    skills: {
      type: [String],
      default: [],
      set: (arr) => arr.map((s) => String(s).trim().toLowerCase()).filter(Boolean),
      validate: [(arr) => arr.length <= 10, "a project can list at most 10 skills"],
    },
    status: {
      type: String,
      enum: { values: STATUSES, message: `status must be one of: ${STATUSES.join(", ")}` },
      default: "open",
    },
  },
  { timestamps: true }
);



projectSchema.index({ status: 1, createdAt: -1 });

projectSchema.index({ client: 1, createdAt: -1 });

projectSchema.index({ skills: 1 });

projectSchema.index(
  { title: "text", description: "text" },
  { weights: { title: 5, description: 1 }, name: "project_text_search" }
);

projectSchema.statics.STATUSES = STATUSES;

module.exports = mongoose.model("Project", projectSchema);