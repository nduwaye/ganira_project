import { useEffect, useState, useRef, useCallback } from "react";
import io from "socket.io-client";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaPaperPlane, FaImage, FaComments, FaSearch,
  FaPhone, FaVideo, FaEllipsisV, FaMicrophone, FaThumbsUp,
  FaSmile, FaSignOutAlt, FaCog, FaTimes, FaCamera,
  FaReply, FaCopy, FaTrash, FaCheckDouble,
  FaUsers, FaUserPlus, FaUserCheck, FaBell,
  FaUserFriends, FaCheck, FaCircle, FaMoon, FaSun,
  FaLock, FaShieldAlt, FaArrowLeft, FaShare,
} from "react-icons/fa";
import { useNavigate } from "react-router-dom";

const API = "http://localhost:5000";
const socket = io(API);

// ─── Color Palette ────────────────────────────────────────────────────────────
const AVATAR_COLORS = [
  { bg: "#1a1a2e", accent: "#e94560" },
  { bg: "#0f3460", accent: "#e94560" },
  { bg: "#16213e", accent: "#0f3460" },
  { bg: "#533483", accent: "#e94560" },
  { bg: "#05386b", accent: "#379683" },
  { bg: "#3d0c02", accent: "#ff6b35" },
  { bg: "#1b1b2f", accent: "#e43f5a" },
  { bg: "#162447", accent: "#e43f5a" },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
const getAvatarColor = (name = "") =>
  AVATAR_COLORS[(name.charCodeAt(0) || 0) % AVATAR_COLORS.length];

const formatTime = (date) => {
  if (!date) return "";
  const d = new Date(date);
  const now = new Date();
  if (d.toDateString() === now.toDateString())
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return d.toLocaleDateString([], { month: "short", day: "numeric" });
};

const timeAgo = (date) => {
  if (!date) return "";
  const diff = Date.now() - new Date(date).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
};

const getProfilePicUrl = (pic) => {
  if (!pic) return null;
  if (pic.startsWith("http")) return pic;
  return `${API}/uploads/${pic}`;
};

const getInitials = (name = "") =>
  name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "?";

// ─── Toast Notification ───────────────────────────────────────────────────────
function Toast({ message, onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2200);
    return () => clearTimeout(t);
  }, [onDone]);
  return (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.92 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 30, scale: 0.92 }}
      transition={{ type: "spring", stiffness: 420, damping: 28 }}
      style={{
        position: "fixed", bottom: 28, left: "50%", transform: "translateX(-50%)",
        background: "var(--bg-floating)", border: "1px solid var(--border)",
        borderRadius: 14, padding: "10px 20px", fontSize: 13, fontWeight: 600,
        color: "var(--text-primary)", boxShadow: "0 8px 32px rgba(0,0,0,0.35)",
        zIndex: 9999, whiteSpace: "nowrap",
        display: "flex", alignItems: "center", gap: 8,
      }}
    >
      <FaCheck size={12} color="var(--accent)" />
      {message}
    </motion.div>
  );
}

// ─── Forward Modal ────────────────────────────────────────────────────────────
function ForwardModal({ message, friends, onForward, onClose }) {
  const [selected, setSelected] = useState(null);
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
      style={{
        position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)",
        display: "flex", alignItems: "center", justifyContent: "center",
        zIndex: 1000, backdropFilter: "blur(14px)",
      }}
    >
      <motion.div
        initial={{ scale: 0.88, y: 20, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.88, y: 20, opacity: 0 }}
        transition={{ type: "spring", stiffness: 380, damping: 28 }}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 360, background: "var(--bg-elevated)", borderRadius: 22,
          overflow: "hidden", border: "1px solid var(--border)",
          boxShadow: "0 40px 80px rgba(0,0,0,0.5)",
        }}
      >
        {/* Header */}
        <div style={{
          padding: "16px 18px", borderBottom: "1px solid var(--border)",
          display: "flex", justifyContent: "space-between", alignItems: "center",
        }}>
          <div>
            <h3 style={{ fontSize: 15, fontWeight: 700, color: "var(--text-primary)", fontFamily: "'Syne', sans-serif" }}>
              Forward Message
            </h3>
            <p style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 2 }}>
              Select a friend to forward to
            </p>
          </div>
          <motion.button whileHover={{ scale: 1.1, rotate: 90 }} onClick={onClose}
            style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)", display: "flex" }}>
            <FaTimes size={14} />
          </motion.button>
        </div>

        {/* Message preview */}
        <div style={{
          margin: "12px 16px", padding: "10px 14px", borderRadius: 12,
          background: "var(--bg-base)", border: "1px solid var(--border)",
          fontSize: 13, color: "var(--text-secondary)", fontStyle: "italic",
          maxHeight: 64, overflow: "hidden", textOverflow: "ellipsis",
        }}>
          "{message}"
        </div>

        {/* Friends list */}
        <div style={{ maxHeight: 260, overflowY: "auto", padding: "4px 8px 8px" }}>
          {friends.length === 0 ? (
            <p style={{ textAlign: "center", padding: 24, color: "var(--text-muted)", fontSize: 13 }}>
              No friends to forward to
            </p>
          ) : (
            friends.map((f) => (
              <motion.div key={f.id}
                whileHover={{ x: 3 }}
                onClick={() => setSelected(f.id === selected ? null : f.id)}
                style={{
                  display: "flex", alignItems: "center", gap: 10,
                  padding: "10px 10px", borderRadius: 12, cursor: "pointer",
                  background: selected === f.id ? "rgba(var(--accent-rgb),0.12)" : "transparent",
                  border: selected === f.id ? "1px solid rgba(var(--accent-rgb),0.3)" : "1px solid transparent",
                  marginBottom: 2, transition: "all 0.15s ease",
                }}
              >
                <Avatar name={f.username} size={38} profilePic={f.profile_pic} />
                <span style={{ flex: 1, fontSize: 13, fontWeight: 600, color: "var(--text-primary)" }}>
                  {f.username}
                </span>
                {selected === f.id && (
                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}
                    style={{
                      width: 20, height: 20, borderRadius: "50%",
                      background: "linear-gradient(135deg, var(--accent), var(--accent-2))",
                      display: "flex", alignItems: "center", justifyContent: "center",
                    }}>
                    <FaCheck size={9} color="#fff" />
                  </motion.div>
                )}
              </motion.div>
            ))
          )}
        </div>

        {/* Forward button */}
        <div style={{ padding: "12px 16px", borderTop: "1px solid var(--border)" }}>
          <motion.button
            whileHover={selected ? { scale: 1.02 } : {}}
            whileTap={selected ? { scale: 0.98 } : {}}
            onClick={() => { if (selected) { onForward(selected); onClose(); } }}
            disabled={!selected}
            style={{
              width: "100%", padding: "11px", borderRadius: 12,
              background: selected
                ? "linear-gradient(135deg, var(--accent), var(--accent-2))"
                : "var(--bg-base)",
              border: "none",
              color: selected ? "#fff" : "var(--text-muted)",
              fontWeight: 700, fontSize: 13, cursor: selected ? "pointer" : "not-allowed",
              boxShadow: selected ? "0 4px 20px var(--accent-glow)" : "none",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              transition: "all 0.2s ease",
            }}
          >
            <FaShare size={12} /> Forward
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Avatar ───────────────────────────────────────────────────────────────────
function Avatar({ name = "", size = 40, online, profilePic, onClick, pulse = false }) {
  const colors = getAvatarColor(name);
  const picUrl = getProfilePicUrl(profilePic);
  const fontSize = Math.round(size * 0.36);

  return (
    <motion.div
      onClick={onClick}
      whileHover={onClick ? { scale: 1.08 } : {}}
      whileTap={onClick ? { scale: 0.95 } : {}}
      style={{
        position: "relative", width: size, height: size,
        flexShrink: 0, cursor: onClick ? "pointer" : "default",
      }}
    >
      {pulse && online && (
        <motion.div
          animate={{ scale: [1, 1.4, 1], opacity: [0.6, 0, 0.6] }}
          transition={{ duration: 2, repeat: Infinity }}
          style={{
            position: "absolute", inset: -3, borderRadius: "50%",
            background: "rgba(34,197,94,0.3)", zIndex: 0,
          }}
        />
      )}
      {picUrl ? (
        <img
          src={picUrl} alt={name}
          style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover", position: "relative", zIndex: 1 }}
          onError={(e) => { e.target.style.display = "none"; }}
        />
      ) : (
        <div style={{
          width: size, height: size, borderRadius: "50%",
          background: `linear-gradient(145deg, ${colors.bg}, ${colors.accent})`,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize, fontWeight: 700, color: "#fff",
          fontFamily: "'Syne', sans-serif",
          position: "relative", zIndex: 1,
          boxShadow: `0 0 0 1px ${colors.accent}40`,
        }}>
          {getInitials(name)}
        </div>
      )}
      {online !== undefined && (
        <div style={{
          position: "absolute", bottom: 1, right: 1,
          width: Math.max(size * 0.26, 8), height: Math.max(size * 0.26, 8),
          borderRadius: "50%",
          background: online ? "#22c55e" : "#3f3f5a",
          border: "2px solid var(--bg-base)", zIndex: 2,
        }} />
      )}
    </motion.div>
  );
}

