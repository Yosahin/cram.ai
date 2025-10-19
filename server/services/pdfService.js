// server/services/pdfService.js
import pdfParse from "pdf-parse/lib/pdf-parse.js";

export async function extractTextFromPdf(buffer) {
  try {
    const data = await pdfParse(buffer);
    return (data.text || "").trim();
  } catch (err) {
    console.error("❌ PDF parsing failed:", err.message);
    return "";  // return empty string instead of throwing
  }
}

