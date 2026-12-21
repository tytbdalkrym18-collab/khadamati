"use strict";

const { runAI } = require("../public/api/ai-core.js");

module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const result = await runAI({
      question: body.question,
      messages: body.messages,
      language: body.language,
      previousAnswers: body.previousAnswers,
      image: body.image,
      mode: body.mode,
    });
    res.setHeader("X-Khadamati-AI", result.provider || "unknown");
    if (result.unavailable) res.setHeader("Retry-After", "20");
    return res.status(result.unavailable ? 503 : 200).json(result);
  } catch (error) {
    return res.status(503).json({
      reply: "المساعد راهو مشغول، عاود بعد شوية.",
      speech: "المساعدُ راهو مشغولٌ، عاودْ بعدَ شويةٍ.",
      provider: "busy",
      unavailable: true,
      error: "AI unavailable",
      detail: String(error && error.message || error),
    });
  }
};

module.exports.config = { maxDuration: 60 };