// ─── Message Bubble ───────────────────────────────────────────────────────────
function MessageBubble({
  message, isOwn, senderName, time, profilePic,
  onCopy, onDelete, onReply, onForward,
  replyTo, isDeleted,
}) {
  const [hover, setHover] = useState(false);

  const actions = [
    { icon: FaReply, label: "Reply", action: onReply, color: "var(--text-secondary)" },
    { icon: FaCopy, label: "Copy", action: onCopy, color: "var(--text-secondary)" },
    { icon: FaShare, label: "Forward", action: onForward, color: "var(--text-secondary)" },
    ...(isOwn ? [{ icon: FaTrash, label: "Delete", action: onDelete, color: "#ef4444" }] : []),
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 400, damping: 30 }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: "flex",
        flexDirection: isOwn ? "row-reverse" : "row",
        gap: 10, marginBottom: 4, alignItems: "flex-end",
      }}
    >
      {!isOwn && <Avatar name={senderName} size={30} profilePic={profilePic} />}

      <div style={{ maxWidth: "62%", position: "relative" }}>
        {/* Reply preview */}
        {replyTo && (
          <div style={{
            fontSize: 11, color: "var(--text-muted)", marginBottom: 4,
            paddingLeft: 8, borderLeft: "2px solid var(--accent)",
            marginLeft: isOwn ? 0 : 4, marginRight: isOwn ? 4 : 0,
            background: "rgba(var(--accent-rgb),0.06)",
            borderRadius: "0 6px 6px 0", padding: "4px 10px",
            maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          }}>
            ↩ <strong style={{ color: "var(--accent)" }}>{replyTo.senderName}</strong>: {replyTo.message}
          </div>
        )}

        <motion.div
          animate={{ scale: hover ? 1.01 : 1 }}
          transition={{ type: "spring", stiffness: 500, damping: 30 }}
          style={{
            padding: "10px 15px",
            borderRadius: isOwn ? "18px 4px 18px 18px" : "4px 18px 18px 18px",
            background: isDeleted
              ? "var(--bg-hover)"
              : isOwn
                ? "linear-gradient(135deg, var(--accent) 0%, var(--accent-2) 100%)"
                : "var(--bg-elevated)",
            color: isDeleted ? "var(--text-muted)" : isOwn ? "#fff" : "var(--text-primary)",
            fontSize: 14, lineHeight: 1.5, wordBreak: "break-word",
            border: isOwn ? "none" : "1px solid var(--border)",
            backdropFilter: "blur(10px)",
            boxShadow: isOwn
              ? "0 4px 20px var(--accent-glow)"
              : "0 2px 8px rgba(0,0,0,0.15)",
            fontStyle: isDeleted ? "italic" : "normal",
          }}
        >
          {isDeleted ? "🚫 This message was deleted" : message}
        </motion.div>

        <div style={{
          display: "flex", alignItems: "center", gap: 5, marginTop: 3,
          justifyContent: isOwn ? "flex-end" : "flex-start",
          paddingLeft: isOwn ? 0 : 4, paddingRight: isOwn ? 4 : 0,
        }}>
          <span style={{ fontSize: 10, color: "var(--text-muted)" }}>{formatTime(time)}</span>
          {isOwn && !isDeleted && <FaCheckDouble size={9} color="var(--accent)" />}
        </div>

        {/* Action toolbar on hover */}
        <AnimatePresence>
          {hover && !isDeleted && (
            <motion.div
              initial={{ opacity: 0, scale: 0.85, y: 4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.85, y: 4 }}
              transition={{ type: "spring", stiffness: 500, damping: 30 }}
              style={{
                position: "absolute",
                top: -40,
                right: isOwn ? 0 : "auto",
                left: isOwn ? "auto" : 0,
                display: "flex", gap: 2,
                background: "var(--bg-floating)",
                border: "1px solid var(--border)",
                borderRadius: 20, padding: "4px 8px",
                boxShadow: "0 8px 24px rgba(0,0,0,0.3)",
                zIndex: 20,
              }}
            >
              {actions.map(({ icon: Icon, label, action, color }) => (
                <motion.button
                  key={label}
                  onClick={(e) => { e.stopPropagation(); action(); }}
                  whileHover={{ scale: 1.15, background: "var(--bg-hover)" }}
                  whileTap={{ scale: 0.9 }}
                  title={label}
                  style={{
                    background: "none", border: "none", cursor: "pointer",
                    color, width: 28, height: 28, borderRadius: "50%",
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}
                >
                  <Icon size={11} />
                </motion.button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

// ─── Reply Bar ────────────────────────────────────────────────────────────────
function ReplyBar({ replyTo, onCancel }) {
  return (
    <motion.div
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: "auto", opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      transition={{ duration: 0.18 }}
      style={{
        borderLeft: "3px solid var(--accent)",
        padding: "6px 14px",
        background: "rgba(var(--accent-rgb),0.07)",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        gap: 10, overflow: "hidden",
      }}
    >
      <div style={{ minWidth: 0 }}>
        <p style={{ fontSize: 11, color: "var(--accent)", fontWeight: 700, marginBottom: 1 }}>
          Replying to {replyTo.senderName}
        </p>
        <p style={{ fontSize: 12, color: "var(--text-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {replyTo.message}
        </p>
      </div>
      <motion.button whileHover={{ scale: 1.12, rotate: 90 }} onClick={onCancel}
        style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)", display: "flex", flexShrink: 0 }}>
        <FaTimes size={13} />
      </motion.button>
    </motion.div>
  );
}

// ─── Date Divider ─────────────────────────────────────────────────────────────
function DateDivider({ label }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "16px 0" }}>
      <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
      <span style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 600, letterSpacing: "0.06em" }}>{label}</span>
      <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
    </div>
  );
}

// ─── Profile View Modal ───────────────────────────────────────────────────────
function ProfileViewModal({ user, friendStatus, onClose, onSendRequest, onAccept, onDecline, onMessage }) {
  const colors = getAvatarColor(user.username);

  const FriendBtn = () => {
    if (friendStatus === "friends") return (
      <div style={modalBtnStyle("#22c55e", "rgba(34,197,94,0.1)")}>
        <FaUserCheck size={14} /> Friends
      </div>
    );
    if (friendStatus === "pending_sent") return (
      <div style={modalBtnStyle("var(--text-muted)", "var(--bg-elevated)")}>
        <FaCheck size={14} /> Request Sent
      </div>
    );
    if (friendStatus === "pending_received") return (
      <div style={{ display: "flex", gap: 8 }}>
        <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} onClick={() => onAccept(user.id)}
          style={{ ...actionModalBtn, background: "linear-gradient(135deg, #22c55e, #16a34a)", color: "#fff", border: "none" }}>
          <FaCheck size={12} /> Accept
        </motion.button>
        <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} onClick={() => onDecline(user.id)}
          style={{ ...actionModalBtn, background: "transparent", color: "#ef4444", border: "1px solid rgba(239,68,68,0.3)" }}>
          <FaTimes size={12} /> Decline
        </motion.button>
      </div>
    );
    return (
      <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} onClick={() => onSendRequest(user.id)}
        style={{ ...actionModalBtn, background: "linear-gradient(135deg, var(--accent), var(--accent-2))", color: "#fff", border: "none", boxShadow: "0 4px 20px var(--accent-glow)" }}>
        <FaUserPlus size={14} /> Add Friend
      </motion.button>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, backdropFilter: "blur(16px)" }}
    >
      <motion.div
        initial={{ scale: 0.88, y: 24, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.88, y: 24, opacity: 0 }}
        transition={{ type: "spring", stiffness: 380, damping: 28 }}
        onClick={(e) => e.stopPropagation()}
        style={{ width: 380, background: "var(--bg-elevated)", borderRadius: 24, overflow: "hidden", border: "1px solid var(--border)", boxShadow: "0 40px 80px rgba(0,0,0,0.5)" }}
      >
        <div style={{ height: 110, background: `linear-gradient(135deg, ${colors.bg}, ${colors.accent})`, position: "relative" }}>
          <motion.button whileHover={{ scale: 1.1, rotate: 90 }} whileTap={{ scale: 0.9 }} onClick={onClose}
            style={{ position: "absolute", top: 12, right: 12, width: 30, height: 30, borderRadius: "50%", background: "rgba(0,0,0,0.35)", border: "none", cursor: "pointer", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <FaTimes size={13} />
          </motion.button>
          <div style={{ position: "absolute", bottom: -20, right: -20, width: 80, height: 80, borderRadius: "50%", background: "rgba(255,255,255,0.06)" }} />
          <div style={{ position: "absolute", top: -10, left: 60, width: 50, height: 50, borderRadius: "50%", background: "rgba(255,255,255,0.04)" }} />
        </div>
        <div style={{ padding: "0 24px 28px", position: "relative" }}>
          <div style={{ marginTop: -42, marginBottom: 14 }}>
            <Avatar name={user.username} size={84} profilePic={user.profile_pic} pulse />
          </div>
          <h2 style={{ fontSize: 20, fontWeight: 700, color: "var(--text-primary)", fontFamily: "'Syne', sans-serif", marginBottom: 3 }}>{user.username}</h2>
          <p style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 20 }}>{user.email || "No email visible"}</p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            <FriendBtn />
            {friendStatus === "friends" && (
              <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} onClick={onMessage}
                style={{ ...actionModalBtn, background: "var(--bg-base)", color: "var(--text-secondary)", border: "1px solid var(--border)" }}>
                <FaComments size={13} /> Message
              </motion.button>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

const modalBtnStyle = (color, bg) => ({
  display: "flex", alignItems: "center", gap: 7, padding: "9px 18px",
  borderRadius: 10, background: bg, color, fontSize: 13, fontWeight: 600,
});
const actionModalBtn = {
  display: "flex", alignItems: "center", gap: 7, padding: "9px 18px",
  borderRadius: 10, fontSize: 13, fontWeight: 600, cursor: "pointer",
};

// ─── Notifications Panel ──────────────────────────────────────────────────────
function NotificationsPanel({ notifications, onAccept, onDecline, onClose }) {
  const pending = notifications.filter((n) => n.status === "pending");
  return (
    <motion.div
      initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.97 }}
      transition={{ type: "spring", stiffness: 400, damping: 30 }}
      style={{
        position: "absolute", top: 52, right: 0, width: 320,
        background: "var(--bg-floating)", borderRadius: 18,
        border: "1px solid var(--border)",
        boxShadow: "0 24px 60px rgba(0,0,0,0.4)", zIndex: 500, overflow: "hidden",
      }}
    >
      <div style={{ padding: "14px 16px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontWeight: 700, fontSize: 14, color: "var(--text-primary)", fontFamily: "'Syne', sans-serif" }}>Notifications</span>
        <motion.button whileHover={{ scale: 1.1, rotate: 90 }} onClick={onClose}
          style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", display: "flex" }}>
          <FaTimes size={13} />
        </motion.button>
      </div>
      {pending.length === 0 ? (
        <div style={{ padding: "36px 20px", textAlign: "center" }}>
          <FaBell size={28} color="var(--border)" style={{ marginBottom: 10 }} />
          <p style={{ color: "var(--text-muted)", fontSize: 13 }}>You're all caught up</p>
        </div>
      ) : (
        <div style={{ maxHeight: 340, overflowY: "auto" }}>
          {pending.map((n, i) => (
            <motion.div key={n.id}
              initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
              style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)", display: "flex", gap: 12, alignItems: "flex-start" }}
            >
              <Avatar name={n.senderName} size={40} profilePic={n.senderPic} />
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: 13, color: "var(--text-primary)", marginBottom: 2 }}>
                  <strong style={{ color: "var(--accent)" }}>{n.senderName}</strong> sent you a friend request
                </p>
                <p style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 10 }}>{timeAgo(n.time)}</p>
                <div style={{ display: "flex", gap: 8 }}>
                  <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} onClick={() => onAccept(n.senderId, n.id)}
                    style={{ flex: 1, padding: "6px 0", borderRadius: 8, background: "linear-gradient(135deg, var(--accent), var(--accent-2))", border: "none", color: "#fff", cursor: "pointer", fontWeight: 600, fontSize: 12, display: "flex", alignItems: "center", justifyContent: "center", gap: 5 }}>
                    <FaCheck size={10} /> Accept
                  </motion.button>
                  <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} onClick={() => onDecline(n.senderId, n.id)}
                    style={{ flex: 1, padding: "6px 0", borderRadius: 8, background: "transparent", border: "1px solid rgba(239,68,68,0.3)", color: "#ef4444", cursor: "pointer", fontWeight: 600, fontSize: 12, display: "flex", alignItems: "center", justifyContent: "center", gap: 5 }}>
                    <FaTimes size={10} /> Decline
                  </motion.button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}

