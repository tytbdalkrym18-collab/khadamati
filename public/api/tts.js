const { EdgeTTS } = require("node-edge-tts");

const VOICE_MAP = {
  ar: [
    { voice: "ar-DZ-IsmaelNeural", lang: "ar-DZ" },
    { voice: "ar-SA-HamedNeural", lang: "ar-SA" },
  ],
  fr: [{ voice: "fr-FR-HenriNeural", lang: "fr-FR" }, { voice: "fr-FR-DeniseNeural", lang: "fr-FR" }],
  en: [{ voice: "en-US-GuyNeural", lang: "en-US" }, { voice: "en-GB-RyanNeural", lang: "en-GB" }],
  es: [{ voice: "es-ES-AlvaroNeural", lang: "es-ES" }],
  de: [{ voice: "de-DE-ConradNeural", lang: "de-DE" }],
  it: [{ voice: "it-IT-DiegoNeural", lang: "it-IT" }],
  pt: [{ voice: "pt-BR-AntonioNeural", lang: "pt-BR" }],
  tr: [{ voice: "tr-TR-AhmetNeural", lang: "tr-TR" }],
  ru: [{ voice: "ru-RU-DmitryNeural", lang: "ru-RU" }],
  hi: [{ voice: "hi-IN-MadhurNeural", lang: "hi-IN" }],
  ur: [{ voice: "ur-PK-AsadNeural", lang: "ur-PK" }],
  fa: [{ voice: "fa-IR-FaridNeural", lang: "fa-IR" }],
  zh: [{ voice: "zh-CN-YunxiNeural", lang: "zh-CN" }],
  ja: [{ voice: "ja-JP-KeitaNeural", lang: "ja-JP" }],
  ko: [{ voice: "ko-KR-InJoonNeural", lang: "ko-KR" }],
};

function voicesFor(language) {
  const key = String(language || "ar").toLowerCase().slice(0, 2);
  return VOICE_MAP[key] || VOICE_MAP.ar;
}

const AR_ONES = ["صفر", "واحد", "اثنان", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة"];
const AR_TEENS = ["عشرة", "أحد عشر", "اثنا عشر", "ثلاثة عشر", "أربعة عشر", "خمسة عشر", "ستة عشر", "سبعة عشر", "ثمانية عشر", "تسعة عشر"];
const AR_TENS = ["", "عشرة", "عشرون", "ثلاثون", "أربعون", "خمسون", "ستون", "سبعون", "ثمانون", "تسعون"];
const AR_HUNDREDS = ["", "مئة", "مئتان", "ثلاث مئة", "أربع مئة", "خمس مئة", "ست مئة", "سبع مئة", "ثماني مئة", "تسع مئة"];

function arabicNumber(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return String(value);
  if (n < 10) return AR_ONES[n];
  if (n < 20) return AR_TEENS[n - 10];
  if (n < 100) {
    const rest = n % 10;
    return AR_TENS[Math.floor(n / 10)] + (rest ? " و" + AR_ONES[rest] : "");
  }
  if (n < 1000) {
    const rest = n % 100;
    return AR_HUNDREDS[Math.floor(n / 100)] + (rest ? " و" + arabicNumber(rest) : "");
  }
  if (n < 10000) {
    const thousands = Math.floor(n / 1000);
    const rest = n % 1000;
    const head = thousands === 1 ? "ألف" : thousands === 2 ? "ألفان" : AR_ONES[thousands] + " آلاف";
    return head + (rest ? " و" + arabicNumber(rest) : "");
  }
  return String(value).split("").map((digit) => AR_ONES[Number(digit)] || "").join(" ");
}

function numbersToWords(value) {
  return String(value).replace(/\d+/g, (match) => {
    if (match.length > 4 || (match.length > 1 && match[0] === "0")) {
      return match.split("").map((digit) => AR_ONES[Number(digit)] || "").join(" ");
    }
    return arabicNumber(Number(match));
  });
}

function dedupeWords(value) {
  const out = [];
  for (const word of String(value || "").split(/\s+/)) {
    const key = word.replace(/[^\u0600-\u06FFA-Za-z0-9]+/g, "").toLowerCase();
    const previous = out.length ? out[out.length - 1].replace(/[^\u0600-\u06FFA-Za-z0-9]+/g, "").toLowerCase() : "";
    if (key && key === previous) continue;
    out.push(word);
  }
  return out.join(" ");
}

function cleanSpeech(value) {
  return dedupeWords(numbersToWords(String(value || "")))
    .replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF]/gu, " ")
    .replace(/[«»*_`#<>&]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 900);
}

function requestLanguage(req) {
  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch (_error) { body = {}; }
  }
  body = body && typeof body === "object" ? body : {};
  const query = req.query || {};
  return String(body.language || query.language || "ar");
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
  const language = requestLanguage(req);
  if (text.length < 2) {
    res.status(400).json({ error: "text is required" });
    return;
  }

  let lastError = null;
  for (const item of voicesFor(language)) {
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
