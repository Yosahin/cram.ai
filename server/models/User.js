// server/models/User.js
import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, trim: true },

    // plain password (as requested)
    password: { type: String, required: true },

    xp: { type: Number, default: 0 },
    money: { type: Number, default: 0 },
    hintCount: { type: Number, default: 0 },
    skipCount: { type: Number, default: 0 },
    dooCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model("User", UserSchema);
