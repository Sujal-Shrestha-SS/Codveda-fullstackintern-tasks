// Usage: npm run seed
// WARNING: clears users, projects, proposals, conversations, messages, and notifications in the
// database named in MONGO_URI, then inserts sample data. Use a development database only.
// The demo passwords below are for local development; never use them in production.
require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");
const Project = require("../models/Project");
const Proposal = require("../models/Proposal");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const Notification = require("../models/Notification");
const { sendMessage } = require("../services/chatService");

const DEMO_PASSWORD = "Password123!";
const daysFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

async function seed() {
  await connectDB();

  await Promise.all(
    [User, Project, Proposal, Conversation, Message, Notification].map((Model) => Model.deleteMany({}))
  );

  const [client, freelancer, freelancer2] = await User.create([
    { name: "Aarav Client", email: "client@example.com", password: DEMO_PASSWORD, role: "client", bio: "Runs a small design studio." },
    { name: "Maya Freelancer", email: "freelancer@example.com", password: DEMO_PASSWORD, role: "freelancer", skills: ["React", "Node.js", "MongoDB"], bio: "Full-stack developer." },
    { name: "Ravi Freelancer", email: "freelancer2@example.com", password: DEMO_PASSWORD, role: "freelancer", skills: ["Express", "MongoDB"], bio: "Backend developer." },
  ]);
  await User.create({ name: "Admin User", email: "admin@example.com", password: DEMO_PASSWORD, role: "admin" });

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

  await Proposal.create([
    { project: api._id, freelancer: freelancer._id, bidAmount: 750, coverNote: "I have built several Express and MongoDB APIs and can deliver in two weeks." },
    { project: api._id, freelancer: freelancer2._id, bidAmount: 700, coverNote: "Backend is my specialty. I can start right away and deliver in ten days." },
  ]);

  const logo = await Project.create({
    client: client._id,
    title: "Logo design for a cafe",
    description: "Design a modern, minimal logo for a neighbourhood cafe, with colour variants.",
    budget: 150,
    deadline: daysFromNow(14),
    skills: ["figma", "branding"],
    status: "in_progress",
  });
  await Proposal.create({
    project: logo._id,
    freelancer: freelancer._id,
    bidAmount: 140,
    coverNote: "I can deliver three concepts within a week.",
    status: "accepted",
  });
  const conversation = await Conversation.create({ project: logo._id, client: client._id, freelancer: freelancer._id });

  const script = [
    [client, "Hi Maya! Excited to work with you on the cafe logo."],
    [freelancer, "Thanks Aarav! Do you have any colour preferences or reference logos?"],
    [client, "Warm tones, and something that works well on a coffee cup."],
    [freelancer, "Perfect. I will send the first concepts in three days."],
  ];
  for (const [sender, text] of script) {
    await sendMessage(conversation, sender._id, text); 
  }

  await Promise.all(
    [User, Project, Proposal, Conversation, Message, Notification].map((Model) => Model.syncIndexes())
  );

  console.log("\nSeed complete. Demo logins (development only), password for all: " + DEMO_PASSWORD);
  console.log("  client@example.com       (client)");
  console.log("  freelancer@example.com   (freelancer, has a chat with the client)");
  console.log("  freelancer2@example.com  (freelancer)");
  console.log("  admin@example.com        (admin)");
  console.log("\nTry it: log in as the client, open 'REST API for a bookstore', and accept a proposal.");
  console.log("Chat already open for:", logo.title, "->", conversation._id.toString());
  console.log("Project IDs:", landing._id.toString(), "(landing page),", api._id.toString(), "(bookstore API)");

  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error("Seed failed:", err.message);
  await mongoose.disconnect();
  process.exit(1);
});