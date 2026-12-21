const { EdgeTTS } = require("node-edge-tts");

const VOICES = [
  { voice: "ar-DZ-IsmaelNeural", lang: "ar-DZ" },
  { voice: "ar-SA-HamedNeural", lang: "ar-SA" },
];

function cleanSpeech(value) {
  return String(value || "")
    .replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF]/gu, " ")
    .replace(/[«»*_`#]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 900);
}

function requestText(req) {
  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch (_error) { body = {}; }
  }
  body = body && typeof body === "object" ? body : {};
  const query = req.query || {};
  return cleanSpeech(body.text || query.text || "");
}

async function synthesize(text, voice, lang) {
  const tts = new EdgeTTS({
    voice,
    lang,
    outputFormat: "audio-24khz-48kbitrate-mono-mp3",
    timeout: 25000,
  });
  const chunks = [];
  for await (const chunk of tts.streamAudio(text)) {
    if (Buffer.isBuffer(chunk)) chunks.push(chunk);
  }
  if (!chunks.length) throw new Error("Empty audio");
  return Buffer.concat(chunks);
}

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }

  const text = requestText(req);
  if (text.length < 2) {
    res.status(400).json({ error: "text is required" });
    return;
  }

  let lastError = null;
  for (const item of VOICES) {
    try {
      const audio = await synthesize(text, item.voice, item.lang);
      res.statusCode = 200;
      res.setHeader("Content-Type", "audio/mpeg");
      res.setHeader("Content-Length", String(audio.length));
      res.setHeader("Cache-Control", "public, max-age=86400, s-maxage=86400");
      res.setHeader("X-Khadamati-Voice", item.voice);
      res.end(audio);
      return;
    } catch (error) {
      lastError = error;
    }
  }

  res.status(502).json({
    error: "TTS unavailable",
    detail: lastError && lastError.message ? lastError.message : "unknown",
  });
};

module.exports.config = { maxDuration: 30 };
