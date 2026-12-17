const mongoose = require("mongoose");


const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "name is required"],
      trim: true,
      minlength: [2, "name must be at least 2 characters"],
      maxlength: [60, "name cannot exceed 60 characters"],
    },
    email: {
      type: String,
      required: [true, "email is required"],
      unique: true, 
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "email must be a valid email address"],
    },
    role: {
      type: String,
      enum: {
        values: ["client", "freelancer", "admin"],
        message: "role must be one of: client, freelancer, admin",
      },
      default: "freelancer",
    },
    skills: {
      type: [String],
      default: [],
      set: (arr) => arr.map((s) => String(s).trim().toLowerCase()).filter(Boolean),
      validate: [(arr) => arr.length <= 15, "a user can list at most 15 skills"],
    },
    bio: {
      type: String,
      trim: true,
      maxlength: [500, "bio cannot exceed 500 characters"],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);