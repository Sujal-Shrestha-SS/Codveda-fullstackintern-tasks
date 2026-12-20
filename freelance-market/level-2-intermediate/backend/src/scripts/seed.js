// Usage: npm run seed

require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");
const Project = require("../models/Project");
const Proposal = require("../models/Proposal");

const DEMO_PASSWORD = "Password123!";
const daysFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

async function seed() {
  await connectDB();

  await Promise.all([User.deleteMany({}), Project.deleteMany({}), Proposal.deleteMany({})]);

  // create() runs the model's pre-save hook, so these passwords are stored hashed.
  const [client, freelancer] = await User.create([
    {
      name: "Morgan Rogers",
      email: "morgan@example.com",
      password: DEMO_PASSWORD,
      role: "client",
      bio: "Runs a small design studio.",
    },
    {
      name: "Cole Palmer",
      email: "cole@example.com",
      password: DEMO_PASSWORD,
      role: "freelancer",
      skills: ["React", "Node.js", "MongoDB"],
      bio: "Full-stack developer.",
    },
  ]);
  await User.create({
    name: "Admin User",
    email: "admin@example.com",
    password: DEMO_PASSWORD,
    role: "admin",
  });

  const [landing, api] = await Project.create([
    {
      client: client._id,
      title: "Build a landing page",
      description: "Responsive landing page for a fitness studio with a contact form.",
      budget: 300,
      deadline: daysFromNow(30),
      skills: ["html", "css", "javascript"],
    },
    {
      client: client._id,
      title: "REST API for a bookstore",
      description: "Node and Express API with CRUD for books and authors, backed by MongoDB.",
      budget: 800,
      deadline: daysFromNow(45),
      skills: ["node.js", "express", "mongodb"],
    },
  ]);

  await Proposal.create({
    project: api._id,
    freelancer: freelancer._id,
    bidAmount: 750,
    coverNote: "I have built several Express and MongoDB APIs and can deliver in two weeks.",
  });

  await Promise.all([User.syncIndexes(), Project.syncIndexes(), Proposal.syncIndexes()]);

  console.log("\nSeed complete. Demo logins (development only), password for all: " + DEMO_PASSWORD);
  console.log("  client@example.com      (client)");
  console.log("  freelancer@example.com  (freelancer)");
  console.log("  admin@example.com       (admin)");
  console.log("\nProject IDs for testing:");
  console.log("  ", landing._id.toString(), "(landing page)");
  console.log("  ", api._id.toString(), "(bookstore API)");

  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error("Seed failed:", err.message);
  await mongoose.disconnect();
  process.exit(1);
});