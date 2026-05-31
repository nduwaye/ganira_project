const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const db = require("../db");

// Middleware: Verify token
const verifyToken = (req, res, next) => {
  const token = req.headers["authorization"]?.split(" ")[1];
  if (!token) return res.status(401).json({ message: "No token" });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(403).json({ message: "Invalid token" });
  }
};

// GET /api/messages/:userId - Kubona messages hagati ya wewe n'undi
router.get("/:userId", verifyToken, async (req, res) => {
  try {
    const currentUserId = req.user.id;
    const otherUserId = req.params.userId;
    
    const [messages] = await db.execute(
      `SELECT id, sender_id, receiver_id, content as message, created_at as time
       FROM messages 
       WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)
       ORDER BY created_at ASC`,
      [currentUserId, otherUserId, otherUserId, currentUserId]
    );
    
    res.json(messages);
  } catch (err) {
    console.error("GET messages error:", err);
    res.status(500).json({ message: "DB error" });
  }
});

// POST /api/messages - Kubika message (optional, Socket irasa ibika)
router.post("/", verifyToken, async (req, res) => {
  try {
    const { receiverId, message } = req.body;
    const senderId = req.user.id;
    
    const [result] = await db.execute(
      "INSERT INTO messages (sender_id, receiver_id, content) VALUES (?, ?, ?)",
      [senderId, receiverId, message]
    );
    
    res.json({ id: result.insertId, message: "Message saved" });
  } catch (err) {
    console.error("POST message error:", err);
    res.status(500).json({ message: "DB error" });
  }
});

module.exports = router;