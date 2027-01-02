const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const SALT_ROUNDS = 12;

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
      unique: true, // creates a unique index
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "email must be a valid email address"],
    },
    password: {
      type: String,
      required: [true, "password is required"],
      minlength: [8, "password must be at least 8 characters"],
      maxlength: [72, "password cannot exceed 72 characters"], 
      select: false, 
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
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
});

userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

module.exports = mongoose.model("User", userSchema);