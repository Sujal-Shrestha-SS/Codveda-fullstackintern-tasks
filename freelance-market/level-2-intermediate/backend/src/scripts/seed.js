// Usage: npm run seed
// clears the users, projects, and proposals collections in the database

require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");
const Project = require("../models/Project");
const Proposal = require("../models/Proposal");

const daysFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

async function seed() {
  await connectDB();

  await Promise.all([User.deleteMany({}), Project.deleteMany({}), Proposal.deleteMany({})]);

  const [client, freelancer, admin] = await User.create([
    { name: "Morgan Client", email: "morgan@example.com", role: "client", bio: "Runs a small design studio." },
    {
      name: "Cole Freelancer",
      email: "cole@example.com",
      role: "freelancer",
      skills: ["React", "Node.js", "MongoDB"],
      bio: "Full-stack developer.",
    },
    { name: "Admin User", email: "admin@example.com", role: "admin" },
  ]);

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

  console.log("\nSeed complete. IDs to use while testing (before auth is added):");
  console.log("  client     :", client._id.toString());
  console.log("  freelancer :", freelancer._id.toString());
  console.log("  admin      :", admin._id.toString());
  console.log("  project    :", landing._id.toString(), "(landing page)");
  console.log("  project    :", api._id.toString(), "(bookstore API)");

  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error("Seed failed:", err.message);
  await mongoose.disconnect();
  process.exit(1);
});