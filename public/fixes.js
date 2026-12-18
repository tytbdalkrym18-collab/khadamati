(() => {
  const GREETINGS = {
    ar: "مرحبا! إذا تحتاج حرفي قريب، راني هنا. بلا ضغط.",
    fr: "Bonjour ! Besoin d’un artisan proche ? Je suis là, sans pression.",
    en: "Hi! Need a nearby craftsman? I am here, no pressure."
  };
  const LOCALES = { ar: "ar-DZ", fr: "fr-FR", en: "en-US" };
  let spoken = false;
  let lastAttempt = 0;

  function lang() {
    const value = (document.documentElement.lang || "ar").toLowerCase();
    return value.startsWith("fr") ? "fr" : value.startsWith("en") ? "en" : "ar";
  }

  function attempt() {
    if (spoken || !("speechSynthesis" in window)) return;
    const now = Date.now();
    if (now - lastAttempt < 1500) return;
    lastAttempt = now;
    const code = lang();
    const synth = window.speechSynthesis;
    if (synth.speaking || synth.pending) return;
    const utterance = new SpeechSynthesisUtterance(GREETINGS[code]);
    utterance.lang = LOCALES[code];
    utterance.rate = 0.98;
    utterance.pitch = 1;
    const prefix = code === "ar" ? "ar" : code === "fr" ? "fr" : "en";
    const voice = synth.getVoices().find((item) => item.lang.toLowerCase().startsWith(prefix));
    if (voice) utterance.voice = voice;
    utterance.onstart = () => { spoken = true; };
    try { synth.speak(utterance); } catch { /* browser refused speech */ }
  }

  function arm() {
    if (spoken) return;
    const fire = () => {
      document.removeEventListener("click", fire, true);
      document.removeEventListener("keydown", fire, true);
      attempt();
    };
    document.addEventListener("click", fire, true);
    document.addEventListener("keydown", fire, true);
  }

  window.addEventListener("load", () => {
    setTimeout(attempt, 700);
    arm();
  });
})();
