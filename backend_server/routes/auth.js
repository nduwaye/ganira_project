const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const path = require("path");
const db = require("../db");
const crypto = require("crypto");

// ================= UPLOAD CONFIG =================
const storage = multer.diskStorage({
  destination: "./uploads",
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});
const upload = multer({ storage });

// ================= REGISTER =================
router.post("/register", upload.single("profilePic"), async (req, res) => {
  try {
    const { username, email, password } = req.body;
    const profile_pic = req.file ? req.file.filename : null;

    if (!username || !email || !password) {
      return res.status(400).json({ message: "All fields required" });
    }

    // Check if email exists
    const [existing] = await db.execute("SELECT id FROM users WHERE email = ?", [email]);
    if (existing.length > 0) {
      return res.status(409).json({ message: "Email already exists" });
    }

    // Check if username exists
    const [existingUsername] = await db.execute("SELECT id FROM users WHERE username = ?", [username]);
    if (existingUsername.length > 0) {
      return res.status(409).json({ message: "Username already taken" });
    }

    // Validate password strength
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(password)) {
      return res.status(400).json({ 
        message: "Password must contain uppercase, lowercase, number, symbol, and be at least 8 characters" 
      });
    }

    const hashed = await bcrypt.hash(password, 10);
    await db.execute(
      "INSERT INTO users (username, email, password, profile_pic) VALUES (?, ?, ?, ?)",
      [username, email, hashed, profile_pic]
    );

    res.json({ message: "Account created successfully" });
  } catch (error) {
    console.error("Register error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// ================= LOGIN =================
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password required" });
    }

    const [rows] = await db.execute("SELECT * FROM users WHERE email = ?", [email]);
    if (rows.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    const user = rows[0];
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ message: "Wrong password" });
    }

    // Check if JWT_SECRET exists
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      console.error("❌ JWT_SECRET is missing in .env file");
      return res.status(500).json({ message: "Server configuration error" });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, email: user.email },
      jwtSecret,
      { expiresIn: "7d" }
    );

    // Update user online status
    try {
      await db.execute("UPDATE users SET is_online = 1, last_login = NOW() WHERE id = ?", [user.id]);
    } catch (err) {
      // If last_login column doesn't exist, just update is_online
      if (err.code === 'ER_BAD_FIELD_ERROR') {
        await db.execute("UPDATE users SET is_online = 1 WHERE id = ?", [user.id]);
      }
    }

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        profile_pic: user.profile_pic,
        is_online: 1,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// ================= VERIFY USER (EMAIL OR USERNAME) =================
router.post("/verify-user", async (req, res) => {
  try {
    const { email, username } = req.body;
    
    if (!email && !username) {
      return res.status(400).json({ 
        success: false, 
        message: "Please provide either email or username" 
      });
    }
    
    let query, params;
    if (email && email.trim() !== "") {
      query = "SELECT id, username, email FROM users WHERE email = ?";
      params = [email.trim()];
    } else if (username && username.trim() !== "") {
      query = "SELECT id, username, email FROM users WHERE username = ?";
      params = [username.trim()];
    } else {
      return res.status(400).json({ 
        success: false, 
        message: "Email or username cannot be empty" 
      });
    }
    
    const [users] = await db.execute(query, params);
    
    if (users.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: "User not found. Please check your email or username." 
      });
    }
    
    const user = users[0];
    
    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString("hex");
    const resetTokenExpiry = new Date(Date.now() + 3600000); // 1 hour
    
    try {
      await db.execute(
        "UPDATE users SET reset_token = ?, reset_token_expiry = ? WHERE id = ?",
        [resetToken, resetTokenExpiry, user.id]
      );
    } catch (err) {
      // If columns don't exist, just continue
      console.log("Reset token columns not available");
    }
    
    res.json({
      success: true,
      message: "User verified successfully",
      user: {
        id: user.id,
        username: user.username,
        email: user.email
      }
    });
  } catch (error) {
    console.error("Verify user error:", error);
    res.status(500).json({ 
      success: false, 
      message: "Server error. Please try again." 
    });
  }
});

// ================= RESET PASSWORD =================
router.post("/reset-password", async (req, res) => {
  try {
    const { userId, newPassword } = req.body;
    
    if (!userId || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "User ID and new password are required"
      });
    }
    
    // Validate password strength
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    
    if (!passwordRegex.test(newPassword)) {
      return res.status(400).json({
        success: false,
        message: "Password must contain uppercase, lowercase, number, symbol, and be at least 8 characters"
      });
    }
    
    // Check if user exists
    const [users] = await db.execute("SELECT id FROM users WHERE id = ?", [userId]);
    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }
    
    // Hash new password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(newPassword, saltRounds);
    
    // Update user password
    await db.execute(
      "UPDATE users SET password = ? WHERE id = ?",
      [hashedPassword, userId]
    );
    
    // Try to clear reset token if columns exist
    try {
      await db.execute(
        "UPDATE users SET reset_token = NULL, reset_token_expiry = NULL WHERE id = ?",
        [userId]
      );
    } catch (err) {
      // Ignore if columns don't exist
      console.log("Reset token columns not found, skipping cleanup");
    }
    
    res.json({
      success: true,
      message: "Password updated successfully! You can now login with your new password."
    });
  } catch (error) {
    console.error("Reset password error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to reset password. Please try again."
    });
  }
});

// ================= FORGOT PASSWORD =================
router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email required" });

    const [rows] = await db.execute("SELECT id, username FROM users WHERE email = ?", [email]);
    if (rows.length === 0) {
      return res.status(404).json({ message: "Email not found" });
    }

    const user = rows[0];
    
    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString("hex");
    const resetTokenExpiry = new Date(Date.now() + 3600000);
    
    try {
      await db.execute(
        "UPDATE users SET reset_token = ?, reset_token_expiry = ? WHERE id = ?",
        [resetToken, resetTokenExpiry, user.id]
      );
    } catch (err) {
      console.log("Reset token columns not available");
    }
    
    res.json({ 
      success: true,
      message: "If an account exists with this email, you will receive a reset link." 
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// ================= VERIFY RESET TOKEN =================
router.post("/verify-reset-token", async (req, res) => {
  try {
    const { token } = req.body;
    
    if (!token) {
      return res.status(400).json({
        success: false,
        message: "Token is required"
      });
    }
    
    const [users] = await db.execute(
      "SELECT id, email, username FROM users WHERE reset_token = ? AND reset_token_expiry > NOW()",
      [token]
    );
    
    if (users.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset token. Please request a new one."
      });
    }
    
    res.json({
      success: true,
      userId: users[0].id,
      email: users[0].email,
      username: users[0].username
    });
  } catch (error) {
    console.error("Verify token error:", error);
    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
});

// ================= LOGOUT =================
router.post("/logout", async (req, res) => {
  try {
    const { userId } = req.body;
    
    if (userId) {
      await db.execute("UPDATE users SET is_online = 0 WHERE id = ?", [userId]);
    }
    
    res.json({ message: "Logged out successfully" });
  } catch (error) {
    console.error("Logout error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;