// server/routes/nodes.js
import express from "express";
import requireAuth from "../middleware/requireAuth.js";
import Course from "../models/Course.js";
import Note from "../models/Note.js";
import { generateMcqFromContext } from "../services/aiService.js";
import {
  getDifficulty,
  setDifficulty,
  setLastQuestion,
  getLastQuestion,
  clearLastQuestion,
} from "../services/gameState.js";
import { computeRewards, nextDifficulty } from "../services/rewardService.js";
import User from "../models/User.js";

const router = express.Router();

// GET /courses/:id/nodes/:nodeKey/question
router.get("/courses/:id/nodes/:nodeKey/question", requireAuth, async (req, res) => {
  try {
    const { id, nodeKey } = req.params;

    const course = await Course.findOne({ _id: id, owner: req.userId }).select("roadmap");
    if (!course) return res.status(404).json({ error: "Course not found." });

    if (!course.roadmap || !course.roadmap.includes(nodeKey)) {
      return res.status(400).json({ error: "Invalid nodeKey for this course." });
    }

    const notes = await Note.find({ course: id }).select("content");
    const notesText = notes.map(n => n.content).join("\n\n").slice(0, 60_000);

    const difficulty = getDifficulty(req.userId, id, nodeKey);
    const mcq = await generateMcqFromContext({ notesText, nodeKey, difficulty });

    setLastQuestion(req.userId, id, nodeKey, {
      correctKey: mcq.correctKey,
      difficulty,
    });

    return res.json({
      nodeKey,
      difficulty,
      question: {
        type: "mcq",
        prompt: mcq.prompt,
        choices: mcq.choices,
        hint: mcq.hint,
      },
    });
  } catch (err) {
    console.error("Get question error:", err);
    return res.status(500).json({ error: "Failed to generate question." });
  }
});

// POST /courses/:id/nodes/:nodeKey/answer  { selected: "A"|"B"|"C"|"D" }
router.post("/courses/:id/nodes/:nodeKey/answer", requireAuth, async (req, res) => {
  try {
    const { id, nodeKey } = req.params;
    const { selected } = req.body || {};
    if (!["A", "B", "C", "D"].includes(selected)) {
      return res.status(400).json({ error: "Invalid selection." });
    }

    const course = await Course.findOne({ _id: id, owner: req.userId }).select("roadmap location");
    if (!course) return res.status(404).json({ error: "Course not found." });

    if (!course.roadmap || !course.roadmap.includes(nodeKey)) {
      return res.status(400).json({ error: "Invalid nodeKey for this course." });
    }

    const last = getLastQuestion(req.userId, id, nodeKey);
    if (!last) return res.status(400).json({ error: "No pending question for this node." });

    const wasCorrect = selected === last.correctKey;

    const awards = wasCorrect ? computeRewards(last.difficulty) : { xp: 0, money: 0 };
    const updatedDifficulty = nextDifficulty(last.difficulty, wasCorrect);

    if (awards.xp || awards.money) {
      await User.updateOne(
        { _id: req.userId },
        { $inc: { xp: awards.xp, money: awards.money } }
      );
    }

    let newLocation = course.location || 0;
    const currentKey = course.roadmap?.[newLocation];
    if (wasCorrect && currentKey === nodeKey) {
      newLocation = Math.min(newLocation + 1, (course.roadmap?.length || 1) - 1);
      await Course.updateOne({ _id: id }, { $set: { location: newLocation } });
    }

    setDifficulty(req.userId, id, nodeKey, updatedDifficulty);
    clearLastQuestion(req.userId, id, nodeKey);

    return res.json({
      correct: wasCorrect,
      awards,
      nextDifficulty: updatedDifficulty,
      location: newLocation,
    });
  } catch (err) {
    console.error("Answer error:", err);
    return res.status(500).json({ error: "Failed to submit answer." });
  }
});

export default router;