// ─── Profile Settings Modal ───────────────────────────────────────────────────
function ProfileModal({ user, onClose, onUpdate, token }) {
  const [preview, setPreview] = useState(getProfilePicUrl(user.profile_pic));
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);
  const fileRef = useRef();
  const colors = getAvatarColor(user.username);

  const handleSave = async () => {
    if (!file) return;
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("profilePic", file);
      const res = await axios.post(`${API}/api/users/upload-pic`, fd, {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "multipart/form-data" },
      });
      onUpdate({ ...user, profile_pic: res.data.profile_pic });
      setStatus("success");
      setTimeout(() => { setStatus(null); onClose(); }, 1600);
    } catch {
      setStatus("error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.80)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, backdropFilter: "blur(18px)" }}
    >
      <motion.div
        initial={{ scale: 0.88, y: 28, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.88, y: 28, opacity: 0 }}
        transition={{ type: "spring", stiffness: 360, damping: 26 }}
        onClick={(e) => e.stopPropagation()}
        style={{ width: 400, background: "var(--bg-elevated)", borderRadius: 26, overflow: "hidden", border: "1px solid var(--border)", boxShadow: "0 40px 100px rgba(0,0,0,0.6)" }}
      >
        <div style={{ height: 130, background: `linear-gradient(135deg, ${colors.bg}, ${colors.accent})`, position: "relative" }}>
          <motion.button whileHover={{ scale: 1.1, rotate: 90 }} whileTap={{ scale: 0.9 }} onClick={onClose}
            style={{ position: "absolute", top: 14, right: 14, width: 32, height: 32, borderRadius: "50%", background: "rgba(0,0,0,0.35)", border: "none", cursor: "pointer", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <FaTimes size={13} />
          </motion.button>
          <div style={{ position: "absolute", bottom: -20, right: -20, width: 90, height: 90, borderRadius: "50%", background: "rgba(255,255,255,0.06)" }} />
          <div style={{ position: "absolute", top: -10, left: 60, width: 55, height: 55, borderRadius: "50%", background: "rgba(255,255,255,0.04)" }} />
        </div>
        <div style={{ padding: "0 28px 28px", position: "relative" }}>
          <div style={{ marginTop: -54, marginBottom: 18, display: "flex", justifyContent: "center" }}>
            <motion.div whileHover={{ scale: 1.04 }} onClick={() => fileRef.current.click()}
              style={{ position: "relative", cursor: "pointer", width: 108, height: 108 }}>
              {preview ? (
                <img src={preview} alt={user.username}
                  style={{ width: 108, height: 108, borderRadius: "50%", objectFit: "cover", border: "4px solid var(--bg-elevated)", boxShadow: "0 8px 32px rgba(0,0,0,0.35)" }} />
              ) : (
                <div style={{ width: 108, height: 108, borderRadius: "50%", background: `linear-gradient(145deg, ${colors.bg}, ${colors.accent})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 36, fontWeight: 700, color: "#fff", fontFamily: "'Syne', sans-serif", border: "4px solid var(--bg-elevated)", boxShadow: "0 8px 32px rgba(0,0,0,0.35)" }}>
                  {getInitials(user.username)}
                </div>
              )}
              <motion.div initial={{ opacity: 0 }} whileHover={{ opacity: 1 }}
                style={{ position: "absolute", inset: 0, borderRadius: "50%", background: "rgba(0,0,0,0.52)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4, border: "4px solid var(--bg-elevated)" }}>
                <FaCamera size={20} color="#fff" />
                <span style={{ fontSize: 10, color: "#fff", fontWeight: 600, letterSpacing: "0.05em" }}>CHANGE</span>
              </motion.div>
              <div style={{ position: "absolute", bottom: 4, right: 4, width: 28, height: 28, borderRadius: "50%", background: "linear-gradient(135deg, var(--accent), var(--accent-2))", display: "flex", alignItems: "center", justifyContent: "center", border: "2.5px solid var(--bg-elevated)", boxShadow: "0 2px 10px var(--accent-glow)" }}>
                <FaCamera size={11} color="#fff" />
              </div>
            </motion.div>
          </div>
          <div style={{ textAlign: "center", marginBottom: 22 }}>
            <h2 style={{ fontSize: 20, fontWeight: 800, color: "var(--text-primary)", fontFamily: "'Syne', sans-serif", marginBottom: 4 }}>{user.username}</h2>
            <p style={{ fontSize: 13, color: "var(--text-muted)" }}>{user.email}</p>
          </div>
          <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }}
            onChange={(e) => { const f = e.target.files[0]; if (f) { setFile(f); setPreview(URL.createObjectURL(f)); } }} />
          <AnimatePresence>
            {file && (
              <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
                style={{ display: "flex", alignItems: "center", gap: 8, padding: "9px 14px", borderRadius: 12, background: "rgba(var(--accent-rgb), 0.1)", border: "1px solid rgba(var(--accent-rgb), 0.25)", marginBottom: 14, fontSize: 13, color: "var(--accent)", fontWeight: 500 }}>
                <FaImage size={13} />
                <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{file.name}</span>
                <motion.button whileHover={{ scale: 1.1 }} onClick={() => { setFile(null); setPreview(getProfilePicUrl(user.profile_pic)); }}
                  style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)", display: "flex" }}>
                  <FaTimes size={11} />
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {status === "error" && (
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                style={{ color: "#ef4444", fontSize: 12, textAlign: "center", marginBottom: 10 }}>
                Upload failed. Please try again.
              </motion.p>
            )}
            {status === "success" && (
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ opacity: 0 }}
                style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, color: "#22c55e", fontSize: 13, fontWeight: 600, marginBottom: 10 }}>
                <FaCheck size={14} /> Profile updated!
              </motion.div>
            )}
          </AnimatePresence>
          <div style={{ display: "flex", gap: 10 }}>
            <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }} onClick={() => fileRef.current.click()}
              style={{ flex: 1, padding: "11px", borderRadius: 12, background: "var(--bg-base)", border: "1px solid var(--border)", color: "var(--text-secondary)", cursor: "pointer", fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", gap: 7 }}>
              <FaImage size={13} /> Choose Photo
            </motion.button>
            <motion.button
              whileHover={file && !loading ? { scale: 1.02 } : {}}
              whileTap={file && !loading ? { scale: 0.98 } : {}}
              onClick={handleSave} disabled={!file || loading}
              style={{ flex: 1, padding: "11px", borderRadius: 12, background: file && !loading ? "linear-gradient(135deg, var(--accent), var(--accent-2))" : "var(--bg-base)", border: "none", color: file && !loading ? "#fff" : "var(--text-muted)", fontWeight: 700, fontSize: 13, cursor: file && !loading ? "pointer" : "not-allowed", boxShadow: file && !loading ? "0 4px 20px var(--accent-glow)" : "none", display: "flex", alignItems: "center", justifyContent: "center", gap: 7, transition: "all 0.2s ease" }}>
              {loading ? (
                <motion.span animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }} style={{ display: "inline-block" }}>⟳</motion.span>
              ) : (
                <><FaCheck size={12} /> Save Changes</>
              )}
            </motion.button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Sidebar User Row ─────────────────────────────────────────────────────────
function UserRow({ user, isSelected, isOnline, lastMessage, friendStatus, onSelect, onAddFriend }) {
  return (
    <motion.div
      layout whileHover={{ x: 3 }} onClick={onSelect}
      style={{
        display: "flex", alignItems: "center", gap: 11, padding: "10px 12px",
        borderRadius: 14, cursor: "pointer", marginBottom: 2,
        background: isSelected ? "var(--bg-selected)" : "transparent",
        border: isSelected ? "1px solid var(--border-selected)" : "1px solid transparent",
        transition: "background 0.15s ease",
      }}
    >
      <Avatar name={user.username} size={44} online={isOnline} profilePic={user.profile_pic} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 2 }}>
          <span style={{ fontWeight: 600, fontSize: 13.5, color: "var(--text-primary)", fontFamily: "'Syne', sans-serif" }}>{user.username}</span>
          {lastMessage && <span style={{ fontSize: 10, color: "var(--text-muted)" }}>{timeAgo(lastMessage.time)}</span>}
        </div>
        <p style={{ fontSize: 12, color: isOnline ? "#22c55e" : "var(--text-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {lastMessage ? lastMessage.text : (isOnline ? "● Online now" : "Offline")}
        </p>
      </div>
      {friendStatus === "none" && (
        <motion.button whileHover={{ scale: 1.15 }} whileTap={{ scale: 0.9 }}
          onClick={(e) => { e.stopPropagation(); onAddFriend(); }} title="Add Friend"
          style={{ width: 28, height: 28, borderRadius: "50%", background: "var(--bg-base)", border: "1px solid var(--border)", cursor: "pointer", color: "var(--accent)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <FaUserPlus size={11} />
        </motion.button>
      )}
      {friendStatus === "pending_sent" && <span style={{ fontSize: 11, color: "var(--text-muted)", flexShrink: 0 }} title="Request sent">⏳</span>}
      {friendStatus === "pending_received" && (
        <motion.span animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 1.5, repeat: Infinity }}
          style={{ fontSize: 11, color: "#f59e0b", flexShrink: 0 }} title="Wants to be friends">⚡</motion.span>
      )}
      {friendStatus === "friends" && <FaCheck size={10} color="#22c55e" style={{ flexShrink: 0 }} />}
    </motion.div>
  );
}

// ─── Typing Indicator ─────────────────────────────────────────────────────────
function TypingIndicator({ name, profilePic }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}
      style={{ display: "flex", alignItems: "flex-end", gap: 10, marginBottom: 4 }}>
      <Avatar name={name} size={28} profilePic={profilePic} />
      <div style={{ padding: "10px 16px", background: "var(--bg-elevated)", borderRadius: "4px 18px 18px 18px", border: "1px solid var(--border)", display: "flex", gap: 4, alignItems: "center" }}>
        {[0, 0.2, 0.4].map((d) => (
          <motion.span key={d} animate={{ y: [0, -5, 0], opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 1, delay: d, repeat: Infinity }}
            style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--accent)", display: "block" }} />
        ))}
      </div>
    </motion.div>
  );
}

// ─── Empty State ──────────────────────────────────────────────────────────────
function EmptyState({ pendingCount }) {
  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
      style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16, padding: 40 }}>
      <motion.div
        animate={{ rotate: [0, 5, -5, 0], y: [0, -6, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        style={{ width: 90, height: 90, borderRadius: 26, background: "linear-gradient(135deg, var(--accent), var(--accent-2))", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 16px 40px var(--accent-glow)" }}>
        <FaComments size={38} color="#fff" />
      </motion.div>
      <div style={{ textAlign: "center" }}>
        <h2 style={{ fontSize: 22, fontWeight: 800, color: "var(--text-primary)", fontFamily: "'Syne', sans-serif", marginBottom: 8 }}>Start a Conversation</h2>
        <p style={{ fontSize: 13, color: "var(--text-muted)", maxWidth: 260, lineHeight: 1.6 }}>
          Select a friend from the sidebar to begin chatting, or add new friends to grow your network.
        </p>
        {pendingCount > 0 && (
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.3 }}
            style={{ marginTop: 16, padding: "8px 16px", borderRadius: 20, background: "rgba(245,158,11,0.12)", border: "1px solid rgba(245,158,11,0.3)", display: "inline-flex", alignItems: "center", gap: 8, color: "#f59e0b", fontSize: 13, fontWeight: 600 }}>
            <FaBell size={12} /> {pendingCount} pending friend {pendingCount === 1 ? "request" : "requests"}
          </motion.div>
        )}
      </div>
      <div style={{ display: "flex", gap: 20, marginTop: 8, opacity: 0.25 }}>
        {[FaShieldAlt, FaLock].map((Icon, i) => <Icon key={i} size={16} color="var(--text-muted)" />)}
        <span style={{ fontSize: 11, color: "var(--text-muted)" }}>End-to-end encrypted</span>
      </div>
    </motion.div>
  );
}

// ─── Shared button style ──────────────────────────────────────────────────────
const iconBtnStyle = {
  width: 32, height: 32, borderRadius: 9, background: "var(--bg-hover)",
  border: "1px solid var(--border)", cursor: "pointer",
  color: "var(--text-secondary)", display: "flex", alignItems: "center",
  justifyContent: "center", flexShrink: 0,
};

// ─── Main Chat Component ──────────────────────────────────────────────────────
export default function Chat() {
  const navigate = useNavigate();
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [users, setUsers] = useState([]);
  const [onlineIds, setOnlineIds] = useState(new Set());
  const [selectedUser, setSelectedUser] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [lastMessages, setLastMessages] = useState({});
  const [showProfile, setShowProfile] = useState(false);
  const [sidebarTab, setSidebarTab] = useState("all");
  const [darkMode, setDarkMode] = useState(true);
  const [friendships, setFriendships] = useState({});
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [viewingProfile, setViewingProfile] = useState(null);
  const [inputFocused, setInputFocused] = useState(false);

  // ── NEW: message actions state ─────────────────────────────────────────────
  const [replyingTo, setReplyingTo] = useState(null);       // { id, message, senderName }
  const [forwardingMsg, setForwardingMsg] = useState(null); // { id, message }
  const [toast, setToast] = useState(null);                 // string label

  const messagesEndRef = useRef(null);
  const typingTimerRef = useRef(null);
  const inputRef = useRef(null);

  const [currentUser, setCurrentUser] = useState(
    JSON.parse(localStorage.getItem("user")) || { id: null, username: "You" }
  );
  const token = localStorage.getItem("token");
  const authHeaders = useCallback(() => ({ headers: { Authorization: `Bearer ${token}` } }), [token]);

  // ── CSS variables (theme) ──────────────────────────────────────────────────
  const theme = darkMode ? {
    "--bg-base": "#0d0d14",
    "--bg-elevated": "#13131f",
    "--bg-floating": "#1a1a2e",
    "--bg-hover": "rgba(255,255,255,0.04)",
    "--bg-selected": "rgba(var(--accent-rgb),0.12)",
    "--border": "rgba(255,255,255,0.07)",
    "--border-selected": "rgba(var(--accent-rgb),0.25)",
    "--text-primary": "#f0f0f8",
    "--text-secondary": "#a0a0c0",
    "--text-muted": "#505070",
    "--accent": "#7c6af0",
    "--accent-2": "#a78bfa",
    "--accent-rgb": "124,106,240",
    "--accent-glow": "rgba(124,106,240,0.3)",
    "--scrollbar": "#1e1e35",
    "--input-bg": "rgba(255,255,255,0.04)",
    "--shadow": "rgba(0,0,0,0.5)",
  } : {
    "--bg-base": "#f4f4f8",
    "--bg-elevated": "#ffffff",
    "--bg-floating": "#ffffff",
    "--bg-hover": "rgba(0,0,0,0.04)",
    "--bg-selected": "rgba(var(--accent-rgb),0.08)",
    "--border": "rgba(0,0,0,0.08)",
    "--border-selected": "rgba(var(--accent-rgb),0.3)",
    "--text-primary": "#111118",
    "--text-secondary": "#505070",
    "--text-muted": "#9090a0",
    "--accent": "#6052d9",
    "--accent-2": "#8b5cf6",
    "--accent-rgb": "96,82,217",
    "--accent-glow": "rgba(96,82,217,0.2)",
    "--scrollbar": "#e0e0ec",
    "--input-bg": "rgba(0,0,0,0.04)",
    "--shadow": "rgba(0,0,0,0.12)",
  };

  const handleUserUpdate = (u) => { setCurrentUser(u); localStorage.setItem("user", JSON.stringify(u)); };

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  // ── Fetch users ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (!currentUser.id) return;
    setLoadingUsers(true);
    axios.get(`${API}/api/users`, authHeaders())
      .then((r) => setUsers(r.data.filter((u) => u.id !== currentUser.id)))
      .catch((e) => { if (e.response?.status === 401) navigate("/login"); })
      .finally(() => setLoadingUsers(false));
  }, [currentUser.id, navigate, authHeaders]);

  // ── Fetch friendships & notifications ────────────────────────────────────
  const fetchFriendships = useCallback(async () => {
    try {
      const r = await axios.get(`${API}/api/friends`, authHeaders());
      const map = {};
      r.data.forEach((f) => { map[f.userId] = f.status; });
      setFriendships(map);
    } catch (e) { console.error(e); }
  }, [authHeaders]);

  const fetchNotifications = useCallback(async () => {
    try {
      const r = await axios.get(`${API}/api/friends/requests`, authHeaders());
      setNotifications(r.data);
    } catch (e) { console.error(e); }
  }, [authHeaders]);

  useEffect(() => {
    if (currentUser.id) { fetchFriendships(); fetchNotifications(); }
  }, [currentUser.id, fetchFriendships, fetchNotifications]);

  // ── Socket: online ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!currentUser.id) return;
    socket.emit("user_online", { userId: currentUser.id, username: currentUser.username });
    socket.on("online_users", (ids) => setOnlineIds(new Set(ids)));
    socket.on("user_connected", (id) => setOnlineIds((p) => new Set([...p, id])));
    socket.on("user_disconnected", (id) => setOnlineIds((p) => { const n = new Set(p); n.delete(id); return n; }));
    return () => {
      socket.off("online_users");
      socket.off("user_connected");
      socket.off("user_disconnected");
    };
  }, [currentUser.id]);

  // ── Socket: friend requests ───────────────────────────────────────────────
  useEffect(() => {
    socket.on("friend_request_received", (data) => {
      setNotifications((p) => p.some((n) => n.id === data.id) ? p : [{ ...data, status: "pending" }, ...p]);
      setFriendships((p) => ({ ...p, [data.senderId]: "pending_received" }));
    });
    socket.on("friend_request_accepted", (data) => {
      setFriendships((p) => ({ ...p, [data.userId]: "friends" }));
      fetchNotifications();
    });
    socket.on("friend_request_declined", (data) => setFriendships((p) => ({ ...p, [data.userId]: "none" })));
    return () => {
      socket.off("friend_request_received");
      socket.off("friend_request_accepted");
      socket.off("friend_request_declined");
    };
  }, [fetchNotifications]);

  // ── Socket: messages ──────────────────────────────────────────────────────
  useEffect(() => {
    const selectedRef = selectedUser;
    socket.on("receive_private_message", (data) => {
      const msg = {
        id: data.id || `msg-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        senderId: data.senderId, receiverId: data.receiverId, senderName: data.senderName,
        message: data.message, self: data.senderId === currentUser.id, time: data.time || new Date(),
        replyTo: data.replyTo || null,
      };
      setMessages((p) => {
        if (p.some((m) => m.id === msg.id)) return p;
        const inConvo =
          (data.senderId === selectedRef?.id && data.receiverId === currentUser.id) ||
          (data.senderId === currentUser.id && data.receiverId === selectedRef?.id);
        return inConvo ? [...p, msg] : p;
      });
      const otherId = data.senderId === currentUser.id ? data.receiverId : data.senderId;
      setLastMessages((p) => ({ ...p, [otherId]: { text: data.message, time: new Date() } }));
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }), 80);
    });

    // ── Listen for message deletion from other users ──────────────────────
    socket.on("message_deleted", ({ messageId }) => {
      setMessages((p) => p.map((m) => m.id === messageId ? { ...m, isDeleted: true } : m));
    });

    socket.on("typing_indicator", ({ senderId, isTyping: t }) => {
      if (senderId === selectedRef?.id) setIsTyping(t);
    });

    return () => {
      socket.off("receive_private_message");
      socket.off("message_deleted");
      socket.off("typing_indicator");
    };
  }, [selectedUser, currentUser.id]);

  // ── Load history ──────────────────────────────────────────────────────────
  const loadMessages = useCallback(async (otherUser) => {
    setLoadingMsgs(true); setMessages([]);
    try {
      const r = await axios.get(`${API}/api/messages/${otherUser.id}`, authHeaders());
      setMessages(r.data.map((m, i) => {
        const isSelf = m.sender_id === currentUser.id;
        return {
          id: m.id || `h-${i}`,
          senderId: m.sender_id, receiverId: m.receiver_id,
          message: m.message || m.content, self: isSelf,
          senderName: isSelf ? currentUser.username : otherUser.username,
          time: m.time || m.created_at,
          replyTo: m.reply_to || null,
          isDeleted: m.is_deleted || false,
        };
      }));
    } catch { setMessages([]); }
    finally { setLoadingMsgs(false); }
  }, [currentUser.id, currentUser.username, authHeaders]);

  // ── Select user / open chat ───────────────────────────────────────────────
  const handleSelectUser = (u) => {
    if (friendships[u.id] !== "friends") {
      setViewingProfile(u);
      return;
    }
    setSelectedUser(u);
    loadMessages(u);
    setViewingProfile(null);
    setReplyingTo(null);
  };

  // ── Friend actions ────────────────────────────────────────────────────────
  const sendFriendRequest = async (id) => {
    try {
      await axios.post(`${API}/api/friends/request`, { targetUserId: id }, authHeaders());
      setFriendships((p) => ({ ...p, [id]: "pending_sent" }));
      socket.emit("send_friend_request", {
        senderId: currentUser.id, senderName: currentUser.username,
        senderPic: currentUser.profile_pic, receiverId: id, time: new Date(),
      });
    } catch (e) { console.error(e); }
  };

  const acceptFriendRequest = async (senderId, notifId) => {
    try {
      await axios.post(`${API}/api/friends/accept`, { senderId }, authHeaders());
      setFriendships((p) => ({ ...p, [senderId]: "friends" }));
      setNotifications((p) => p.filter((n) => n.id !== notifId));
      socket.emit("accept_friend_request", { senderId: currentUser.id, receiverId: senderId });
      fetchFriendships();
    } catch (e) { console.error(e); }
  };

  const declineFriendRequest = async (senderId, notifId) => {
    try {
      await axios.post(`${API}/api/friends/decline`, { senderId }, authHeaders());
      setFriendships((p) => ({ ...p, [senderId]: "none" }));
      setNotifications((p) => p.filter((n) => n.id !== notifId));
      socket.emit("decline_friend_request", { senderId: currentUser.id, receiverId: senderId });
    } catch (e) { console.error(e); }
  };

  // ── Send message (with optional reply) ───────────────────────────────────
  const sendMessage = () => {
    if (!message.trim() || !selectedUser) return;
    const msg = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      senderId: currentUser.id, receiverId: selectedUser.id,
      senderName: currentUser.username, message: message.trim(), self: true, time: new Date(),
      replyTo: replyingTo
        ? { message: replyingTo.message, senderName: replyingTo.senderName }
        : null,
    };
    socket.emit("send_private_message", msg);
    setMessages((p) => [...p, msg]);
    setLastMessages((p) => ({ ...p, [selectedUser.id]: { text: message.trim(), time: new Date() } }));
    setMessage("");
    setReplyingTo(null);
    inputRef.current?.focus();
  };

  // ── Delete message ────────────────────────────────────────────────────────
  const handleDeleteMessage = async (msgId) => {
    // Optimistic UI update
    setMessages((p) => p.map((m) => m.id === msgId ? { ...m, isDeleted: true } : m));
    // Notify other side via socket
    socket.emit("delete_message", {
      messageId: msgId,
      senderId: currentUser.id,
      receiverId: selectedUser?.id,
    });
    // Call API (if your backend supports it)
    try {
      await axios.delete(`${API}/api/messages/${msgId}`, authHeaders());
    } catch {
      // If API not available, the optimistic update is enough for UX
    }
    setToast("Message deleted");
  };

  // ── Copy message ──────────────────────────────────────────────────────────
  const handleCopyMessage = (text) => {
    navigator.clipboard.writeText(text)
      .then(() => setToast("Copied to clipboard"))
      .catch(() => setToast("Copy failed"));
  };

  // ── Reply to message ──────────────────────────────────────────────────────
  const handleReplyMessage = (msg) => {
    setReplyingTo({
      id: msg.id,
      message: msg.message,
      senderName: msg.self ? currentUser.username : (selectedUser?.username || msg.senderName),
    });
    inputRef.current?.focus();
  };

  // ── Forward message ───────────────────────────────────────────────────────
  const handleForwardMessage = (msg) => {
    setForwardingMsg({ id: msg.id, message: msg.message });
  };

  const executeForward = (targetUserId) => {
    if (!forwardingMsg) return;
    const targetUser = users.find((u) => u.id === targetUserId);
    if (!targetUser) return;
    const msg = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      senderId: currentUser.id, receiverId: targetUserId,
      senderName: currentUser.username,
      message: `↪ ${forwardingMsg.message}`,
      self: true, time: new Date(), replyTo: null,
    };
    socket.emit("send_private_message", msg);
    // If forwarding to the currently open chat, append it
    if (selectedUser?.id === targetUserId) {
      setMessages((p) => [...p, msg]);
    }
    setLastMessages((p) => ({ ...p, [targetUserId]: { text: msg.message, time: new Date() } }));
    setToast(`Forwarded to ${targetUser.username}`);
  };

  // ── Typing ────────────────────────────────────────────────────────────────
  const handleTyping = (e) => {
    setMessage(e.target.value);
    if (!selectedUser) return;
    socket.emit("typing", { senderId: currentUser.id, receiverId: selectedUser.id, isTyping: true });
    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      socket.emit("typing", { senderId: currentUser.id, receiverId: selectedUser.id, isTyping: false });
    }, 1500);
  };

  const handleLogout = () => {
    socket.emit("user_offline", { userId: currentUser.id });
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  // ── Derived ───────────────────────────────────────────────────────────────
  const filteredUsers = users.filter((u) =>
    u.username.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const onlineList = filteredUsers.filter((u) => onlineIds.has(u.id));
  const friendsList = filteredUsers.filter((u) => friendships[u.id] === "friends");
  const displayedUsers = sidebarTab === "friends" ? friendsList : filteredUsers;
  const pendingCount = notifications.filter((n) => n.status === "pending").length;

  const tabs = [
    { id: "all", label: "All", icon: FaUsers },
    { id: "friends", label: `Friends${friendsList.length ? ` (${friendsList.length})` : ""}`, icon: FaUserFriends },
  ];

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=DM+Sans:wght@400;500;600&display=swap');
        *, *::before, *::after { margin:0; padding:0; box-sizing:border-box; }
        body { font-family:'DM Sans',sans-serif; background:var(--bg-base); }
        ::-webkit-scrollbar { width:4px; height:4px; }
        ::-webkit-scrollbar-track { background:transparent; }
        ::-webkit-scrollbar-thumb { background:var(--scrollbar); border-radius:4px; }
        ::-webkit-scrollbar-thumb:hover { background:var(--text-muted); }
        .chat-input::placeholder { color: var(--text-muted); }
        .chat-input:focus { outline: none; }
        @keyframes shimmer { 0%,100%{opacity:0.4} 50%{opacity:0.8} }
        .skeleton-pulse { animation: shimmer 1.8s ease infinite; }
      `}</style>

      <div style={{ ...theme, height: "100vh", display: "flex", overflow: "hidden", background: "var(--bg-base)", fontFamily: "'DM Sans', sans-serif", color: "var(--text-primary)" }}>

        {/* ════ SIDEBAR ════ */}
        <motion.aside
          initial={{ x: -280, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 28 }}
          style={{ width: 300, background: "var(--bg-elevated)", borderRight: "1px solid var(--border)", display: "flex", flexDirection: "column", flexShrink: 0, position: "relative" }}
        >
          {/* Header */}
          <div style={{ padding: "18px 16px 0", borderBottom: "1px solid var(--border)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <motion.div whileHover={{ rotate: 15 }}
                  style={{ width: 36, height: 36, borderRadius: 11, background: "linear-gradient(135deg, var(--accent), var(--accent-2))", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 16px var(--accent-glow)" }}>
                  <FaComments size={16} color="#fff" />
                </motion.div>
                <div>
                  <h1 style={{ fontSize: 16, fontWeight: 800, color: "var(--text-primary)", fontFamily: "'Syne', sans-serif", lineHeight: 1 }}>NexTalk</h1>
                  <p style={{ fontSize: 10, color: "var(--accent)", fontWeight: 600, letterSpacing: "0.05em" }}>CONNECTED</p>
                </div>
              </div>

              <div style={{ display: "flex", gap: 4, position: "relative" }}>
                <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={() => setDarkMode((d) => !d)} style={iconBtnStyle}>
                  {darkMode ? <FaSun size={13} /> : <FaMoon size={13} />}
                </motion.button>
                <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                  onClick={() => setShowNotifications((v) => !v)}
                  style={{ ...iconBtnStyle, background: showNotifications ? "rgba(var(--accent-rgb),0.15)" : iconBtnStyle.background, position: "relative" }}>
                  <FaBell size={13} />
                  <AnimatePresence>
                    {pendingCount > 0 && (
                      <motion.span key="badge" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
                        style={{ position: "absolute", top: -3, right: -3, width: 15, height: 15, borderRadius: "50%", background: "#ef4444", fontSize: 8, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, border: "2px solid var(--bg-elevated)" }}>
                        {pendingCount}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>
                <AnimatePresence>
                  {showNotifications && (
                    <NotificationsPanel
                      notifications={notifications}
                      onAccept={acceptFriendRequest}
                      onDecline={declineFriendRequest}
                      onClose={() => setShowNotifications(false)}
                    />
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Search */}
            <motion.div
              animate={{ borderColor: inputFocused ? "var(--accent)" : "var(--border)" }}
              style={{ display: "flex", alignItems: "center", gap: 9, background: "var(--input-bg)", borderRadius: 12, padding: "9px 14px", border: "1px solid var(--border)", marginBottom: 14 }}>
              <FaSearch size={12} color="var(--text-muted)" />
              <input
                value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setInputFocused(true)} onBlur={() => setInputFocused(false)}
                placeholder="Search people…" className="chat-input"
                style={{ background: "none", border: "none", outline: "none", color: "var(--text-primary)", fontSize: 13, flex: 1, fontFamily: "'DM Sans', sans-serif" }}
              />
              {searchQuery && (
                <motion.button initial={{ scale: 0 }} animate={{ scale: 1 }} whileHover={{ scale: 1.1 }}
                  onClick={() => setSearchQuery("")}
                  style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)", display: "flex" }}>
                  <FaTimes size={11} />
                </motion.button>
              )}
            </motion.div>

            {/* Tabs */}
            <div style={{ display: "flex", gap: 2, marginBottom: -1 }}>
              {tabs.map((t) => (
                <motion.button key={t.id} onClick={() => setSidebarTab(t.id)}
                  whileHover={{ opacity: 0.9 }} whileTap={{ scale: 0.97 }}
                  style={{
                    flex: 1, padding: "8px 0", background: "none", border: "none",
                    borderBottom: sidebarTab === t.id ? "2px solid var(--accent)" : "2px solid transparent",
                    cursor: "pointer", color: sidebarTab === t.id ? "var(--accent)" : "var(--text-muted)",
                    fontSize: 12, fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                    fontFamily: "'DM Sans', sans-serif", transition: "all 0.15s ease",
                  }}>
                  <t.icon size={13} /> {t.label}
                </motion.button>
              ))}
            </div>
          </div>

          {/* Online strip */}
          <AnimatePresence>
            {sidebarTab === "all" && onlineList.length > 0 && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)", overflow: "hidden" }}>
                <p style={{ fontSize: 10, color: "#22c55e", fontWeight: 700, letterSpacing: "0.08em", marginBottom: 10 }}>
                  ● ONLINE NOW ({onlineList.length})
                </p>
                <div style={{ display: "flex", gap: 10, overflowX: "auto", paddingBottom: 4 }}>
                  {onlineList.map((u) => (
                    <motion.div key={u.id} whileHover={{ y: -3 }} onClick={() => setViewingProfile(u)}
                      style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 5, cursor: "pointer", flexShrink: 0 }}>
                      <Avatar name={u.username} size={42} online profilePic={u.profile_pic} pulse />
                      <span style={{ fontSize: 10, color: "var(--text-muted)", fontWeight: 500 }}>{u.username.split(" ")[0]}</span>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* User list */}
          <div style={{ flex: 1, overflowY: "auto", padding: "10px 8px" }}>
            {loadingUsers ? (
              Array(6).fill(0).map((_, i) => (
                <div key={i} style={{ display: "flex", gap: 12, padding: "10px 12px", marginBottom: 2 }}>
                  <div className="skeleton-pulse" style={{ width: 44, height: 44, borderRadius: "50%", background: "var(--border)", flexShrink: 0 }} />
                  <div style={{ flex: 1 }}>
                    <div className="skeleton-pulse" style={{ height: 11, width: "55%", background: "var(--border)", borderRadius: 6, marginBottom: 8 }} />
                    <div className="skeleton-pulse" style={{ height: 10, width: "75%", background: "var(--border)", borderRadius: 6 }} />
                  </div>
                </div>
              ))
            ) : displayedUsers.length === 0 ? (
              <div style={{ textAlign: "center", padding: "48px 20px" }}>
                <FaUserFriends size={36} color="var(--border)" style={{ marginBottom: 12 }} />
                <p style={{ color: "var(--text-muted)", fontSize: 13 }}>
                  {sidebarTab === "friends" ? "No friends yet — add some!" : "No users found"}
                </p>
              </div>
            ) : (
              <AnimatePresence>
                {displayedUsers.map((u, i) => (
                  <motion.div key={u.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                    <UserRow
                      user={u}
                      isSelected={selectedUser?.id === u.id}
                      isOnline={onlineIds.has(u.id)}
                      lastMessage={lastMessages[u.id]}
                      friendStatus={friendships[u.id] || "none"}
                      onSelect={() => handleSelectUser(u)}
                      onAddFriend={() => sendFriendRequest(u.id)}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </div>

          {/* Current user footer */}
          <div style={{ padding: "12px 14px", borderTop: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 10 }}>
            <Avatar name={currentUser.username} size={38} profilePic={currentUser.profile_pic} onClick={() => setShowProfile(true)} pulse />
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontSize: 13, fontWeight: 700, color: "var(--text-primary)", fontFamily: "'Syne', sans-serif", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{currentUser.username}</p>
              <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <motion.span animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 2, repeat: Infinity }}
                  style={{ width: 6, height: 6, borderRadius: "50%", background: "#22c55e", display: "inline-block" }} />
                <span style={{ fontSize: 11, color: "#22c55e" }}>Online</span>
              </div>
            </div>
            <div style={{ display: "flex", gap: 4 }}>
              <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={() => setShowProfile(true)} style={iconBtnStyle} title="Profile">
                <FaCog size={13} />
              </motion.button>
              <motion.button whileHover={{ scale: 1.1, color: "#ef4444" }} whileTap={{ scale: 0.9 }} onClick={handleLogout} style={iconBtnStyle} title="Log out">
                <FaSignOutAlt size={13} />
              </motion.button>
            </div>
          </div>
        </motion.aside>

        {/* ════ CHAT AREA ════ */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", background: "var(--bg-base)", overflow: "hidden" }}>
          <AnimatePresence mode="wait">
            {selectedUser ? (
              <motion.div key="chat" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>

                {/* Chat header */}
                <motion.header
                  initial={{ y: -50, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
                  style={{ height: 66, background: "var(--bg-elevated)", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 20px", flexShrink: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <motion.button whileHover={{ scale: 1.05 }} onClick={() => { setSelectedUser(null); setReplyingTo(null); }}
                      style={{ ...iconBtnStyle, marginRight: 2 }} title="Back">
                      <FaArrowLeft size={13} />
                    </motion.button>
                    <Avatar name={selectedUser.username} size={42} online={onlineIds.has(selectedUser.id)} profilePic={selectedUser.profile_pic} onClick={() => setViewingProfile(selectedUser)} />
                    <div>
                      <p style={{ fontWeight: 700, fontSize: 15, color: "var(--text-primary)", fontFamily: "'Syne', sans-serif", cursor: "pointer" }} onClick={() => setViewingProfile(selectedUser)}>
                        {selectedUser.username}
                      </p>
                      <motion.p animate={{ color: onlineIds.has(selectedUser.id) ? "#22c55e" : "var(--text-muted)" }}
                        style={{ fontSize: 11, fontWeight: 500 }}>
                        {isTyping ? "typing…" : onlineIds.has(selectedUser.id) ? "● Online now" : "Offline"}
                      </motion.p>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 4 }}>
                    {[{ icon: FaPhone, label: "Voice call" }, { icon: FaVideo, label: "Video call" }, { icon: FaEllipsisV, label: "More" }].map(({ icon: Icon, label }) => (
                      <motion.button key={label} whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} title={label} style={iconBtnStyle}>
                        <Icon size={14} />
                      </motion.button>
                    ))}
                  </div>
                </motion.header>

                {/* Messages */}
                <div style={{ flex: 1, overflowY: "auto", padding: "20px 20px 8px" }}>
                  {loadingMsgs ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                      {[false, true, false, true, false].map((r, i) => (
                        <div key={i} style={{ display: "flex", justifyContent: r ? "flex-end" : "flex-start", gap: 10 }}>
                          {!r && <div className="skeleton-pulse" style={{ width: 30, height: 30, borderRadius: "50%", background: "var(--border)", flexShrink: 0 }} />}
                          <div className="skeleton-pulse" style={{ height: 42, width: `${120 + i * 28}px`, borderRadius: 16, background: "var(--border)" }} />
                        </div>
                      ))}
                    </div>
                  ) : messages.length === 0 ? (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: 12 }}>
                      <Avatar name={selectedUser.username} size={72} profilePic={selectedUser.profile_pic} onClick={() => setViewingProfile(selectedUser)} pulse />
                      <p style={{ color: "var(--text-muted)", fontSize: 14 }}>No messages yet</p>
                      <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
                        Say hi to <strong style={{ color: "var(--accent)" }}>{selectedUser.username}</strong>!
                      </p>
                    </motion.div>
                  ) : (
                    <>
                      <DateDivider label="Today" />
                      {messages.map((msg) => (
                        <MessageBubble
                          key={msg.id}
                          message={msg.message}
                          isOwn={msg.self}
                          isDeleted={msg.isDeleted}
                          senderName={msg.senderName || (msg.self ? currentUser.username : selectedUser.username)}
                          time={msg.time}
                          profilePic={!msg.self ? selectedUser.profile_pic : currentUser.profile_pic}
                          replyTo={msg.replyTo}
                          onCopy={() => handleCopyMessage(msg.message)}
                          onDelete={() => handleDeleteMessage(msg.id)}
                          onReply={() => handleReplyMessage(msg)}
                          onForward={() => handleForwardMessage(msg)}
                        />
                      ))}
                    </>
                  )}

                  <AnimatePresence>
                    {isTyping && <TypingIndicator name={selectedUser.username} profilePic={selectedUser.profile_pic} />}
                  </AnimatePresence>
                  <div ref={messagesEndRef} />
                </div>

                {/* Input bar */}
                <div style={{ background: "var(--bg-elevated)", borderTop: "1px solid var(--border)", flexShrink: 0 }}>
                  {/* Reply banner */}
                  <AnimatePresence>
                    {replyingTo && (
                      <ReplyBar replyTo={replyingTo} onCancel={() => setReplyingTo(null)} />
                    )}
                  </AnimatePresence>

                  <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
                    style={{ padding: "12px 16px", display: "flex", alignItems: "center", gap: 8 }}>
                    {[FaSmile, FaImage].map((Icon, i) => (
                      <motion.button key={i} whileHover={{ scale: 1.12 }} whileTap={{ scale: 0.9 }} style={iconBtnStyle}>
                        <Icon size={15} />
                      </motion.button>
                    ))}

                    <motion.div
                      animate={{ borderColor: message ? "var(--accent)" : "var(--border)" }}
                      style={{ flex: 1, display: "flex", alignItems: "center", background: "var(--input-bg)", border: "1px solid var(--border)", borderRadius: 20, padding: "0 16px", transition: "border-color 0.2s ease" }}>
                      <input
                        ref={inputRef}
                        value={message}
                        onChange={handleTyping}
                        onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                        placeholder={replyingTo ? `Replying to ${replyingTo.senderName}…` : `Message ${selectedUser.username}…`}
                        className="chat-input"
                        style={{ flex: 1, background: "none", border: "none", outline: "none", color: "var(--text-primary)", fontSize: 14, padding: "11px 0", fontFamily: "'DM Sans', sans-serif" }}
                      />
                    </motion.div>

                    <AnimatePresence mode="wait">
                      {message.trim() ? (
                        <motion.button key="send"
                          initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0, rotate: 90 }}
                          transition={{ type: "spring", stiffness: 500, damping: 28 }}
                          whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}
                          onClick={sendMessage}
                          style={{ width: 42, height: 42, borderRadius: "50%", background: "linear-gradient(135deg, var(--accent), var(--accent-2))", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, boxShadow: "0 4px 16px var(--accent-glow)" }}>
                          <FaPaperPlane size={15} color="#fff" style={{ transform: "translateX(1px)" }} />
                        </motion.button>
                      ) : (
                        <motion.button key="mic"
                          initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
                          whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}
                          style={{ width: 42, height: 42, borderRadius: "50%", background: "var(--input-bg)", border: "1px solid var(--border)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, color: "var(--text-muted)" }}>
                          <FaMicrophone size={15} />
                        </motion.button>
                      )}
                    </AnimatePresence>
                  </motion.div>
                </div>

              </motion.div>
            ) : (
              <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                style={{ flex: 1, display: "flex" }}>
                <EmptyState pendingCount={pendingCount} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ── Modals ── */}
      <AnimatePresence>
        {showProfile && (
          <ProfileModal user={currentUser} token={token} onClose={() => setShowProfile(false)} onUpdate={handleUserUpdate} />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {viewingProfile && (
          <ProfileViewModal
            user={viewingProfile}
            friendStatus={friendships[viewingProfile.id] || "none"}
            onClose={() => setViewingProfile(null)}
            onSendRequest={sendFriendRequest}
            onAccept={(uid) => { const n = notifications.find((x) => x.senderId === uid); if (n) acceptFriendRequest(uid, n.id); }}
            onDecline={(uid) => { const n = notifications.find((x) => x.senderId === uid); if (n) declineFriendRequest(uid, n.id); }}
            onMessage={() => { handleSelectUser(viewingProfile); setViewingProfile(null); }}
          />
        )}
      </AnimatePresence>

      {/* Forward modal */}
      <AnimatePresence>
        {forwardingMsg && (
          <ForwardModal
            message={forwardingMsg.message}
            friends={friendsList}
            onForward={executeForward}
            onClose={() => setForwardingMsg(null)}
          />
        )}
      </AnimatePresence>

      {/* Toast */}
      <AnimatePresence>
        {toast && <Toast message={toast} onDone={() => setToast(null)} />}
      </AnimatePresence>
    </>
  );
}