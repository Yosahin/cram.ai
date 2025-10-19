// server/routes/users.js
import express from "express";
import requireAuth from "../middleware/requireAuth.js";
import User from "../models/User.js"; // make sure you have a User model

const router = express.Router();

// 🏆 GET /users/leaderboard — top users by XP
router.get("/leaderboard", requireAuth, async (req, res) => {
  try {
    const users = await User.find({})
      .select("username xp money")    // only return what’s needed
      .sort({ xp: -1 })               // most XP first
      .limit(100);                    // optional: only top 100
    res.json({ users });
  } catch (err) {
    console.error("Leaderboard error:", err);
    res.status(500).json({ error: "Failed to load leaderboard." });
  }
});

export default router;
