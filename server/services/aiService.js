// server/services/aiService.js
// Gemini (@google/genai) roadmap + MCQ generation with safe fallbacks
// npm i @google/genai  |  Node 20+ recommended

import { GoogleGenAI } from "@google/genai";

/** ---------- Client bootstrap ---------- */
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "";
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

let ai = null;
function getClient() {
  if (!GEMINI_API_KEY) return null;
  if (!ai) ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
  return ai;
}

/** ---------- Helpers ---------- */
function onlyText(resp) {
  try {
    return resp?.text ?? "";
  } catch {
    return "";
  }
}

function tryParseJson(str) {
  if (!str) return { ok: false, value: null };
  let t = String(str).trim();
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) t = fence[1].trim();
  try {
    return { ok: true, value: JSON.parse(t) };
  } catch {}
  const s1 = Math.min(...["[", "{"].map(c => (t.indexOf(c) >= 0 ? t.indexOf(c) : 1e9)));
  if (s1 < 1e9) {
    for (let e = t.length; e > s1 + 1; e--) {
      try { return { ok: true, value: JSON.parse(t.slice(s1, e)) }; } catch {}
    }
  }
  return { ok: false, value: null };
}

function fallbackRoadmap(notesText) {
  const text = (notesText || "").toLowerCase();
  const tokens = Array.from(new Set(text.replace(/[^\w\s]/g, " ").split(/\s+/).filter(w => w.length > 4)));
  const guess = tokens.slice(0, 10).map(t => t[0].toUpperCase() + t.slice(1));
  return guess.length ? guess : ["Introduction", "Core Concepts", "Practice", "Summary"];
}

function fallbackMcq(nodeKey, notesText, difficulty = 3) {
  const topic = (nodeKey || "Topic").trim();
  const base = (notesText || "").slice(0, 200).replace(/\s+/g, " ").trim();
  const label = ["Easy", "Normal", "Hard", "Expert", "Master"][Math.min(4, Math.max(1, difficulty) - 1)];
  const prompt = `(${label}) Which statement best relates to "${topic}"?`;
  const correct = `Key fact about ${topic}`;
  const distractors = [
    `Common misconception about ${topic}`,
    `Only loosely related to ${topic}`,
    `Irrelevant detail to ${topic}`,
  ];
  const opts = [correct, ...distractors];
  for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
  const letters = ["A", "B", "C", "D"];
  const correctIndex = opts.indexOf(correct);
  return {
    prompt: base ? `${prompt} (context: "${base}")` : prompt,
    choices: opts,
    correctKey: letters[correctIndex],
    hint: `Focus on how ${topic} is defined or used.`,
  };
}

/** ---------- Public API used by your routes ---------- */

// POST /courses/:id/roadmap/build → returns array of short node titles
export async function buildRoadmapFromText(notesText) {
  const client = getClient();
  const context = (notesText || "").slice(0, 100_000);
  if (!client) return fallbackRoadmap(context);

  const sys = [
    "You are an expert curriculum designer.",
    "Given raw course notes, output a concise learning roadmap:",
    "- 8 to 14 short node titles (3–5 words), specific and de-duplicated.",
    "- Order: fundamentals → intermediate → advanced → review.",
    "- IMPORTANT: Respond with JSON array of strings ONLY.",
  ].join("\n");

  try {
    const resp = await client.models.generateContent({
      model: GEMINI_MODEL,
      contents: `${sys}\n\nNOTES:\n${context}\n\nReturn array only.`,
      // JSON Mode so we get valid JSON back
      config: {
        responseMimeType: "application/json",
        responseSchema: { type: "array", items: { type: "string" }, minItems: 6, maxItems: 14 },
        temperature: 0.4,
        maxOutputTokens: 512,
      },
    });

    // In JSON mode, resp.text is valid JSON text
    const parsed = tryParseJson(onlyText(resp));
    if (parsed.ok && Array.isArray(parsed.value) && parsed.value.every(s => typeof s === "string")) {
      const cleaned = parsed.value.map(s => s.trim()).filter(Boolean).map(s => (s.length > 60 ? s.slice(0, 57) + "..." : s));
      return cleaned.length ? cleaned : fallbackRoadmap(context);
    }
    return fallbackRoadmap(context);
  } catch (err) {
    console.error("Gemini roadmap error:", err?.message || err);
    return fallbackRoadmap(context);
  }
}

// GET /courses/:id/nodes/:nodeKey/question → returns one MCQ {prompt,choices[4],correctKey,hint}
export async function generateMcqFromContext({ notesText, nodeKey, difficulty = 3 }) {
  const client = getClient();
  const topic = (nodeKey || "Topic").trim();
  const context = (notesText || "").slice(0, 60_000);
  const level = Math.max(1, Math.min(5, Number(difficulty) || 3));

  if (!client) return fallbackMcq(topic, context, level);

  const label = ["Easy","Normal","Hard","Expert","Master"][level - 1];

  const sys = [
    "You are an assessment generator for a learning app.",
    "Write ONE multiple-choice question (MCQ) about the TOPIC using the CONTEXT.",
    "Constraints:",
    "- 1 correct answer + 3 plausible distractors.",
    "- Choices short and mutually exclusive.",
    "- IMPORTANT: Output JSON ONLY (schema below).",
  ].join("\n");

  const user = [
    `TOPIC: ${topic}`,
    `DIFFICULTY: ${label} (${level}/5)`,
    "",
    "CONTEXT (may be partial):",
    context,
  ].join("\n");

  try {
    const resp = await client.models.generateContent({
      model: GEMINI_MODEL,
      contents: `${sys}\n\nSchema: {"prompt": "string", "choices": ["A","B","C","D"], "correctKey": "A|B|C|D", "hint": "string"}\n\n${user}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            prompt: { type: "string" },
            choices: { type: "array", items: { type: "string" }, minItems: 4, maxItems: 4 },
            correctKey: { type: "string", enum: ["A","B","C","D"] },
            hint: { type: "string" },
          },
          required: ["prompt", "choices", "correctKey"],
        },
        temperature: 0.5,
        maxOutputTokens: 512,
      },
    });

    const parsed = tryParseJson(onlyText(resp));
    const v = parsed.value || {};
    if (
      parsed.ok &&
      typeof v.prompt === "string" &&
      Array.isArray(v.choices) && v.choices.length === 4 &&
      ["A","B","C","D"].includes(v.correctKey)
    ) {
      const out = {
        prompt: String(v.prompt).trim(),
        choices: v.choices.map(c => String(c).trim()).map(c => (c.length > 140 ? c.slice(0,137) + "..." : c)),
        correctKey: v.correctKey,
        hint: String(v.hint || "").trim() || `Focus on how ${topic} is defined or used.`,
      };
      if (out.prompt.length > 400) out.prompt = out.prompt.slice(0, 397) + "...";
      return out;
    }

    return fallbackMcq(topic, context, level);
  } catch (err) {
    console.error("Gemini MCQ error:", err?.message || err);
    return fallbackMcq(topic, context, level);
  }
}
