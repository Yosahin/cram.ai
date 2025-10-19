// server/routes/progress.js
import express from "express";
import requireAuth from "../middleware/requireAuth.js";
import Course from "../models/Course.js";

const router = express.Router();

// GET /courses/:id/progress
router.get("/courses/:id/progress", requireAuth, async (req, res) => {
  try {
    const course = await Course.findOne({ _id: req.params.id, owner: req.userId })
      .select("roadmap location");
    if (!course) return res.status(404).json({ error: "Course not found." });

    const roadmap = course.roadmap || [];
    const location = course.location || 0;

    const visited = {};
    roadmap.forEach((k, idx) => {
      visited[k] = idx < location;
    });

    return res.json({ location, roadmap, visited });
  } catch (err) {
    console.error("Progress error:", err);
    return res.status(500).json({ error: "Failed to fetch progress." });
  }
});

export default router;
