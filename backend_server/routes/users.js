const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const db = require("../db");

// Ensure uploads directory exists
if (!fs.existsSync("./uploads")) {
  fs.mkdirSync("./uploads");
}

// Multer config
const storage = multer.diskStorage({
  destination: "./uploads",
  filename: (req, file, cb) => {
    cb(null, "profile_" + Date.now() + path.extname(file.originalname));
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp/;
    const ok = allowed.test(path.extname(file.originalname).toLowerCase());
    ok ? cb(null, true) : cb(new Error("Images only!"));
  },
});

// Verify token middleware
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

// GET /api/users - Kubona abantu bose (usibye current user)
router.get("/", verifyToken, async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT id, username, email, is_online, profile_pic
       FROM users 
       WHERE id != ?
       ORDER BY is_online DESC, username ASC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    console.error("GET /api/users error:", err);
    res.status(500).json({ message: "DB error: " + err.message });
  }
});

// POST /api/users/upload-pic - Upload profile picture
router.post("/upload-pic", verifyToken, upload.single("profilePic"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }
    
    const filename = req.file.filename;
    
    await db.execute(
      "UPDATE users SET profile_pic = ? WHERE id = ?",
      [filename, req.user.id]
    );
    
    res.json({ message: "Profile picture updated", profile_pic: filename });
  } catch (err) {
    console.error("Upload pic error:", err);
    res.status(500).json({ message: "Upload failed" });
  }
});

module.exports = router;