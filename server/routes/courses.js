// server/routes/courses.js
import express from "express";
import Course from "../models/Course.js";
import requireAuth from "../middleware/requireAuth.js";

const router = express.Router();

// 🆕 DELETE /courses/:id  (delete a course)
router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const course = await Course.findOneAndDelete({
      _id: req.params.id,
      owner: req.userId,
    });

    if (!course) {
      return res.status(404).json({ error: "Course not found or not owned by you." });
    }

    return res.json({ ok: true });
  } catch (err) {
    console.error("Delete course error:", err);
    return res.status(500).json({ error: "Failed to delete course." });
  }
});

// ✅ POST /courses  { name, description? }
router.post("/", requireAuth, async (req, res) => {
  try {
    const { name, description } = req.body || {};
    if (!name || !name.trim()) {
      return res.status(400).json({ error: "Course name is required." });
    }

    const course = await Course.create({
      name: name.trim(),
      owner: req.userId,
      roadmap: [],
      location: 0,
      notes: [],
      description: description?.trim() || "",
    });

    return res.status(201).json({ course });
  } catch (err) {
    console.error("Create course error:", err);
    return res.status(500).json({ error: "Failed to create course." });
  }
});

// ✅ GET /courses (mine)
router.get("/", requireAuth, async (req, res) => {
  try {
    const courses = await Course.find({ owner: req.userId })
      .select("-__v")
      .sort({ createdAt: -1 });
    return res.json({ courses });
  } catch (err) {
    console.error("List courses error:", err);
    return res.status(500).json({ error: "Failed to list courses." });
  }
});

// ✅ GET /courses/:id
router.get("/:id", requireAuth, async (req, res) => {
  try {
    const course = await Course.findOne({
      _id: req.params.id,
      owner: req.userId,
    }).select("-__v");

    if (!course) return res.status(404).json({ error: "Course not found." });

    return res.json({ course });
  } catch (err) {
    console.error("Get course error:", err);
    return res.status(500).json({ error: "Failed to get course." });
  }
});

export default router;
