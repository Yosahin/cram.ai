// server/routes/roadmap.js
import express from "express";
import Course from "../models/Course.js";
import Note from "../models/Note.js";
import requireAuth from "../middleware/requireAuth.js";
import { buildRoadmapFromText } from "../services/aiService.js";

const router = express.Router();

// POST /courses/:id/roadmap/build
router.post("/courses/:id/roadmap/build", requireAuth, async (req, res) => {
  try {
    const course = await Course.findOne({ _id: req.params.id, owner: req.userId });
    if (!course) return res.status(404).json({ error: "Course not found." });

    const notes = await Note.find({ course: course._id }).select("content");
    const notesText = notes.map((n) => n.content).join("\n\n").slice(0, 100_000);

    const roadmap = await buildRoadmapFromText(notesText);
    course.roadmap = roadmap;
    course.location = 0;
    await course.save();

    return res.json({ roadmap: course.roadmap, location: course.location });
  } catch (err) {
    console.error("Build roadmap error:", err);
    return res.status(500).json({ error: "Failed to build roadmap." });
  }
});

// GET /courses/:id/roadmap
router.get("/courses/:id/roadmap", requireAuth, async (req, res) => {
  try {
    const course = await Course.findOne({ _id: req.params.id, owner: req.userId }).select("roadmap location");
    if (!course) return res.status(404).json({ error: "Course not found." });

    return res.json({ roadmap: course.roadmap || [], location: course.location || 0 });
  } catch (err) {
    console.error("Get roadmap error:", err);
    return res.status(500).json({ error: "Failed to fetch roadmap." });
  }
});

export default router;
