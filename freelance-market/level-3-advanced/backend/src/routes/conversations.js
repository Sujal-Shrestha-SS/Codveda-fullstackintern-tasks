const express = require("express");
const {
  listConversations,
  getMessages,
  postMessage,
  markConversationRead,
} = require("../controllers/conversationController");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.use(protect); // participant checks happen inside the controllers

router.get("/", listConversations);
router.route("/:id/messages").get(getMessages).post(postMessage);
router.post("/:id/read", markConversationRead);

module.exports = router;