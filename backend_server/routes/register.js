const multer = require("multer");
const path = require("path");

const storage = multer.diskStorage({
  destination: "./uploads",
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});

const upload = multer({ storage });

router.post("/register", upload.single("profile"), async (req, res) => {
  const { username, email, phone, password } = req.body;
  const profile_pic = req.file ? req.file.filename : null;

  if (!username || !email || !phone || !password) {
    return res.status(400).json({ message: "All fields required" });
  }

  db.query("SELECT * FROM users WHERE email=?", [email], async (err, result) => {
    if (result.length > 0) {
      return res.status(409).json({ message: "Email exists" });
    }

    const hashed = await bcrypt.hash(password, 10);

    db.query(
      "INSERT INTO users (username,email,phone,password,profile_pic) VALUES (?,?,?,?,?)",
      [username, email, phone, hashed, profile_pic],
      (err2) => {
        if (err2) return res.status(500).json({ message: "DB error" });

        res.json({ message: "Account created" });
      }
    );
  });
});