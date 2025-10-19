// server/models/Note.js
import mongoose from "mongoose";

const NoteSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    name: { type: String, required: true, trim: true },
    content: { type: String, required: true }, // extracted text from PDF/TXT
  },
  { timestamps: true }
);

export default mongoose.model("Note", NoteSchema);
