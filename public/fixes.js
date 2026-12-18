(() => {
  const GREETINGS = {
    ar: "مرحبا! إذا تحتاج حرفي قريب، راني هنا. بلا ضغط.",
    fr: "Bonjour ! Besoin d’un artisan proche ? Je suis là, sans pression.",
    en: "Hi! Need a nearby craftsman? I am here, no pressure."
  };
  const LOCALES = { ar: "ar-DZ", fr: "fr-FR", en: "en-US" };
  let greeted = false;

  function lang() {
    const value = (document.documentElement.lang || "ar").toLowerCase();
    return value.startsWith("fr") ? "fr" : value.startsWith("en") ? "en" : "ar";
  }

  function speakGreeting() {
    if (greeted) return;
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) return;
    greeted = true;

    const code = lang();
    const synth = window.speechSynthesis;
    try { synth.resume?.(); } catch { /* browser refused resume */ }

    const utterance = new SpeechSynthesisUtterance(GREETINGS[code]);
    utterance.lang = LOCALES[code];
    utterance.rate = 0.98;
    utterance.pitch = 1;

    const prefix = code === "ar" ? "ar" : code === "fr" ? "fr" : "en";
    const voice = synth.getVoices().find((item) => item.lang.toLowerCase().startsWith(prefix));
    if (voice) utterance.voice = voice;

    try { synth.speak(utterance); } catch { /* browser refused speech */ }
  }

  function arm() {
    if (greeted) return;

    const cleanup = () => {
      document.removeEventListener("pointerdown", fire, true);
      document.removeEventListener("touchstart", fire, true);
      document.removeEventListener("click", fire, true);
      document.removeEventListener("keydown", fire, true);
    };

    const fire = (event) => {
      const target = event?.target;
      if (target && typeof target.closest === "function" && target.closest('[data-testid="button-assistant-toggle"]')) {
        return;
      }
      cleanup();
      speakGreeting();
    };

    document.addEventListener("pointerdown", fire, true);
    document.addEventListener("touchstart", fire, true);
    document.addEventListener("click", fire, true);
    document.addEventListener("keydown", fire, true);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", arm, { once: true });
  } else {
    arm();
  }
})();
