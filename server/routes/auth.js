// server/routes/auth.js
import express from "express";
import User from "../models/User.js";

const router = express.Router();

const publicUser = (u) => ({
  _id: u._id,
  email: u.email,
  username: u.username,
  name: u.name || "",
  xp: u.xp || 0,
  money: u.money || 0,
  hintCount: u.hintCount || 0,
  skipCount: u.skipCount || 0,
  dooCount: u.dooCount || 0,
  createdAt: u.createdAt,
  updatedAt: u.updatedAt,
});

// POST /auth/register  { email, username, password, name? }
router.post("/register", async (req, res) => {
  try {
    const { email, username, password, name } = req.body || {};
    if (!email || !username || !password) {
      return res.status(400).json({ error: "Email, username, and password are required." });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const normalizedUsername = String(username).toLowerCase().trim();

    const emailTaken = await User.findOne({ email: normalizedEmail });
    if (emailTaken) return res.status(409).json({ error: "Email already in use." });

    const usernameTaken = await User.findOne({ username: normalizedUsername });
    if (usernameTaken) return res.status(409).json({ error: "Username already in use." });

    const user = await User.create({
      email: normalizedEmail,
      username: normalizedUsername,
      name: (name || username || "").trim(),
      // plain password per your request
      password: String(password),
    });

    // simple login on register
    req.session.userId = user._id.toString();
    return res.status(201).json({ user: publicUser(user) });
  } catch (err) {
    console.error("Register error:", err);
    return res.status(500).json({ error: "Failed to register." });
  }
});

// POST /auth/login  { username, password } OR { email, password }
router.post("/login", async (req, res) => {
  try {
    const { username, email, password } = req.body || {};
    if ((!username && !email) || !password) {
      return res.status(400).json({ error: "Username (or email) and password are required." });
    }

    const id = (username || email).toLowerCase().trim();
    const query = username ? { username: id } : { email: id };

    const user = await User.findOne(query);
    if (!user) return res.status(401).json({ error: "Invalid credentials." });
    if (String(user.password) !== String(password)) {
      return res.status(401).json({ error: "Invalid credentials." });
    }

    req.session.userId = user._id.toString();
    return res.json({ user: publicUser(user) });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ error: "Failed to login." });
  }
});

// POST /auth/logout
router.post("/logout", (req, res) => {
  req.session?.destroy(() => {
    res.json({ ok: true });
  });
});

// GET /auth/me
router.get("/me", async (req, res) => {
  try {
    const uid = req.session?.userId;
    if (!uid) return res.status(401).json({ error: "Unauthorized" });

    const user = await User.findById(uid);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    return res.json({ user: publicUser(user) });
  } catch {
    return res.status(401).json({ error: "Unauthorized" });
  }
});

export default router;
