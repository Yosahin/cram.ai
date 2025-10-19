// server/routes/notes.js
import express from "express";
import multer from "multer";
import Course from "../models/Course.js";
import Note from "../models/Note.js";
import requireAuth from "../middleware/requireAuth.js";
import { extractTextFromPdf } from "../services/pdfService.js";

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 5 },
  fileFilter: (_req, file, cb) => {
    const ok = file.mimetype === "application/pdf" || file.mimetype === "text/plain";
    cb(ok ? null : new Error("Only PDF or TXT files are allowed"), ok);
  },
});

// POST /courses/:id/notes  (form-data: files[])
router.post("/courses/:id/notes", requireAuth, upload.array("files", 5), async (req, res) => {
  try {
    const course = await Course.findOne({ _id: req.params.id, owner: req.userId });
    if (!course) return res.status(404).json({ error: "Course not found." });
    if (!req.files?.length) return res.status(400).json({ error: "No files uploaded." });

    const created = [];
    for (const file of req.files) {
      let content = "";
      if (file.mimetype === "application/pdf") {
        content = await extractTextFromPdf(file.buffer);
      } else if (file.mimetype === "text/plain") {
        content = file.buffer.toString("utf-8").trim();
      }
      if (!content) continue;

      const note = await Note.create({
        course: course._id,
        name: file.originalname,
        content,
      });
      created.push(note._id);
    }

    if (!created.length) return res.status(400).json({ error: "No readable content found." });

    await Course.updateOne({ _id: course._id }, { $push: { notes: { $each: created } } });

    const notes = await Note.find({ _id: { $in: created } }).select("_id name createdAt");
    return res.status(201).json({ notes });
  } catch (err) {
    console.error("Upload notes error:", err);
    return res.status(500).json({ error: "Failed to upload notes." });
  }
});

// GET /courses/:id/notes
router.get("/courses/:id/notes", requireAuth, async (req, res) => {
  try {
    const course = await Course.findOne({ _id: req.params.id, owner: req.userId }).select("_id");
    if (!course) return res.status(404).json({ error: "Course not found." });

    const notes = await Note.find({ course: course._id })
      .select("_id name content createdAt")
      .sort({ createdAt: -1 });

    const result = notes.map((n) => ({
      _id: n._id,
      name: n.name,
      preview: (n.content || "").slice(0, 200),
      createdAt: n.createdAt,
    }));

    return res.json({ notes: result });
  } catch (err) {
    console.error("List notes error:", err);
    return res.status(500).json({ error: "Failed to list notes." });
  }
});

// DELETE /courses/:id/notes/:noteId
router.delete("/courses/:id/notes/:noteId", requireAuth, async (req, res) => {
  try {
    const { id, noteId } = req.params;

    // ✅ Check that course belongs to the user
    const course = await Course.findOne({ _id: id, owner: req.userId });
    if (!course) return res.status(404).json({ error: "Course not found." });

    // ✅ No owner check needed on Note itself
    const note = await Note.findOne({ _id: noteId, course: id });
    if (!note) return res.status(404).json({ error: "Note not found." });

    // ✅ Also remove the reference from the Course's notes array
    await Course.updateOne({ _id: id }, { $pull: { notes: noteId } });

    // ✅ Delete the note
    await note.deleteOne();

    return res.json({ ok: true });
  } catch (err) {
    console.error("Delete note error:", err);
    return res.status(500).json({ error: "Failed to delete note." });
  }
});

export default router;
