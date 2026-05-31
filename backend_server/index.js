require("dotenv").config();

const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");
const fs = require("fs");
const bcrypt = require("bcrypt");
const crypto = require("crypto");

// Import routes
const authRoutes = require("./routes/auth");
const usersRoutes = require("./routes/users");
const messagesRoutes = require("./routes/messages");
const friendsRoutes = require("./routes/friends");

const app = express();

// Middleware
app.use(cors({
  origin: ["http://localhost:5173", "http://localhost:3000"],
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Static files
app.use("/uploads", express.static(uploadDir));

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/messages", messagesRoutes);
app.use("/api/friends", friendsRoutes);

// ============ DATABASE CONNECTION ============
const db = require("./db");

// Test database connection and create tables if needed
(async () => {
  try {
    const [result] = await db.execute("SELECT 1");
    console.log("✅ Database connected successfully");
    
    // Check if tables exist
    const [tables] = await db.execute("SHOW TABLES");
    console.log(`📊 Found ${tables.length} tables in database`);
    
  } catch (err) {
    console.error("❌ Database connection failed:", err.message);
    console.log("💡 Make sure:");
    console.log("   1. MySQL server is running");
    console.log("   2. Database 'gunira_chat' exists");
    console.log("   3. Credentials in .env are correct");
    process.exit(1);
  }
})();

// ============ SOCKET.IO WITH BETTER CONFIGURATION ============
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: ["http://localhost:5173", "http://localhost:3000"],
    methods: ["GET", "POST"],
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization"]
  },
  transports: ["websocket", "polling"],
  allowEIO3: true,
  pingTimeout: 60000,
  pingInterval: 25000,
  connectTimeout: 45000,
  reconnection: true,
  reconnectionAttempts: 5,
  reconnectionDelay: 1000
});

const onlineUsers = new Map(); // userId (number) -> socketId

// Track socket connections
const socketConnections = new Map(); // socketId -> userId

