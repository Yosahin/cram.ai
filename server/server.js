// server/server.js
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import session from "express-session";

import errorHandler from "./middleware/errorHandler.js";

import authRoutes from "./routes/auth.js";
import courseRoutes from "./routes/courses.js";
import notesRoutes from "./routes/notes.js";
import roadmapRoutes from "./routes/roadmap.js";
import nodeRoutes from "./routes/nodes.js";
import progressRoutes from "./routes/progress.js";
import shopRoutes from "./routes/shop.js";
import usersRoutes from "./routes/users.js";

dotenv.config();

const app = express();
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:3000";
const PORT = process.env.PORT || 4000;

// Trust proxy if you’re behind one
app.set("trust proxy", 1);

// Basic CORS (allow cookies)
app.use(cors({ origin: CLIENT_ORIGIN, credentials: true }));

// Parsers & logs
app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());
app.use(morgan("dev"));

// Super-simple session (memory store; fine for dev/simple projects)
app.use(
  session({
    secret: process.env.SESSION_SECRET || "dev_session_secret_change_me",
    resave: false,
    saveUninitialized: false,
    cookie: {
      // Keep it easy for local dev:
      httpOnly: true,
      sameSite: "lax",
      secure: false, // set true if you serve over HTTPS in prod
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    },
  })
);

// Health & base
app.get("/api", (_req, res) => res.json({ message: "Welcome to the Cram.ai backend!" }));
app.get("/api/health", (_req, res) => res.json({ ok: true }));

// Feature routes
app.use("/auth", authRoutes);
app.use("/courses", courseRoutes);
app.use("/", notesRoutes);     // /courses/:id/notes
app.use("/", roadmapRoutes);   // /courses/:id/roadmap
app.use("/", nodeRoutes);      // /courses/:id/nodes/:nodeKey/*
app.use("/", progressRoutes);  // /courses/:id/progress
app.use("/", shopRoutes);      // /shop/*
app.use("/users", usersRoutes);

// 404
app.use((_req, res) => res.status(404).json({ error: "Not found" }));

// Error handler (last)
app.use(errorHandler);

// Mongo connection + start
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.error("❌ MongoDB connection error:", err));

app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
