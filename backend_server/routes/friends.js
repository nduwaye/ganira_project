const express = require("express");
const router = express.Router();
const db = require("../db");
const jwt = require("jsonwebtoken");

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];
  if (!token) return res.status(401).json({ message: "Token required" });
  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ message: "Invalid token" });
    req.user = user;
    next();
  });
};

// GET /api/friends — friendship status map for all users
// Returns: [{ userId, status: "friends" | "pending_sent" | "pending_received" }]
router.get("/", authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const [friends] = await db.execute(
      `SELECT friend_id AS userId, 'friends' AS status
       FROM friends WHERE user_id = ?`,
      [userId]
    );

    const [sent] = await db.execute(
      `SELECT receiver_id AS userId, 'pending_sent' AS status
       FROM friend_requests WHERE sender_id = ? AND status = 'pending'`,
      [userId]
    );

    const [received] = await db.execute(
      `SELECT sender_id AS userId, 'pending_received' AS status
       FROM friend_requests WHERE receiver_id = ? AND status = 'pending'`,
      [userId]
    );

    res.json([...friends, ...sent, ...received]);
  } catch (error) {
    console.error("Get friendships error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// GET /api/friends/requests — pending requests received (for notifications panel)
// Returns: [{ id, senderId, senderName, senderPic, status, time }]
router.get("/requests", authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const [rows] = await db.execute(
      `SELECT fr.id, fr.sender_id AS senderId, u.username AS senderName,
              u.profile_pic AS senderPic, fr.status, fr.created_at AS time
       FROM friend_requests fr
       JOIN users u ON fr.sender_id = u.id
       WHERE fr.receiver_id = ? AND fr.status = 'pending'`,
      [userId]
    );

    res.json(rows);
  } catch (error) {
    console.error("Get requests error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// POST /api/friends/request — send a friend request
router.post("/request", authenticateToken, async (req, res) => {
  try {
    const { targetUserId } = req.body;
    const senderId = req.user.id;

    if (!targetUserId) return res.status(400).json({ message: "targetUserId required" });
    if (senderId === Number(targetUserId)) {
      return res.status(400).json({ message: "Cannot add yourself" });
    }

    const [existing] = await db.execute(
      "SELECT id FROM friends WHERE (user_id=? AND friend_id=?) OR (user_id=? AND friend_id=?)",
      [senderId, targetUserId, targetUserId, senderId]
    );
    if (existing.length > 0) {
      return res.status(400).json({ message: "Already friends" });
    }

    const [pending] = await db.execute(
      "SELECT id FROM friend_requests WHERE sender_id=? AND receiver_id=? AND status='pending'",
      [senderId, targetUserId]
    );
    if (pending.length > 0) {
      return res.status(400).json({ message: "Request already sent" });
    }

    await db.execute(
      "INSERT INTO friend_requests (sender_id, receiver_id) VALUES (?, ?)",
      [senderId, targetUserId]
    );

    res.json({ message: "Friend request sent" });
  } catch (error) {
    console.error("Send request error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// POST /api/friends/accept — accept a friend request
router.post("/accept", authenticateToken, async (req, res) => {
  try {
    const { senderId } = req.body;
    const receiverId = req.user.id;

    if (!senderId) return res.status(400).json({ message: "senderId required" });

    const [rows] = await db.execute(
      "SELECT * FROM friend_requests WHERE sender_id=? AND receiver_id=? AND status='pending'",
      [senderId, receiverId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: "Friend request not found" });
    }

    // Add both directions to friends table
    await db.execute(
      "INSERT IGNORE INTO friends (user_id, friend_id) VALUES (?, ?), (?, ?)",
      [senderId, receiverId, receiverId, senderId]
    );

    // Mark request as accepted
    await db.execute(
      "UPDATE friend_requests SET status='accepted' WHERE sender_id=? AND receiver_id=?",
      [senderId, receiverId]
    );

    res.json({ message: "Friend added" });
  } catch (error) {
    console.error("Accept request error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// POST /api/friends/decline — decline a friend request
router.post("/decline", authenticateToken, async (req, res) => {
  try {
    const { senderId } = req.body;
    const receiverId = req.user.id;

    if (!senderId) return res.status(400).json({ message: "senderId required" });

    await db.execute(
      "UPDATE friend_requests SET status='declined' WHERE sender_id=? AND receiver_id=? AND status='pending'",
      [senderId, receiverId]
    );

    res.json({ message: "Request declined" });
  } catch (error) {
    console.error("Decline request error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// GET /api/friends/list — list of accepted friends (optional, kept for compatibility)
router.get("/list", authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const [friends] = await db.execute(
      `SELECT u.id, u.username, u.email, u.profile_pic, u.is_online
       FROM friends f
       JOIN users u ON f.friend_id = u.id
       WHERE f.user_id = ?`,
      [userId]
    );

    res.json(friends);
  } catch (error) {
    console.error("Get friends list error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;