io.on("connection", (socket) => {
  console.log("🟢 Socket connected:", socket.id);
  
  // Send acknowledgment to client
  socket.emit("connected", { message: "Connected to server", socketId: socket.id });

  // ── Heartbeat to keep connection alive ─────────────────────────────────
  socket.on("ping", () => {
    socket.emit("pong");
  });

  // ── User comes online ──────────────────────────────────────────────────
  socket.on("user_online", async ({ userId, username }) => {
    if (!userId) {
      console.log("No userId provided for socket:", socket.id);
      return;
    }
    
    const userIdNum = Number(userId);
    
    // Check if user already has another connection
    const existingSocketId = onlineUsers.get(userIdNum);
    if (existingSocketId && existingSocketId !== socket.id) {
      // Disconnect the old socket
      const oldSocket = io.sockets.sockets.get(existingSocketId);
      if (oldSocket) {
        console.log(`Closing old connection for user ${userId}`);
        oldSocket.emit("force_disconnect", { message: "New connection established" });
        oldSocket.disconnect(true);
      }
    }
    
    // Store new connection
    socket.userId = userIdNum;
    onlineUsers.set(userIdNum, socket.id);
    socketConnections.set(socket.id, userIdNum);
    
    console.log(`✅ ${username || userId} is online (Socket: ${socket.id})`);
    console.log("Online users:", [...onlineUsers.keys()]);

    try {
      await db.execute("UPDATE users SET is_online = 1 WHERE id = ?", [userId]);
    } catch (err) {
      console.error("DB update error:", err);
    }

    // Send online users list to the newly connected user
    socket.emit("online_users", [...onlineUsers.keys()]);
    
    // Broadcast to all other users
    socket.broadcast.emit("user_connected", userIdNum);
  });

  // ── Private message ────────────────────────────────────────────────────
  socket.on("send_private_message", async (data) => {
    const { senderId, receiverId, senderName, message, id: tempId } = data;
    if (!senderId || !receiverId || !message) return;

    const msgData = {
      id: tempId || `msg-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      senderId: Number(senderId),
      receiverId: Number(receiverId),
      senderName,
      message,
      time: new Date().toISOString(),
    };

    try {
      const [result] = await db.execute(
        "INSERT INTO messages (sender_id, receiver_id, content, created_at) VALUES (?, ?, ?, NOW())",
        [senderId, receiverId, message]
      );
      msgData.id = result.insertId;
    } catch (err) {
      console.error("Save message error:", err);
    }

    const receiverSocketId = onlineUsers.get(Number(receiverId));
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("receive_private_message", msgData);
    }

    socket.emit("message_sent", msgData);
  });

  // ── Typing indicator ───────────────────────────────────────────────────
  socket.on("typing", ({ senderId, receiverId, isTyping }) => {
    const receiverSocketId = onlineUsers.get(Number(receiverId));
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("typing_indicator", { senderId, isTyping });
    }
  });

  // ── Friend request: send ───────────────────────────────────────────────
  socket.on("send_friend_request", (data) => {
    const { receiverId, senderId, senderName, senderPic, time } = data;
    const receiverSocketId = onlineUsers.get(Number(receiverId));
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("friend_request_received", {
        id: `fr-${senderId}-${receiverId}-${Date.now()}`,
        senderId: Number(senderId),
        senderName,
        senderPic,
        status: "pending",
        time: time || new Date().toISOString(),
      });
    }
  });

  // ── Friend request: accept ─────────────────────────────────────────────
  socket.on("accept_friend_request", (data) => {
    const { senderId, receiverId } = data;
    const receiverSocketId = onlineUsers.get(Number(receiverId));
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("friend_request_accepted", {
        userId: Number(senderId),
      });
    }
  });

  // ── Friend request: decline ────────────────────────────────────────────
  socket.on("decline_friend_request", (data) => {
    const { senderId, receiverId } = data;
    const receiverSocketId = onlineUsers.get(Number(receiverId));
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("friend_request_declined", {
        userId: Number(senderId),
      });
    }
  });

  // ── Manual logout ──────────────────────────────────────────────────────
  socket.on("user_offline", async ({ userId }) => {
    if (!userId) return;
    const userIdNum = Number(userId);
    onlineUsers.delete(userIdNum);
    socketConnections.delete(socket.id);
    
    try {
      await db.execute("UPDATE users SET is_online = 0 WHERE id = ?", [userId]);
    } catch (err) {
      console.error("DB update error:", err);
    }
    
    socket.broadcast.emit("user_disconnected", userIdNum);
    console.log(`🔴 User ${userId} went offline (manual logout)`);
  });

  // ── Disconnect (tab close / network drop) ─────────────────────────────
  socket.on("disconnect", async (reason) => {
    console.log(`🔌 Socket ${socket.id} disconnected. Reason: ${reason}`);
    
    const userId = socket.userId;
    if (userId) {
      // Only remove if this socket is still the current one for this user
      const currentSocketId = onlineUsers.get(userId);
      if (currentSocketId === socket.id) {
        onlineUsers.delete(userId);
        socketConnections.delete(socket.id);
        
        try {
          await db.execute("UPDATE users SET is_online = 0 WHERE id = ?", [userId]);
        } catch (err) {
          console.error("DB update error:", err);
        }
        
        socket.broadcast.emit("user_disconnected", userId);
        console.log(`🔴 User ${userId} disconnected (Reason: ${reason})`);
      }
    }
  });

  // Handle errors
  socket.on("error", (error) => {
    console.error(`Socket error for ${socket.id}:`, error);
  });
});

// ============ PASSWORD RESET ENDPOINTS ============

// ─────────────────────────────────────────────
// VERIFY USER (email OR username)
// ─────────────────────────────────────────────
app.post("/api/auth/verify-user", async (req, res) => {
  try {
    const { email, username } = req.body;
    
    if (!email && !username) {
      return res.status(400).json({ 
        success: false, 
        message: "Please provide either email or username" 
      });
    }
    
    let query, params;
    if (email) {
      query = "SELECT id, username, email FROM users WHERE email = ?";
      params = [email];
    } else {
      query = "SELECT id, username, email FROM users WHERE username = ?";
      params = [username];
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
    
    await db.execute(
      "UPDATE users SET reset_token = ?, reset_token_expiry = ? WHERE id = ?",
      [resetToken, resetTokenExpiry, user.id]
    );
    
    res.json({
      success: true,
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

// ─────────────────────────────────────────────
// RESET PASSWORD (with validation)
// ─────────────────────────────────────────────
app.post("/api/auth/reset-password", async (req, res) => {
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
      "UPDATE users SET password = ?, updated_at = NOW(), reset_token = NULL, reset_token_expiry = NULL WHERE id = ?",
      [hashedPassword, userId]
    );
    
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

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// ============ START SERVER ============
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`\n🚀 Server running on port ${PORT}`);
  console.log(`📍 URL: http://localhost:${PORT}`);
  console.log(`📡 WebSocket: ws://localhost:${PORT}`);
  console.log(`💡 Ready to accept connections\n`);
});