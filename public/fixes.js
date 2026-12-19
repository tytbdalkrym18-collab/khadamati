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

    document.addEventListener("click", fire, true);
    document.addEventListener("keydown", fire, true);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", arm, { once: true });
  } else {
    arm();
  }

  // Add clear account tools (time organizer, AI, protection, admin entry) to /profile.
  function injectAccountTools() {
    if (location.pathname !== "/profile") return;
    const main = document.querySelector("main");
    if (!main) return;

    const adminLink = document.querySelector('[data-testid="button-profile-admin-access"]');
    if (adminLink) adminLink.setAttribute("href", "/admin/");
    if (document.getElementById("khadamati-account-tools")) return;

    const section = document.createElement("section");
    section.id = "khadamati-account-tools";
    section.setAttribute("aria-label", "أدوات حسابي");
    section.innerHTML = `
      <h2>أدوات حسابي</h2>
      <p class="k-note">كل ما تحتاجه في مكان واحد: وقتك، المساعدات، والحماية.</p>
      <div class="k-grid">
        <a class="k-card" href="/time-organizer"><strong>نظم وقتك</strong><span>رتّب يومك ومواعيدك بالصوت.</span></a>
        <a class="k-card" href="/ai-helper"><strong>الذكاء الاصطناعي</strong><span>حل الدروس والمشاكل الإيجابية فقط.</span></a>
        <a class="k-card" href="/police-ai"><strong>الحماية / Police AI</strong><span>تحقق من الحرفيين، نصائح الأمان، والإبلاغ.</span></a>
        <a class="k-card k-admin" href="/admin/"><strong>دخول المسؤول 🔐</strong><span>لوحة المسؤول فقط: الحساب، الوقت، الذكاء الاصطناعي، الأمان، والدفع.</span></a>
      </div>`;

    if (adminLink?.parentElement) adminLink.insertAdjacentElement("afterend", section);
    else main.prepend(section);
  }

  function armAccountTools() {
    injectAccountTools();
    const observer = new MutationObserver(injectAccountTools);
    observer.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("popstate", injectAccountTools);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", armAccountTools, { once: true });
  } else {
    armAccountTools();
  }

})();
