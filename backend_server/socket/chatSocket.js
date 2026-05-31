// socket/chatSocket.js
// Yongera muri server.js/app.js yawe:
// const chatSocket = require("./socket/chatSocket");
// chatSocket(io, db);

const jwt = require("jsonwebtoken");

module.exports = (io, db) => {
  // Map: userId (number) → socketId
  const onlineUsers = new Map();

  io.on("connection", (socket) => {
    console.log("🟢 Socket connected:", socket.id);

    // ── User yinjiye online ─────────────────────────────────────────────────
    socket.on("user_online", ({ userId, username }) => {
      if (!userId) return;

      onlineUsers.set(Number(userId), socket.id);
      socket.userId = Number(userId);

      // Bika muri DB ko ari online
      db.execute("UPDATE users SET is_online = 1 WHERE id = ?", [userId])
        .catch(err => console.error("DB online update error:", err));

      // Menyesha bose ko yinjiye
      socket.broadcast.emit("user_connected", Number(userId));

      // Ohereza uwasinze liste y'abari online
      socket.emit("online_users", [...onlineUsers.keys()]);

      console.log(`✅ ${username} (${userId}) is online`);
    });

    // ── Kohereza private message ────────────────────────────────────────────
    socket.on("send_private_message", async ({ senderId, receiverId, senderName, message }) => {
      if (!senderId || !receiverId || !message) return;

      const msgData = {
        senderId: Number(senderId),
        receiverId: Number(receiverId),
        senderName,
        message,
        time: new Date().toISOString(),
      };

      // Bika muri DB
      try {
        const [result] = await db.execute(
          "INSERT INTO messages (sender_id, receiver_id, content) VALUES (?, ?, ?)",
          [senderId, receiverId, message]
        );
        msgData.id = result.insertId;
      } catch (err) {
        console.error("Save message DB error:", err);
      }

      // Ohereza uwakiriye (niba ari online)
      const receiverSocketId = onlineUsers.get(Number(receiverId));
      if (receiverSocketId) {
        io.to(receiverSocketId).emit("receive_private_message", msgData);
      }

      // Subiza na sender (confirmation)
      socket.emit("message_sent", msgData);
    });

    // ── Typing indicator ────────────────────────────────────────────────────
    socket.on("typing", ({ senderId, receiverId, isTyping }) => {
      const receiverSocketId = onlineUsers.get(Number(receiverId));
      if (receiverSocketId) {
        io.to(receiverSocketId).emit("typing_indicator", {
          senderId: Number(senderId),
          isTyping,
        });
      }
    });

    // ── User yasohoka (logout) ──────────────────────────────────────────────
    socket.on("user_offline", ({ userId }) => {
      if (userId) {
        onlineUsers.delete(Number(userId));
        db.execute("UPDATE users SET is_online = 0 WHERE id = ?", [userId])
          .catch(err => console.error("DB offline update:", err));
        socket.broadcast.emit("user_disconnected", Number(userId));
      }
    });

    // ── Disconnect (browser ifunzwe/internet yacitse) ──────────────────────
    socket.on("disconnect", () => {
      const userId = socket.userId;
      if (userId) {
        onlineUsers.delete(userId);
        db.execute("UPDATE users SET is_online = 0 WHERE id = ?", [userId])
          .catch(err => console.error("DB disconnect update:", err));
        socket.broadcast.emit("user_disconnected", userId);
        console.log(`🔴 User ${userId} disconnected`);
      }
    });
  });
};

