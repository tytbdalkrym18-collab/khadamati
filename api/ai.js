"use strict";

const { runAI } = require("../public/api/ai-core.js");

function writeJson(res, result) {
  if (res.writableEnded) return;
  res.end(JSON.stringify(result));
}

module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  let body;
  try {
    body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
  } catch (_error) {
    return res.status(400).json({ error: "Invalid JSON" });
  }

  let heartbeat = null;
  try {
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("X-Accel-Buffering", "no");
    res.setHeader("X-Khadamati-AI", "working");
    if (typeof res.flushHeaders === "function") res.flushHeaders();
    // Leading whitespace is valid JSON framing and keeps slow mobile
    // connections alive while a free model is queued.
    heartbeat = setInterval(() => {
      if (!res.writableEnded) {
        try { res.write(" "); } catch (_error) { /* connection closed */ }
      }
    }, 4000);

    const result = await runAI({
      question: body.question,
      messages: body.messages,
      language: body.language,
      previousAnswers: body.previousAnswers,
      image: body.image,
      mode: body.mode,
      debug: Boolean(body.debug),
    });
    if (heartbeat) clearInterval(heartbeat);
    if (result && result.unavailable) res.statusCode = 503;
    return writeJson(res, result);
  } catch (error) {
    if (heartbeat) clearInterval(heartbeat);
    res.statusCode = 503;
    return writeJson(res, {
      reply: "المساعد راهو مشغول، عاود بعد شوية.",
      speech: "المساعدُ راهو مشغولٌ، عاودْ بعدَ شويةٍ.",
      provider: "busy",
      unavailable: true,
      error: "AI unavailable",
      detail: String(error && error.message || error),
      debug: { cached: false, error: String(error && error.message || error), attempts: [] },
    });
  }
};

module.exports.config = { maxDuration: 60 };
