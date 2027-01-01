(() => {
  const GREETINGS = {
    ar: "السلام عليكم{name}، مرحبا بيك في خدماتي، واش تحتاج اليوم؟",
    fr: "Bonjour{name}, bienvenue chez Khadamati. Comment puis-je vous aider aujourd’hui ?",
    en: "Hello{name}, welcome to Khadamati. How can I help you today?",
    es: "¡Hola! ¿Necesitas un profesional cerca? Estoy aquí, sin presión.",
    de: "Hallo! Brauchen Sie einen Handwerker in der Nähe? Ich bin da, ganz entspannt.",
    it: "Ciao! Ti serve un artigiano vicino? Sono qui, senza pressione.",
    tr: "Merhaba! Yakında bir usta mı arıyorsunuz? Buradayım, baskı yok.",
    pt: "Olá! Precisa de um profissional perto? Estou aqui, sem pressão.",
  };
  const HOME_GREETINGS = {
    ar: "مرحبا بيك في خدماتي أنا مساعدك، كيفاش نقدر نعاونك اليوم؟",
    fr: "Bienvenue sur Khadamati je suis votre assistant. Comment puis-je vous aider aujourd’hui ?",
    en: "Welcome to Khadamati I am your assistant. How can I help you today?",
    es: "Bienvenido a Khadamati soy tu asistente. ¿Cómo puedo ayudarte hoy?",
    de: "Willkommen bei Khadamati ich bin Ihr Assistent. Wie kann ich Ihnen heute helfen?",
    it: "Benvenuto in Khadamati sono il tuo assistente. Come posso aiutarti oggi?",
    tr: "Khadamati’ye hoş geldiniz ben asistanınızım. Bugün size nasıl yardımcı olabilirim?",
    pt: "Bem-vindo à Khadamati sou o seu assistente. Como posso ajudar hoje?",
  };
  const LOCALES = {
    ar: "ar-DZ", fr: "fr-FR", en: "en-US", es: "es-ES",
    de: "de-DE", it: "it-IT", tr: "tr-TR", pt: "pt-PT",
  };
  const BG_KEY = "khadamati.khBackground";
  const BG_MANUAL_KEY = "khadamati.khBackgroundManual";
  const BG_AUTO_KEY = "khadamati.khBackgroundAuto";
  const BG_ORDER = [
    "craftsmen", "shops", "city", "world", "study", "time", "protection",
    "plumber", "electrician", "carpenter", "painter", "mechanic", "pastry",
    "market", "street", "home", "landmark",
    "original", "algeria", "desert", "sea", "mountains", "night",
    "islamic", "gradient", "morocco", "tunisia", "egypt", "saudi",
    "turkey", "france", "usa", "qatar", "uae",
  ];
  const BG_EMOJI = {
    original: "أ", algeria: "DZ", desert: "ص", sea: "ب", mountains: "ج",
    night: "ل", islamic: "ز", gradient: "ت", morocco: "MA",
    tunisia: "TN", egypt: "EG", saudi: "SA", turkey: "TR",
    france: "FR", usa: "US", qatar: "QA", uae: "AE",
    plumber: "P", electrician: "E", carpenter: "C", painter: "N",
    mechanic: "M", pastry: "B", market: "S", street: "R", home: "H", landmark: "W",
  };
  const BG_LABELS = {
    ar: { original: "الخلفية الأصلية", algeria: "الجزائر", desert: "الصحراء", sea: "البحر", mountains: "الجبال", night: "الليل", islamic: "زخرفة إسلامية", gradient: "تدرج عصري", morocco: "المغرب", tunisia: "تونس", egypt: "مصر", saudi: "السعودية", turkey: "تركيا", france: "فرنسا", usa: "أمريكا", qatar: "قطر", uae: "الإمارات" },
    fr: { original: "Fond original", algeria: "Algérie", desert: "Désert", sea: "Mer", mountains: "Montagnes", night: "Nuit", islamic: "Géométrie islamique", gradient: "Dégradé moderne", morocco: "Maroc", tunisia: "Tunisie", egypt: "Égypte", saudi: "Arabie saoudite", turkey: "Turquie", france: "France", usa: "États-Unis", qatar: "Qatar", uae: "Émirats" },
    en: { original: "Original background", algeria: "Algeria", desert: "Desert", sea: "Sea", mountains: "Mountains", night: "Night", islamic: "Islamic geometry", gradient: "Modern gradient", morocco: "Morocco", tunisia: "Tunisia", egypt: "Egypt", saudi: "Saudi Arabia", turkey: "Türkiye", france: "France", usa: "United States", qatar: "Qatar", uae: "UAE" },
    es: { original: "Fondo original", algeria: "Argelia", desert: "Desierto", sea: "Mar", mountains: "Montañas", night: "Noche", islamic: "Geometría islámica", gradient: "Degradado moderno", morocco: "Marruecos", tunisia: "Túnez", egypt: "Egipto", saudi: "Arabia Saudí", turkey: "Turquía", france: "Francia", usa: "EE. UU.", qatar: "Catar", uae: "Emiratos" },
    de: { original: "Originalhintergrund", algeria: "Algerien", desert: "Wüste", sea: "Meer", mountains: "Berge", night: "Nacht", islamic: "Islamische Geometrie", gradient: "Moderner Verlauf", morocco: "Marokko", tunisia: "Tunesien", egypt: "Ägypten", saudi: "Saudi-Arabien", turkey: "Türkei", france: "Frankreich", usa: "USA", qatar: "Katar", uae: "VAE" },
    it: { original: "Sfondo originale", algeria: "Algeria", desert: "Deserto", sea: "Mare", mountains: "Montagne", night: "Notte", islamic: "Geometria islamica", gradient: "Gradiente moderno", morocco: "Marocco", tunisia: "Tunisia", egypt: "Egitto", saudi: "Arabia Saudita", turkey: "Turchia", france: "Francia", usa: "USA", qatar: "Qatar", uae: "Emirati" },
    tr: { original: "Orijinal arka plan", algeria: "Cezayir", desert: "Çöl", sea: "Deniz", mountains: "Dağlar", night: "Gece", islamic: "İslami geometri", gradient: "Modern gradyan", morocco: "Fas", tunisia: "Tunus", egypt: "Mısır", saudi: "Suudi Arabistan", turkey: "Türkiye", france: "Fransa", usa: "ABD", qatar: "Katar", uae: "BAE" },
    pt: { original: "Fundo original", algeria: "Argélia", desert: "Deserto", sea: "Mar", mountains: "Montanhas", night: "Noite", islamic: "Geometria islâmica", gradient: "Gradiente moderno", morocco: "Marrocos", tunisia: "Tunísia", egypt: "Egito", saudi: "Arábia Saudita", turkey: "Turquia", france: "França", usa: "EUA", qatar: "Catar", uae: "Emirados" },
  };
  Object.assign(BG_LABELS.ar, { craftsmen: "حرفيين يخدمو صح", shops: "حوانيت وسلعة", city: "مدينة مضوية", world: "العالم والدول", study: "دراسة ودروس", time: "نظم الوقت", protection: "حماية وأمان" });
  Object.assign(BG_LABELS.fr, { craftsmen: "Artisans au travail", shops: "Boutiques et produits", city: "Ville illuminée", world: "Monde et pays", study: "Étude et cours", time: "Organisation du temps", protection: "Protection et sécurité" });
  Object.assign(BG_LABELS.en, { craftsmen: "Craftsmen at work", shops: "Shops and goods", city: "Illuminated city", world: "World and countries", study: "Study and lessons", time: "Time organizer", protection: "Protection and safety" });
  Object.assign(BG_LABELS.es, { craftsmen: "Artesanos trabajando", shops: "Tiendas y productos", city: "Ciudad iluminada", world: "Mundo y países", study: "Estudio y clases", time: "Organiza tu tiempo", protection: "Protección y seguridad" });
  Object.assign(BG_LABELS.de, { craftsmen: "Handwerker bei der Arbeit", shops: "Läden und Waren", city: "Beleuchtete Stadt", world: "Welt und Länder", study: "Lernen und Unterricht", time: "Zeit organisieren", protection: "Schutz und Sicherheit" });
  Object.assign(BG_LABELS.it, { craftsmen: "Artigiani al lavoro", shops: "Negozi e prodotti", city: "Città illuminata", world: "Mondo e paesi", study: "Studio e lezioni", time: "Organizza il tempo", protection: "Protezione e sicurezza" });
  Object.assign(BG_LABELS.tr, { craftsmen: "Ustalar iş başında", shops: "Dükkânlar ve ürünler", city: "Işıklı şehir", world: "Dünya ve ülkeler", study: "Ders ve çalışma", time: "Zamanı düzenle", protection: "Koruma ve güvenlik" });
  Object.assign(BG_LABELS.pt, { craftsmen: "Profissionais a trabalhar", shops: "Lojas e produtos", city: "Cidade iluminada", world: "Mundo e países", study: "Estudo e aulas", time: "Organize seu tempo", protection: "Proteção e segurança" });
  const NEW_BG_LABELS = {
    ar: { plumber: "سباك", electrician: "كهربائي", carpenter: "نجار", painter: "نقاش", mechanic: "ميكانيكي", pastry: "حلويات وخبز", market: "سوق", street: "شارع المدينة", home: "بيت جزائري", landmark: "معالم العالم" },
    fr: { plumber: "Plombier", electrician: "Électricien", carpenter: "Menuisier", painter: "Peintre", mechanic: "Mécanicien", pastry: "Pâtisserie", market: "Marché", street: "Rue de la ville", home: "Maison", landmark: "Monuments du monde" },
    en: { plumber: "Plumber", electrician: "Electrician", carpenter: "Carpenter", painter: "Painter", mechanic: "Mechanic", pastry: "Pastry and bread", market: "Market", street: "City street", home: "Home", landmark: "World landmarks" },
    es: { plumber: "Fontanero", electrician: "Electricista", carpenter: "Carpintero", painter: "Pintor", mechanic: "Mecánico", pastry: "Pastelería", market: "Mercado", street: "Calle", home: "Casa", landmark: "Monumentos" },
    de: { plumber: "Klempner", electrician: "Elektriker", carpenter: "Schreiner", painter: "Maler", mechanic: "Mechaniker", pastry: "Konditorei", market: "Markt", street: "Stadtstraße", home: "Haus", landmark: "Weltdenkmäler" },
    it: { plumber: "Idraulico", electrician: "Elettricista", carpenter: "Falegname", painter: "Pittore", mechanic: "Meccanico", pastry: "Pasticceria", market: "Mercato", street: "Strada", home: "Casa", landmark: "Monumenti" },
    tr: { plumber: "Tesisatçı", electrician: "Elektrikçi", carpenter: "Marangoz", painter: "Boyacı", mechanic: "Tamirci", pastry: "Pastane", market: "Pazar", street: "Şehir sokağı", home: "Ev", landmark: "Dünya simgeleri" },
    pt: { plumber: "Canalizador", electrician: "Eletricista", carpenter: "Carpinteiro", painter: "Pintor", mechanic: "Mecânico", pastry: "Pastelaria", market: "Mercado", street: "Rua da cidade", home: "Casa", landmark: "Monumentos" },
  };
  Object.keys(NEW_BG_LABELS).forEach((code) => Object.assign(BG_LABELS[code], NEW_BG_LABELS[code]));
  const COUNTRY_BG = {
    DZ: "algeria", MA: "morocco", TN: "tunisia", EG: "egypt", SA: "saudi",
    TR: "turkey", FR: "france", US: "usa", QA: "qatar", AE: "uae",
    LY: "desert", MR: "desert", ML: "desert", NE: "desert", TD: "desert",
    SD: "desert", NG: "desert", KE: "desert", ET: "desert", AU: "desert",
    GB: "france", CA: "usa", BE: "gradient", NL: "gradient", LU: "gradient",
    CH: "mountains", AT: "mountains", DE: "mountains", NO: "mountains",
    SE: "night", FI: "night", DK: "sea", IS: "night", IE: "mountains",
    ES: "gradient", PT: "sea", IT: "sea", GR: "sea", MT: "sea", CY: "sea",
    RU: "night", UA: "gradient", PL: "gradient", CZ: "gradient", SK: "gradient",
    HU: "gradient", RO: "gradient", BG: "gradient", HR: "sea", SI: "mountains",
    RS: "gradient", BA: "mountains", AL: "mountains", MK: "mountains",
    CN: "islamic", JP: "gradient", KR: "gradient", IN: "islamic",
    PK: "islamic", BD: "islamic", ID: "sea", MY: "islamic", SG: "gradient",
    PH: "sea", TH: "islamic", VN: "sea", BR: "gradient", AR: "gradient",
    MX: "gradient", CL: "mountains", CO: "gradient", PE: "mountains",
    LB: "islamic", JO: "desert", IQ: "desert", KW: "desert", OM: "desert",
    BH: "desert", YE: "desert", PS: "islamic", SY: "desert",
  };
  const HOME_SCENES = ["algeria", "desert", "sea", "mountains", "night", "islamic", "gradient", "craftsmen", "shops", "market", "morocco", "tunisia", "egypt", "saudi", "turkey", "france", "usa", "qatar", "uae", "city", "street", "home", "landmark", "world", "pastry", "plumber", "electrician", "carpenter", "painter", "mechanic", "study", "time", "protection"];
  const GLOBAL_SCENES = HOME_SCENES.slice();
  const PAGE_BG = {
    "/": "craftsmen", "/services": "craftsmen", "/shops": "shops",
    "/support": "craftsmen", "/ai-helper": "study", "/time-organizer": "time",
    "/police-ai": "protection", "/profile": "city", "/countries": "world",
    "/bookings": "city", "/sign-up": "city", "/login": "city",
    "/cart": "shops", "/my-orders": "shops",
  };
  const PAGE_ROTATION = {
    "/": HOME_SCENES,
    "/services": ["craftsmen", "plumber", "electrician", "carpenter", "painter", "mechanic", "city"],
    "/shops": ["shops", "market", "pastry", "city", "home"],
    "/support": ["craftsmen", "plumber", "electrician", "carpenter", "city"],
    "/ai-helper": ["study", "city", "world", "home"],
    "/time-organizer": ["time", "city", "night", "desert"],
    "/police-ai": ["protection", "city", "night", "world"],
    "/profile": ["home", "city", "craftsmen", "shops", "world"],
    "/countries": ["world", "landmark", "city", "desert", "sea", "mountains"],
    "/bookings": ["city", "home", "shops", "market"],
    "/sign-up": ["city", "craftsmen", "plumber", "electrician", "shops", "home"],
    "/login": ["city", "world", "home", "craftsmen"],
    "/cart": ["shops", "market", "pastry", "city"],
    "/my-orders": ["shops", "market", "city", "home"],
    "/clients": ["city", "craftsmen", "home", "world", "landmark"],
    "/global-services": ["world", "landmark", "city", "night", "sea"],
    "/local-services": ["algeria", "craftsmen", "city", "market", "home"],
    "/my-shop": ["shops", "market", "pastry", "home", "city"],
    "/worker-jobs": ["craftsmen", "city", "plumber", "electrician"],
    "/worker-earnings": ["city", "night", "craftsmen", "world"],
    "/subscriptions": ["world", "city", "landmark", "night"],
    "/privacy": ["home", "city", "world", "study"],
    "/terms": ["study", "city", "world", "home"],
  };
  function rotationFor(path) {
    if (PAGE_ROTATION[path]) return PAGE_ROTATION[path];
    if (path.indexOf("/worker/") === 0) return ["craftsmen", "plumber", "electrician", "carpenter", "painter", "mechanic", "city", "home"];
    if (path.indexOf("/shops/") === 0) return ["shops", "market", "pastry", "city", "home"];
    if (PAGE_BG[path]) return [PAGE_BG[path]].concat(GLOBAL_SCENES.filter((scene) => scene !== PAGE_BG[path]).slice(0, 6));
    return GLOBAL_SCENES;
  }

  function sceneSeed(path, country) {
    const text = `${path}|${country || "DZ"}`;
    let hash = 0;
    for (let index = 0; index < text.length; index += 1) hash = (hash * 31 + text.charCodeAt(index)) >>> 0;
    return hash;
  }

  function primaryScene(path, country) {
    if (path === "/") return HOME_SCENES[0];
    const rotation = rotationFor(path);
    if (rotation.length) return rotation[sceneSeed(path, country) % rotation.length];
    return COUNTRY_BG[country] || "original";
  }

  function nextScene(current, path) {
    const rotation = rotationFor(path);
    if (!rotation.length) return current === "original" ? "algeria" : "original";
    const index = rotation.indexOf(current);
    return rotation[(index + 1) % rotation.length];
  }

  const BG_AUTO_COPY = {
    ar: { stop: "⏸ إيقاف التبديل التلقائي", start: "▶ تشغيل التبديل التلقائي", on: "التبديل التلقائي شغّال", off: "التبديل التلقائي متوقف" },
    fr: { stop: "⏸ Arrêter le changement auto", start: "▶ Activer le changement auto", on: "Changement auto activé", off: "Changement auto arrêté" },
    en: { stop: "⏸ Stop automatic change", start: "▶ Start automatic change", on: "Automatic change is on", off: "Automatic change is off" },
    es: { stop: "⏸ Detener cambio automático", start: "▶ Activar cambio automático", on: "Cambio automático activo", off: "Cambio automático detenido" },
    de: { stop: "⏸ Automatischen Wechsel stoppen", start: "▶ Automatischen Wechsel starten", on: "Automatischer Wechsel aktiv", off: "Automatischer Wechsel gestoppt" },
    it: { stop: "⏸ Ferma cambio automatico", start: "▶ Avvia cambio automatico", on: "Cambio automatico attivo", off: "Cambio automatico fermo" },
    tr: { stop: "⏸ Otomatik değişimi durdur", start: "▶ Otomatik değişimi başlat", on: "Otomatik değişim açık", off: "Otomatik değişim kapalı" },
    pt: { stop: "⏸ Parar mudança automática", start: "▶ Iniciar mudança automática", on: "Mudança automática ativa", off: "Mudança automática parada" },
  };
  const UI = {
    ar: { tools: "أدوات حسابي", note: "كل ما تحتاجه في مكان واحد: وقتك، المساعدات، والحماية.", time: "نظم وقتك", timeSub: "رتّب يومك ومواعيدك بالصوت.", ai: "الذكاء الاصطناعي", aiSub: "حل الدروس والمشاكل الإيجابية فقط.", police: "الحماية / Police AI", policeSub: "تحقق من الحرفيين، نصائح الأمان، والإبلاغ.", admin: "دخول المسؤول 🔐", adminSub: "لوحة المسؤول فقط: الحساب، الوقت، الذكاء الاصطناعي، الأمان، والدفع.", voice: "الصوت", replay: "🔊 إعادة الترحيب", stop: "⏹ أوقف الصوت", voiceNote: "اسمع الترحيب والردود بصوت راجل مجاني. تقدر توقف الصوت في أي وقت.", bg: "تغيير الخلفية", bgNote: "خلفيات مجانية مدمجة. اختَر خلفية وتُحفظ على جهازك.", bgButton: "🎨 تغيير الخلفية", reset: "↩ العودة للخلفية الأصلية" },
    fr: { tools: "Mes outils", note: "Tout au même endroit : temps, assistants et protection.", time: "Organiser mon temps", timeSub: "Organisez votre journée et vos rendez-vous par la voix.", ai: "Intelligence artificielle", aiSub: "Leçons et problèmes positifs uniquement.", police: "Protection / Police AI", policeSub: "Vérifiez les artisans, conseils de sécurité et signalements.", admin: "Accès administrateur 🔐", adminSub: "Tableau de bord réservé à l’administrateur.", voice: "Voix", replay: "🔊 Réécouter l’accueil", stop: "⏹ Arrêter la voix", voiceNote: "Écoutez l’accueil et les réponses avec une voix gratuite. Vous pouvez arrêter à tout moment.", bg: "Changer le fond", bgNote: "Fonds gratuits intégrés. Choisissez un fond, il est enregistré sur votre appareil.", bgButton: "🎨 Changer le fond", reset: "↩ Revenir au fond original" },
    en: { tools: "My tools", note: "Everything in one place: time, assistants and protection.", time: "Organize your time", timeSub: "Organize your day and appointments by voice.", ai: "Artificial intelligence", aiSub: "Lessons and positive problems only.", police: "Protection / Police AI", policeSub: "Verify craftsmen, safety tips and reports.", admin: "Admin access 🔐", adminSub: "Administrator dashboard only.", voice: "Voice", replay: "🔊 Replay greeting", stop: "⏹ Stop voice", voiceNote: "Hear the greeting and replies with a free voice. You can stop at any time.", bg: "Change background", bgNote: "Free built-in backgrounds. Choose one and it is saved on your device.", bgButton: "🎨 Change background", reset: "↩ Restore original background" },
  };
  Object.assign(UI, {
    es: { tools: "Mis herramientas", note: "Todo en un solo lugar: tu tiempo, asistentes y protección.", time: "Organiza tu tiempo", timeSub: "Organiza tu día y tus citas por voz.", ai: "Inteligencia artificial", aiSub: "Solo lecciones y problemas positivos.", police: "Protección / Police AI", policeSub: "Verifica profesionales, consejos de seguridad y denuncias.", admin: "Acceso administrador 🔐", adminSub: "Panel solo para el administrador: cuenta, tiempo, IA, seguridad y pago.", voice: "Voz", replay: "🔊 Repetir saludo", stop: "⏹ Detener voz", voiceNote: "Escucha el saludo y las respuestas con una voz gratuita. Puedes detenerla cuando quieras.", bg: "Cambiar fondo", bgNote: "Fondos gratuitos integrados. Elige uno y se guarda en tu dispositivo.", bgButton: "🎨 Cambiar fondo", reset: "↩ Volver al fondo original" },
    de: { tools: "Meine Werkzeuge", note: "Alles an einem Ort: Zeit, Assistenten und Schutz.", time: "Zeit organisieren", timeSub: "Organisieren Sie Tag und Termine per Stimme.", ai: "Künstliche Intelligenz", aiSub: "Nur Lektionen und positive Probleme.", police: "Schutz / Police AI", policeSub: "Handwerker prüfen, Sicherheitstipps und Meldungen.", admin: "Admin-Zugang 🔐", adminSub: "Nur für Administratoren: Konto, Zeit, KI, Sicherheit und Zahlung.", voice: "Stimme", replay: "🔊 Begrüßung wiederholen", stop: "⏹ Stimme stoppen", voiceNote: "Hören Sie Begrüßung und Antworten mit einer kostenlosen Stimme. Jederzeit stoppbar.", bg: "Hintergrund ändern", bgNote: "Kostenlose integrierte Hintergründe. Auswahl wird auf Ihrem Gerät gespeichert.", bgButton: "🎨 Hintergrund ändern", reset: "↩ Originalhintergrund" },
    it: { tools: "I miei strumenti", note: "Tutto in un posto: tempo, assistenti e protezione.", time: "Organizza il tempo", timeSub: "Organizza giornata e appuntamenti con la voce.", ai: "Intelligenza artificiale", aiSub: "Solo lezioni e problemi positivi.", police: "Protezione / Police AI", policeSub: "Verifica artigiani, consigli di sicurezza e segnalazioni.", admin: "Accesso amministratore 🔐", adminSub: "Pannello solo amministratore: account, tempo, IA, sicurezza e pagamento.", voice: "Voce", replay: "🔊 Ripeti saluto", stop: "⏹ Ferma voce", voiceNote: "Ascolta saluto e risposte con una voce gratuita. Puoi fermarla quando vuoi.", bg: "Cambia sfondo", bgNote: "Sfondi gratuiti integrati. La scelta viene salvata sul dispositivo.", bgButton: "🎨 Cambia sfondo", reset: "↩ Sfondo originale" },
    tr: { tools: "Araçlarım", note: "Her şey tek yerde: zaman, asistanlar ve koruma.", time: "Zamanını düzenle", timeSub: "Gününü ve randevularını sesle düzenle.", ai: "Yapay zekâ", aiSub: "Sadece dersler ve olumlu problemler.", police: "Koruma / Police AI", policeSub: "Ustaları doğrula, güvenlik ipuçları ve bildirimler.", admin: "Yönetici girişi 🔐", adminSub: "Sadece yönetici paneli: hesap, zaman, yapay zekâ, güvenlik ve ödeme.", voice: "Ses", replay: "🔊 Karşılamayı tekrarla", stop: "⏹ Sesi durdur", voiceNote: "Karşılama ve yanıtları ücretsiz sesle dinle. İstediğin zaman durdurabilirsin.", bg: "Arka planı değiştir", bgNote: "Ücretsiz yerleşik arka planlar. Seçim cihazında saklanır.", bgButton: "🎨 Arka planı değiştir", reset: "↩ Orijinal arka plan" },
    pt: { tools: "Minhas ferramentas", note: "Tudo num só lugar: tempo, assistentes e proteção.", time: "Organize seu tempo", timeSub: "Organize o dia e os compromissos por voz.", ai: "Inteligência artificial", aiSub: "Somente lições e problemas positivos.", police: "Proteção / Police AI", policeSub: "Verifique profissionais, dicas de segurança e denúncias.", admin: "Acesso administrador 🔐", adminSub: "Painel apenas do administrador: conta, tempo, IA, segurança e pagamento.", voice: "Voz", replay: "🔊 Repetir saudação", stop: "⏹ Parar voz", voiceNote: "Ouça a saudação e as respostas com uma voz gratuita. Pode parar quando quiser.", bg: "Mudar fundo", bgNote: "Fundos gratuitos integrados. A escolha fica guardada no seu dispositivo.", bgButton: "🎨 Mudar fundo", reset: "↩ Fundo original" },
  });
  const DEFAULT_REGION = {
    countryCode: "DZ", languageCode: "ara", currencyCode: "DZD",
    countryName: "الجزائر", languageName: "العربية",
    displayLabel: "الجزائر · DZD · العربية",
  };
  const ASSISTANT_COPY = {
    ar: { eyebrow: "مساعدان جاهزان", title: "كيفاش نعاونك اليوم؟", service: "مساعد خدماتي", serviceSub: "حجز، تسجيل، أسعار، وخدمات", lessons: "مساعد الدروس", lessonsSub: "دروس وتمارين خطوة بخطوة" },
    fr: { eyebrow: "Deux assistants prêts", title: "Comment vous aider ?", service: "Assistant Khadamati", serviceSub: "Réservation, inscription, prix et services", lessons: "Assistant devoirs", lessonsSub: "Leçons et exercices étape par étape" },
    en: { eyebrow: "Two assistants ready", title: "How can we help today?", service: "Khadamati assistant", serviceSub: "Booking, registration, prices and services", lessons: "Lessons assistant", lessonsSub: "Lessons and exercises step by step" },
    es: { eyebrow: "Dos asistentes listos", title: "¿Cómo te ayudamos hoy?", service: "Asistente Khadamati", serviceSub: "Reservas, registro, precios y servicios", lessons: "Asistente de deberes", lessonsSub: "Lecciones y ejercicios paso a paso" },
    de: { eyebrow: "Zwei Assistenten bereit", title: "Wie können wir helfen?", service: "Khadamati-Assistent", serviceSub: "Buchung, Registrierung, Preise und Services", lessons: "Hausaufgaben-Assistent", lessonsSub: "Lektionen und Übungen Schritt für Schritt" },
    it: { eyebrow: "Due assistenti pronti", title: "Come possiamo aiutarti?", service: "Assistente Khadamati", serviceSub: "Prenotazioni, registrazione, prezzi e servizi", lessons: "Assistente compiti", lessonsSub: "Lezioni ed esercizi passo dopo passo" },
    tr: { eyebrow: "İki asistan hazır", title: "Bugün nasıl yardımcı olalım?", service: "Khadamati asistanı", serviceSub: "Rezervasyon, kayıt, fiyatlar ve hizmetler", lessons: "Ders asistanı", lessonsSub: "Dersler ve alıştırmalar adım adım" },
    pt: { eyebrow: "Dois assistentes prontos", title: "Como podemos ajudar hoje?", service: "Assistente Khadamati", serviceSub: "Reservas, registro, preços e serviços", lessons: "Assistente de estudos", lessonsSub: "Lições e exercícios passo a passo" },
  };
  const SIGNUP_COPY = {
    ar: { kicker: "حساب جديد", title: "إنشاء حساب في خدماتي", detail: "حساب الزبون مجاني. ابدأ بالموافقة على الشروط ثم أدخل بياناتك.", step1: "١ الموافقة", step2: "٢ بياناتك" },
    fr: { kicker: "Nouveau compte", title: "Créer un compte Khadamati", detail: "Le compte client est gratuit. Acceptez les conditions puis saisissez vos informations.", step1: "1 Accord", step2: "2 Vos données" },
    en: { kicker: "New account", title: "Create a Khadamati account", detail: "Customer accounts are free. Accept the terms, then enter your details.", step1: "1 Consent", step2: "2 Your details" },
    es: { kicker: "Cuenta nueva", title: "Crear una cuenta Khadamati", detail: "La cuenta de cliente es gratis. Acepta los términos y luego tus datos.", step1: "1 Aceptar", step2: "2 Tus datos" },
    de: { kicker: "Neues Konto", title: "Khadamati-Konto erstellen", detail: "Kundenkonten sind kostenlos. Bedingungen akzeptieren, dann Daten eingeben.", step1: "1 Zustimmen", step2: "2 Ihre Daten" },
    it: { kicker: "Nuovo account", title: "Crea un account Khadamati", detail: "L’account cliente è gratuito. Accetta i termini, poi inserisci i dati.", step1: "1 Accetto", step2: "2 I tuoi dati" },
    tr: { kicker: "Yeni hesap", title: "Khadamati hesabı oluştur", detail: "Müşteri hesabı ücretsizdir. Koşulları kabul et, sonra bilgilerini gir.", step1: "1 Kabul", step2: "2 Bilgilerin" },
    pt: { kicker: "Nova conta", title: "Criar conta Khadamati", detail: "A conta de cliente é grátis. Aceite os termos e insira os dados.", step1: "1 Aceitar", step2: "2 Seus dados" },
  };
  let greeted = false;
  let currentSpeech = null;
  let lastSpeechText = "";
  let lastSpeechAt = 0;
  let lastCountry = "";
  let voiceCache = [];
  let voicesBound = false;
  let nativeCancel = null;
  let greetingGuardUntil = 0;
  let greetingStarted = false;
  let bgLayerA = null;
  let bgLayerB = null;
  let bgActiveLayer = null;
  let autoBackgroundTimer = null;
  const BG_CHANGE_MS = 12000;
  const BG_CROSSFADE_MS = 900;
  let bgSwapToken = 0;
  let bgPausedUntil = 0;
  const bgImageCache = new Map();
  let bgInteractionBound = false;
  let refreshInjectedTimer = 0;
  let refreshInjectedRunning = false;

  const NAV_ITEMS = [
    { href: "/", label: "الرئيسية", icon: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z"/>' },
    { href: "/services", label: "الحرفيين", icon: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.3 2.3-2.7-2.7 2.3-2.3Z"/>' },
    { href: "/profile", label: "حسابي", icon: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>' },
    { href: "/time-organizer", label: "نظم وقتي", icon: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>' },
    { href: "/ai-helper", label: "الذكاء الاصطناعي", icon: '<path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7Z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8Z"/>' },
    { href: "/police-ai", label: "نظام الحماية", icon: '<path d="M12 3 4 6v5c0 5 3.4 8.4 8 10 4.6-1.6 8-5 8-10V6Z"/><path d="m9 12 2 2 4-4"/>' },
  ];
  const NAV_LABELS = {
    "/": { ar: "الرئيسية", fr: "Accueil", en: "Home", es: "Inicio", de: "Start", it: "Home", tr: "Ana sayfa", pt: "Início" },
    "/services": { ar: "الحرفيين", fr: "Artisans", en: "Craftsmen", es: "Profesionales", de: "Handwerker", it: "Artigiani", tr: "Ustalar", pt: "Profissionais" },
    "/shops": { ar: "الحوانيت", fr: "Boutiques", en: "Shops", es: "Tiendas", de: "Läden", it: "Negozi", tr: "Dükkanlar", pt: "Lojas" },
    "/profile": { ar: "حسابي", fr: "Mon compte", en: "My account", es: "Mi cuenta", de: "Mein Konto", it: "Il mio account", tr: "Hesabım", pt: "Minha conta" },
    "/time-organizer": { ar: "نظم وقتي", fr: "Mon temps", en: "My time", es: "Mi tiempo", de: "Meine Zeit", it: "Il mio tempo", tr: "Zamanım", pt: "Meu tempo" },
    "/ai-helper": { ar: "الذكاء الاصطناعي", fr: "IA", en: "AI", es: "IA", de: "KI", it: "IA", tr: "AI", pt: "IA" },
    "/police-ai": { ar: "نظام الحماية", fr: "Protection", en: "Protection", es: "Protección", de: "Schutz", it: "Protezione", tr: "Koruma", pt: "Proteção" },
  };

  function navLabel(item) {
    const labels = NAV_LABELS[item.href] || {};
    return labels[lang()] || item.label;
  }

  function lang() {
    const value = (document.documentElement.lang || "ar").toLowerCase();
    if (value.startsWith("fr")) return "fr";
    if (value.startsWith("en")) return "en";
    if (value.startsWith("es")) return "es";
    if (value.startsWith("de")) return "de";
    if (value.startsWith("it")) return "it";
    if (value.startsWith("tr")) return "tr";
    if (value.startsWith("pt")) return "pt";
    return "ar";
  }

  function ui() { return UI[lang()] || UI.en; }
  function bgLabel(id) { return (BG_LABELS[lang()] || BG_LABELS.ar)[id] || id; }

  function normalizeSpeechCode(value) {
    const v = String(value || "").toLowerCase();
    if (v.startsWith("ar")) return "ar";
    if (v.startsWith("fr")) return "fr";
    if (v.startsWith("en")) return "en";
    if (v.startsWith("es")) return "es";
    if (v.startsWith("de")) return "de";
    if (v.startsWith("it")) return "it";
    if (v.startsWith("tr")) return "tr";
    if (v.startsWith("pt")) return "pt";
    return "";
  }

  function detectSpeechLang(text) {
    const q = String(text || "");
    if (/[\u0600-\u06FF]/.test(q)) return "ar";
    const s = q.toLowerCase();
    const words = {
      fr: /(bonjour|merci|artisan|théorème|theoreme|pythagore|leçon|lecon|comment|pour|avec|résoudre|resoudre|fond|changer)/,
      es: /(hola|gracias|artesano|teorema|lección|leccion|como|para|resolver|fondo|cambiar)/,
      de: /(hallo|danke|handwerker|satz|lektion|wie|für|fur|lösen|loesen|hintergrund|ändern|andern)/,
      it: /(ciao|grazie|artigiano|teorema|lezione|come|per|risolvi|sfondo|cambiare)/,
      tr: /(merhaba|teşekkür|tesekkur|usta|teorem|ders|nasıl|nasil|çöz|coz|arka plan|değiştir|degistir)/,
      pt: /(olá|ola|obrigado|profissional|teorema|lição|licao|como|para|resolver|fundo|mudar)/,
      en: /(hello|thanks|craftsman|theorem|lesson|how|with|solve|background|change)/,
    };
    for (const [code, re] of Object.entries(words)) if (re.test(s)) return code;
    return lang();
  }

  function loadVoices() {
    const synth = window.speechSynthesis;
    if (!synth || typeof synth.getVoices !== "function") return;
    try {
      const list = synth.getVoices() || [];
      if (list.length) voiceCache = list;
    } catch { /* browser refused voices */ }
  }

  function armVoiceLoading() {
    if (voicesBound) return;
    voicesBound = true;
    loadVoices();
    const synth = window.speechSynthesis;
    if (!synth) return;
    try { synth.addEventListener("voiceschanged", loadVoices); } catch { synth.onvoiceschanged = loadVoices; }
    setTimeout(loadVoices, 200);
    setTimeout(loadVoices, 900);
    setTimeout(loadVoices, 2000);
  }

  function pickVoice(code) {
    const synth = window.speechSynthesis;
    if (!synth || typeof synth.getVoices !== "function") return null;
    const all = voiceCache.length ? voiceCache : (synth.getVoices() || []);
    if (!all.length) return null;
    const prefix = (LOCALES[code] || code).slice(0, 2).toLowerCase();
    const matching = all.filter((voice) => String(voice.lang || "").toLowerCase().replace("_", "-").startsWith(prefix));
    const femalePattern = /female|hala|zariyah|sana|salma|layla|leila|maryam|mariam|noura|amira|fatima|aisha|huda|rana|dalia|yasmin|zeina|sara|nora|laila|zahra|sakura|kyoko|mei|xiaoxiao|tingting|sinji|samantha|victoria|karen|moira|tessa|fiona|serena|allison|susan|zoe|ava|emma|olivia|sophie|chloe|julie|amelie|lea|anna|maria|elena|giulia|sofia|ines|joana|helena/i;
    const malePattern = /male|maged|majed|tarik|tariq|mounir|hamza|youssef|yusuf|ahmed|ahmet|hassan|hussein|naayf|hamed|shakir|khalid|saad|faisal|mohamed|muhammad|abdullah|ali|omar|anas|ayman|bassel|ziad|david|daniel|thomas|paul|mark|george|james|nicolas|michael|alex|adam|jorge|diego|juan|carlos|pablo|pedro|marco|luca|matteo|alessandro|hans|klaus|stefan|yannick|tolga|cem|mehmet|felipe|ricardo|joao|joão|thiago|marcos|bruno|eduardo|francisco|javier|miguel|antonio|luis|ravi|arjun|rishi|karan/i;
    const candidates = matching.filter((voice) => !femalePattern.test(voice.name || ""));
    const male = candidates.find((voice) => malePattern.test(voice.name || ""));
    if (male) return male;
    if (candidates.length) return candidates[0];
    if (matching.length) return matching[0];
    const anyArabic = all.find((voice) => String(voice.lang || "").toLowerCase().startsWith("ar"));
    return anyArabic || all.find((voice) => malePattern.test(voice.name || "")) || all[0] || null;
  }

  function stopSpeech() {
    greetingGuardUntil = 0;
    const synth = window.speechSynthesis;
    if (!synth) return;
    try { (nativeCancel || synth.cancel).call(synth); } catch { /* browser refused cancel */ }
    currentSpeech = null;
  }

  function speak(text, options = {}) {
    const clean = String(text || "").replace(/\s+/g, " ").trim();
    if (!clean) return false;
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) return false;
    if (!options.force && clean === lastSpeechText && Date.now() - lastSpeechAt < 900) return false;
    lastSpeechText = clean;
    lastSpeechAt = Date.now();
    const synth = window.speechSynthesis;
    if (options.interrupt !== false && Date.now() >= greetingGuardUntil) {
      try { (nativeCancel || synth.cancel).call(synth); } catch { /* browser refused cancel */ }
    }
    const code = normalizeSpeechCode(options.lang) || detectSpeechLang(clean);
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = LOCALES[code] || LOCALES[lang()];
    utterance.rate = 0.92;
    utterance.pitch = 0.78;
    utterance.volume = 1;
    const voice = pickVoice(code);
    if (voice) utterance.voice = voice;
    currentSpeech = utterance;
    try {
      if (synth.paused) synth.resume();
      synth.speak(utterance);
      return true;
    } catch {
      currentSpeech = null;
      return false;
    }
  }

  function speakGreeting(force = false) {
    if (greeted && !force) return false;
    if (localStorage.getItem("khadamati.muted") === "1") return false;
    greeted = true;
    greetingGuardUntil = Date.now() + 8000;
    let name = "";
    try {
      const user = JSON.parse(localStorage.getItem("khadamati.user") || "null");
      name = String(user?.fullName || user?.name || "").trim();
    } catch { /* storage unavailable */ }
    const source = HOME_GREETINGS;
    const text = (source[lang()] || source.ar).replace("{name}", name ? ` ${name}` : "");
    const ok = speak(text, { interrupt: false, lang: lang() });
    if (ok) {
      window.__khadamatiGreetingAt = Date.now();
      window.__khadamatiGreetingSpoken = true;
      try { sessionStorage.setItem("khadamati.serviceGreetingSpoken", "1"); } catch { /* storage unavailable */ }
    }
    if (ok && currentSpeech) {
      const previous = currentSpeech.onstart;
      currentSpeech.onstart = (event) => {
        greetingStarted = true;
        try { previous?.(event); } catch { /* previous handler failed */ }
      };
    }
    return ok;
  }

  function armGreeting() {
    const cleanup = () => {
      document.removeEventListener("click", fire, true);
      document.removeEventListener("keydown", fire, true);
    };
    const fire = (event) => {
      if (!event?.target?.closest?.("[data-kh-open-assistant]")) return;
      cleanup();
      if (greetingStarted || window.speechSynthesis?.speaking) return;
      speakGreeting(true);
    };
    document.addEventListener("click", fire, true);
    document.addEventListener("keydown", fire, true);
  }

  function armSpeechCancelGuard() {
    const synth = window.speechSynthesis;
    if (!synth || synth.__khadamatiCancelGuard) return;
    try {
      nativeCancel = synth.cancel.bind(synth);
      synth.cancel = function guardedCancel() {
        if (Date.now() < greetingGuardUntil) return;
        return nativeCancel();
      };
      synth.__khadamatiCancelGuard = true;
    } catch { /* browser refused patch */ }
  }

  function injectBottomNav() {
    if (location.pathname.startsWith("/admin")) {
      document.getElementById("khadamati-bottom-nav")?.remove();
      return;
    }
    let nav = document.getElementById("khadamati-bottom-nav");
    if (!nav) {
      nav = document.createElement("nav");
      nav.id = "khadamati-bottom-nav";
      nav.className = "khadamati-bottom-nav";
      nav.setAttribute("aria-label", "القائمة الرئيسية");
      nav.innerHTML = NAV_ITEMS.map((item) => `
        <a href="${item.href}" data-kh-nav="${item.href}">
          <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${item.icon}</svg>
          <span>${navLabel(item)}</span>
        </a>`).join("");
      document.body.appendChild(nav);
    }
    if (nav.dataset.lang !== lang()) {
      nav.dataset.lang = lang();
      nav.setAttribute("aria-label", lang() === "ar" ? "القائمة الرئيسية" : "Main navigation");
      nav.querySelectorAll("a[data-kh-nav]").forEach((link) => {
        const item = NAV_ITEMS.find((entry) => entry.href === link.getAttribute("data-kh-nav"));
        const span = link.querySelector("span");
        if (item && span) span.textContent = navLabel(item);
      });
    }
    const current = location.pathname.replace(/\/+$/, "") || "/";
    nav.querySelectorAll("a[data-kh-nav]").forEach((link) => {
      const href = link.getAttribute("data-kh-nav");
      const active = href === "/"
        ? current === "/"
        : href === "/shops"
          ? current === "/shops" || current.startsWith("/shops/") || current === "/my-shop"
          : current === href || current.startsWith(href + "/");
      link.classList.toggle("is-active", active);
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }

  function readRegion() {
    try { return JSON.parse(localStorage.getItem("khadamati.region-settings") || "{}"); } catch { return {}; }
  }

  function syncRegionButton() {
    const button = document.querySelector('[data-testid="button-region-settings"]');
    if (!button) return;
    const region = readRegion();
    let badge = button.querySelector('#khadamati-currency-badge');
    if (!badge) {
      badge = document.createElement('span');
      badge.id = 'khadamati-currency-badge';
      button.appendChild(badge);
    }
    badge.textContent = region.currencyCode || 'DZD';
    const flag = button.querySelector('span[aria-hidden="true"]');
    if (flag) flag.style.display = 'none';
    let code = button.querySelector('.kh-cc-badge');
    if (!code) {
      code = document.createElement('span');
      code.className = 'kh-cc-badge';
      button.insertBefore(code, badge);
    }
    code.textContent = String(region.countryCode || 'DZ').toUpperCase();
    button.setAttribute('aria-label', `${region.countryName || 'الجزائر'} · ${region.currencyCode || 'DZD'} · ${region.languageName || 'العربية'}`);
  }

  function flagFor(code) {
    const cc = String(code || "").toUpperCase();
    if (!/^[A-Z]{2}$/.test(cc)) return "🌍";
    return String.fromCodePoint(...[...cc].map((c) => 127397 + c.charCodeAt(0)));
  }

  function ensureDefaultRegion() {
    try {
      if (!localStorage.getItem("khadamati.region-settings")) {
        localStorage.setItem("khadamati.region-settings", JSON.stringify(DEFAULT_REGION));
      }
    } catch { /* storage unavailable */ }
  }

  function syncRegionSummary() {
    const summary = document.querySelector('[data-testid="region-summary"]');
    if (!summary) return;
    const region = readRegion();
    const current = region.countryCode ? region : DEFAULT_REGION;
    const label = current.displayLabel
      || `${current.countryName || current.countryCode} · ${current.currencyCode || "DZD"} · ${current.languageName || ""}`;
    const dir = lang() === "ar" ? "rtl" : "ltr";
    if (summary.dataset.khLabel === label && summary.getAttribute("dir") === dir) return;
    const flag = document.createElement("span");
    flag.className = "kh-cc-badge";
    flag.setAttribute("aria-label", current.countryName || current.countryCode || "Algeria");
    flag.textContent = String(current.countryCode || "DZ").toUpperCase();
    const text = document.createElement("span");
    text.textContent = label.replace(/\s+/g, " ").trim();
    summary.replaceChildren(flag, text);
    summary.setAttribute("dir", dir);
    summary.dataset.khLabel = label;
  }

  function decorateBrand() {
    document.querySelectorAll(".brand-mark").forEach((mark) => {
      if (mark.dataset.khMonogram === "1") return;
      mark.dataset.khMonogram = "1";
      mark.textContent = "خ";
      mark.setAttribute("aria-label", "خدماتي");
    });
  }

  function syncProfileBrand() {
    const region = readRegion();
    const countryName = region.countryName || DEFAULT_REGION.countryName;
    const countryCode = region.countryCode || DEFAULT_REGION.countryCode;
    document.querySelectorAll("main p").forEach((p) => {
      const text = p.textContent.trim();
      if (!/^Khadamati\s*·\s*[A-Z]{2}$/.test(text)) return;
      const next = lang() === "ar" ? `خدماتي · ${countryName}` : `Khadamati · ${countryName || countryCode}`;
      if (p.textContent !== next) p.textContent = next;
    });
  }

  function ensureBgLayers() {
    if (bgLayerA && bgLayerB && document.body.contains(bgLayerA) && document.body.contains(bgLayerB)) return;
    bgLayerA = document.createElement("div");
    bgLayerB = document.createElement("div");
    bgLayerA.id = "khadamati-bg-a";
    bgLayerB.id = "khadamati-bg-b";
    bgLayerA.setAttribute("aria-hidden", "true");
    bgLayerB.setAttribute("aria-hidden", "true");
    document.body.prepend(bgLayerB, bgLayerA);
    bgActiveLayer = bgLayerA;
  }

  function hasManualBackground() {
    try { return localStorage.getItem(BG_MANUAL_KEY) === "1"; } catch { return false; }
  }

  function autoStopped() {
    try { return localStorage.getItem(BG_AUTO_KEY) === "0"; } catch { return false; }
  }

  function setAutoStopped(stopped) {
    try { localStorage.setItem(BG_AUTO_KEY, stopped ? "0" : "1"); } catch { /* storage unavailable */ }
    const copy = BG_AUTO_COPY[lang()] || BG_AUTO_COPY.en;
    document.querySelectorAll("[data-kh-bg-auto]").forEach((button) => {
      button.textContent = stopped ? copy.start : copy.stop;
      button.dataset.state = stopped ? "off" : "on";
      button.setAttribute("aria-pressed", String(!stopped));
    });
    document.querySelectorAll("[data-kh-bg-status]").forEach((node) => {
      node.textContent = stopped ? copy.off : copy.on;
    });
  }

  function bgImageUrl(scene) {
    return `/backgrounds/${String(scene || "")}.webp`;
  }

  function hasSceneImage(scene) {
    return Boolean(scene && scene !== "original");
  }

  function pauseAutoBackground(ms) {
    bgPausedUntil = Math.max(bgPausedUntil, Date.now() + ms);
  }

  function isTypingInApp() {
    const target = document.activeElement;
    return Boolean(target && (target.matches?.("input, textarea, select, [contenteditable=true]") || target.isContentEditable));
  }

  function bindBackgroundInteraction() {
    if (bgInteractionBound) return;
    bgInteractionBound = true;
    document.addEventListener("input", () => pauseAutoBackground(12000), true);
    document.addEventListener("keydown", () => pauseAutoBackground(8000), true);
    document.addEventListener("focusin", (event) => {
      if (event.target?.matches?.("input, textarea, select, [contenteditable=true]")) pauseAutoBackground(12000);
    }, true);
    document.addEventListener("pointerdown", () => pauseAutoBackground(5000), true);
    window.addEventListener("scroll", () => pauseAutoBackground(3500), { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) pauseAutoBackground(600);
    });
  }

  function preloadBackgroundImage(scene, callback) {
    if (!hasSceneImage(scene)) {
      if (callback) callback();
      return;
    }
    const url = bgImageUrl(scene);
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      if (callback) callback();
    };
    const cached = bgImageCache.get(url);
    if (cached) {
      if (cached.complete) finish();
      else {
        cached.addEventListener("load", finish, { once: true });
        cached.addEventListener("error", finish, { once: true });
      }
      return;
    }
    const image = new Image();
    image.decoding = "async";
    try { image.fetchPriority = "low"; } catch { /* older browser */ }
    bgImageCache.set(url, image);
    image.addEventListener("load", finish, { once: true });
    image.addEventListener("error", finish, { once: true });
    image.src = url;
    if (image.complete) finish();
    setTimeout(finish, 3000);
  }

  function startAutoBackground() {
    clearInterval(autoBackgroundTimer);
    autoBackgroundTimer = null;
    if (autoStopped()) return;
    setAutoStopped(false);
    bindBackgroundInteraction();
    preloadBackgroundScenes();
    autoBackgroundTimer = setInterval(() => {
      if (document.hidden || autoStopped() || Date.now() < bgPausedUntil || isTypingInApp()) return;
      const current = document.body.dataset.khBg || "original";
      applyBackground(nextScene(current, location.pathname), { persist: false });
    }, BG_CHANGE_MS);
  }

  function preloadBackgroundScenes() {
    const country = readRegion().countryCode || "DZ";
    const current = document.body.dataset.khBg || primaryScene(location.pathname, country);
    preloadBackgroundImage(current);
    preloadBackgroundImage(nextScene(current, location.pathname));
  }

  function stopAutoBackground() {
    clearInterval(autoBackgroundTimer);
    autoBackgroundTimer = null;
    setAutoStopped(true);
    document.dispatchEvent(new CustomEvent("khadamati:backgroundchange", { detail: { id: document.body.dataset.khBg, auto: false } }));
  }

  function resumeAutoBackground() {
    try { localStorage.removeItem(BG_MANUAL_KEY); } catch { /* storage unavailable */ }
    setAutoStopped(false);
    startAutoBackground();
    document.dispatchEvent(new CustomEvent("khadamati:backgroundchange", { detail: { id: document.body.dataset.khBg, auto: true } }));
  }

  function homeAssistantMarkup(copy) {
    return `
      <div class="k-assist-head"><h2>${copy.title}</h2><span class="k-assist-note">${copy.eyebrow}</span></div>
      <div class="k-assist-grid">
        <a class="k-assistant-card k-service" href="/support" aria-label="${copy.service}">
          <span class="k-assistant-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z"/><path d="M8 9h8M8 13h5"/></svg></span>
          <span><strong>${copy.service}</strong><small>${copy.serviceSub}</small></span>
        </a>
        <a class="k-assistant-card k-lessons" href="/ai-helper" aria-label="${copy.lessons}">
          <span class="k-assistant-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-5 9 5-9 5Z"/><path d="M7 11v5c2 2 8 2 10 0v-5"/><path d="M21 9v6"/></svg></span>
          <span><strong>${copy.lessons}</strong><small>${copy.lessonsSub}</small></span>
        </a>
      </div>`;
  }

  function injectHomeAssistants() {
    const existing = document.getElementById("khadamati-home-assistants");
    if (location.pathname !== "/") {
      existing?.remove();
      return;
    }
    const main = document.querySelector("main");
    if (!main) return;
    if (existing) {
      if (!main.contains(existing)) {
        const ask = document.getElementById("khadamati-ask");
        const askButton = ask && ask.querySelector(".kh-ask");
        if (askButton && ask.parentElement === main) askButton.insertAdjacentElement("afterend", existing);
        else if (ask && ask.parentElement === main) ask.insertAdjacentElement("afterend", existing);
        else main.prepend(existing);
      }
      if (existing.dataset.lang !== lang()) {
        const copy = ASSISTANT_COPY[lang()] || ASSISTANT_COPY.ar;
        existing.dataset.lang = lang();
        existing.setAttribute("aria-label", copy.eyebrow);
        existing.innerHTML = homeAssistantMarkup(copy);
      }
      return;
    }
    const copy = ASSISTANT_COPY[lang()] || ASSISTANT_COPY.ar;
    const section = document.createElement("section");
    section.id = "khadamati-home-assistants";
    section.dataset.lang = lang();
    section.setAttribute("aria-label", copy.eyebrow);
    section.innerHTML = homeAssistantMarkup(copy);
    const ask = document.getElementById("khadamati-ask");
    const askButton = ask && ask.querySelector(".kh-ask");
    if (askButton && ask.parentElement === main) askButton.insertAdjacentElement("afterend", section);
    else if (ask && ask.parentElement === main) ask.insertAdjacentElement("afterend", section);
    else main.prepend(section);
  }

  function injectSignupHeading() {
    const existing = document.getElementById("khadamati-signup-heading");
    if (location.pathname !== "/sign-up") {
      existing?.remove();
      return;
    }
    const gate = document.querySelector('[data-testid="signup-consent-gate"]');
    if (!gate) return;
    if (existing && existing.dataset.lang === lang() && existing.nextElementSibling === gate) return;
    existing?.remove();
    const copy = SIGNUP_COPY[lang()] || SIGNUP_COPY.ar;
    const heading = document.createElement("div");
    heading.id = "khadamati-signup-heading";
    heading.dataset.lang = lang();
    heading.innerHTML = `<p class="k-kicker">${copy.kicker}</p><h1>${copy.title}</h1><p>${copy.detail}</p><div class="k-steps"><span>${copy.step1}</span><span>${copy.step2}</span></div>`;
    gate.parentNode.insertBefore(heading, gate);
  }

  function applyBackground(id, options = {}) {
    let chosen = String(id || "original");
    if (chosen === "next") {
      const current = document.body.dataset.khBg || localStorage.getItem(BG_KEY) || "original";
      chosen = nextScene(current, location.pathname);
    }
    if (!BG_ORDER.includes(chosen)) chosen = primaryScene(location.pathname, readRegion().countryCode || "DZ");
    ensureBgLayers();
    const previous = bgActiveLayer;
    const same = Boolean(previous && previous.dataset.khBg === chosen && previous.style.opacity !== "0");
    document.body.dataset.khBg = chosen;
    document.documentElement.dataset.khBg = chosen;

    if (previous && !previous.dataset.khBg) {
      previous.dataset.khBg = chosen;
      previous.style.opacity = "1";
      bgActiveLayer = previous;
      if (options.persist) {
        try {
          localStorage.setItem(BG_KEY, chosen);
          localStorage.setItem(BG_MANUAL_KEY, "1");
        } catch { /* storage unavailable */ }
        clearInterval(autoBackgroundTimer);
        autoBackgroundTimer = null;
        setAutoStopped(true);
      }
      document.querySelectorAll("button[data-kh-bg]").forEach((button) => {
        button.classList.toggle("is-active", button.getAttribute("data-kh-bg") === chosen);
      });
      document.dispatchEvent(new CustomEvent("khadamati:backgroundchange", { detail: { id: chosen, auto: !hasManualBackground() && !autoStopped() } }));
      return;
    }

    if (options.persist) {
      try {
        localStorage.setItem(BG_KEY, chosen);
        localStorage.setItem(BG_MANUAL_KEY, "1");
      } catch { /* storage unavailable */ }
      clearInterval(autoBackgroundTimer);
      autoBackgroundTimer = null;
      setAutoStopped(true);
    }

    const updateButtons = () => {
      document.querySelectorAll("button[data-kh-bg]").forEach((button) => {
        button.classList.toggle("is-active", button.getAttribute("data-kh-bg") === chosen);
      });
      document.dispatchEvent(new CustomEvent("khadamati:backgroundchange", { detail: { id: chosen, auto: !hasManualBackground() && !autoStopped() } }));
    };

    if (same) {
      updateButtons();
      return;
    }

    const token = ++bgSwapToken;
    const target = previous === bgLayerA ? bgLayerB : bgLayerA;
    const swap = () => {
      if (token !== bgSwapToken) return;
      target.dataset.khBg = chosen;
      target.style.opacity = "1";
      if (previous) previous.style.opacity = "0";
      bgActiveLayer = target;
      updateButtons();
    };

    if (hasSceneImage(chosen)) preloadBackgroundImage(chosen, swap);
    else swap();
  }

  function resetBackground() {
    try {
      localStorage.removeItem(BG_KEY);
      localStorage.removeItem(BG_MANUAL_KEY);
      localStorage.setItem(BG_AUTO_KEY, "1");
    } catch { /* storage unavailable */ }
    applyBackground("original", { persist: false });
    startAutoBackground();
    setAutoStopped(false);
  }

  let lastPath = location.pathname;

  function initBackground() {
    lastPath = location.pathname;
    preloadBackgroundScenes();
    let saved = "";
    try { saved = localStorage.getItem(BG_KEY) || ""; } catch { /* storage unavailable */ }
    if (saved && BG_ORDER.includes(saved) && hasManualBackground()) {
      applyBackground(saved, { persist: false });
      setAutoStopped(true);
      return;
    }
    const country = readRegion().countryCode || "DZ";
    lastCountry = country;
    applyBackground(primaryScene(location.pathname, country), { persist: false });
    startAutoBackground();
    setAutoStopped(autoStopped());
  }

  function syncCountryBackground() {
    const country = readRegion().countryCode || "DZ";
    if (country === lastCountry) return;
    lastCountry = country;
    if (hasManualBackground() || autoStopped()) return;
    if (location.pathname === "/") return;
    applyBackground(primaryScene(location.pathname, country), { persist: false });
    startAutoBackground();
  }

  function syncPageBackground() {
    const path = location.pathname;
    if (path === lastPath) return;
    lastPath = path;
    if (hasManualBackground() || autoStopped()) return;
    const country = readRegion().countryCode || "DZ";
    applyBackground(primaryScene(path, country), { persist: false });
    startAutoBackground();
  }

  function backgroundButtons() {
    return BG_ORDER.map((id) => `
      <button type="button" class="k-bg-choice" data-kh-bg="${id}" aria-label="${bgLabel(id)}">
        <span class="k-bg-swatch" data-scene="${id}" aria-hidden="true"></span>
        <span>${bgLabel(id)}</span>
      </button>`).join("");
  }

  const EMOJI_RE = /[\u{1F000}-\u{1FAFF}\u2300-\u27BF\u2B00-\u2BFF\u25A0-\u25FF\uFE0F]/gu;
  function stripDecorativeEmoji(root) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      const parent = node.parentElement;
      if (parent && parent.closest(".kh-growth-overlay, [data-keep-emoji]")) return;
      const next = node.nodeValue.replace(EMOJI_RE, "").replace(/[ \t]{2,}/g, " ");
      if (next !== node.nodeValue) node.nodeValue = next;
    });
  }

  function stripPageEmoji() {
    stripDecorativeEmoji(document.body);
  }

  function injectAccountTools() {
    if (location.pathname !== "/profile") return;
    const main = document.querySelector("main");
    if (!main) return;

    const existing = document.getElementById("khadamati-account-tools");
    if (existing) {
      if (existing.dataset.lang === lang()) return;
      existing.remove();
    }

    const copy = ui();
    const assistantCopy = {
      ar: { title: "مساعد خدماتي", sub: "اسأل عن حرفي، حجز، تسجيل، أو أي خدمة." },
      fr: { title: "Assistant Khadamati", sub: "Posez une question sur un artisan, une réservation ou l’inscription." },
      en: { title: "Khadamati assistant", sub: "Ask about a craftsman, booking, registration or any service." },
      es: { title: "Asistente Khadamati", sub: "Pregunta por un profesional, reserva, registro o servicio." },
      de: { title: "Khadamati-Assistent", sub: "Fragen Sie nach Handwerker, Buchung, Registrierung oder Service." },
      it: { title: "Assistente Khadamati", sub: "Chiedi di un artigiano, prenotazione, registrazione o servizio." },
      tr: { title: "Khadamati asistanı", sub: "Usta, rezervasyon, kayıt veya hizmet hakkında sorun." },
      pt: { title: "Assistente Khadamati", sub: "Pergunte sobre profissional, reserva, registro ou serviço." },
    }[lang()] || { title: "مساعد خدماتي", sub: "اسأل عن حرفي، حجز، تسجيل، أو أي خدمة." };
    const marketCopy = {
      ar: { shops: "الحوانيت", shopsSub: "تسوّق من حوانيت الجزائر.", cart: "سلة الطلبات", cartSub: "راجع سلعك وأكّد الطلب.", orders: "طلباتي", ordersSub: "تابع طلباتك وحالتها." },
      fr: { shops: "Boutiques", shopsSub: "Achetez dans les boutiques algériennes.", cart: "Panier", cartSub: "Vérifiez vos articles et confirmez.", orders: "Mes commandes", ordersSub: "Suivez vos commandes." },
      en: { shops: "Shops", shopsSub: "Shop from Algerian stores.", cart: "Cart", cartSub: "Review items and confirm your order.", orders: "My orders", ordersSub: "Track your orders and status." },
    }[lang()] || { shops: "الحوانيت", shopsSub: "تسوّق من حوانيت الجزائر.", cart: "سلة الطلبات", cartSub: "راجع سلعك وأكّد الطلب.", orders: "طلباتي", ordersSub: "تابع طلباتك وحالتها." };
    const section = document.createElement("section");
    section.id = "khadamati-account-tools";
    section.dataset.lang = lang();
    section.setAttribute("aria-label", copy.tools);
    section.innerHTML = `
      <h2>${copy.tools}</h2>
      <p class="k-note">${copy.note}</p>
      <div class="k-grid">
        <a class="k-card" href="/time-organizer"><strong>${copy.time}</strong><span>${copy.timeSub}</span></a>
        <a class="k-card" href="/ai-helper"><strong>${copy.ai}</strong><span>${copy.aiSub}</span></a>
        <button type="button" class="k-card k-assistant" data-kh-open-assistant><strong>${assistantCopy.title}</strong><span>${assistantCopy.sub}</span></button>
        <a class="k-card" href="/police-ai"><strong>${copy.police}</strong><span>${copy.policeSub}</span></a>
        <a class="k-card" href="/shops"><strong>${marketCopy.shops}</strong><span>${marketCopy.shopsSub}</span></a>
        <a class="k-card" href="/cart"><strong>${marketCopy.cart}</strong><span>${marketCopy.cartSub}</span></a>
        <a class="k-card" href="/my-orders"><strong>${marketCopy.orders}</strong><span>${marketCopy.ordersSub}</span></a>
      </div>
      <div class="k-voice">
        <h3>${copy.voice}</h3>
        <div class="k-row">
          <button type="button" class="k-action" data-kh-voice-replay>${copy.replay}</button>
          <button type="button" class="k-action k-stop" data-kh-voice-stop>${copy.stop}</button>
        </div>
        <p class="k-note">${copy.voiceNote}</p>
      </div>
      <div class="k-bg">
        <h3>${copy.bg}</h3>
        <p class="k-note">${copy.bgNote}</p>
        <button type="button" class="k-action k-bg-toggle" data-kh-bg-toggle>${copy.bgButton}</button>
        <div class="k-bg-panel" data-kh-bg-panel hidden>
          <div class="k-bg-grid">${backgroundButtons()}</div>
          <button type="button" class="k-action k-bg-auto" data-kh-bg-auto aria-pressed="${!autoStopped()}">${(BG_AUTO_COPY[lang()] || BG_AUTO_COPY.en)[autoStopped() ? "start" : "stop"]}</button>
          <p class="k-note" data-kh-bg-status>${(BG_AUTO_COPY[lang()] || BG_AUTO_COPY.en)[autoStopped() ? "off" : "on"]}</p>
          <button type="button" class="k-action k-reset" data-kh-bg-reset>${copy.reset}</button>
        </div>
      </div>`;

    stripDecorativeEmoji(section);
    section.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (!button) return;
      if (button.hasAttribute("data-kh-voice-replay")) {
        greeted = false;
        greetingStarted = false;
        speakGreeting(true);
      } else if (button.hasAttribute("data-kh-voice-stop")) {
        stopSpeech();
      } else if (button.hasAttribute("data-kh-open-assistant")) {
        const toggle = document.querySelector('[data-testid="button-assistant-toggle"]');
        if (toggle) toggle.click();
        else location.assign("/?assistant=1");
      } else if (button.hasAttribute("data-kh-bg-toggle")) {
        const panel = section.querySelector("[data-kh-bg-panel]");
        if (panel) panel.hidden = !panel.hidden;
      } else if (button.hasAttribute("data-kh-bg-auto")) {
        if (autoStopped()) {
          try { localStorage.removeItem(BG_MANUAL_KEY); } catch { /* storage unavailable */ }
          setAutoStopped(false);
          startAutoBackground();
        } else {
          setAutoStopped(true);
          clearInterval(autoBackgroundTimer);
          autoBackgroundTimer = null;
        }
      } else if (button.hasAttribute("data-kh-bg-reset")) {
        resetBackground();
      } else if (button.hasAttribute("data-kh-bg")) {
        applyBackground(button.getAttribute("data-kh-bg"), { persist: true });
      }
    });

    main.prepend(section);
    applyBackground(document.body.dataset.khBg || "original", { persist: false });
  }

  function injectAssistantVoiceControls() {
    const panel = document.querySelector(".assistant-panel");
    if (!panel) return;
    const existing = panel.querySelector("#khadamati-assistant-voice");
    if (existing) {
      if (existing.dataset.lang === lang()) return;
      existing.remove();
    }
    const copy = ui();
    const bar = document.createElement("div");
    bar.id = "khadamati-assistant-voice";
    bar.className = "k-assistant-voice";
    bar.dataset.lang = lang();
    bar.innerHTML = `<button type="button" data-kh-voice-replay>${copy.replay}</button><button type="button" data-kh-voice-stop>${copy.stop}</button>`;
    bar.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (!button) return;
      if (button.hasAttribute("data-kh-voice-replay")) {
        greeted = false;
        greetingStarted = false;
        speakGreeting(true);
      } else {
        stopSpeech();
      }
    });
    (panel.querySelector(".assistant-foot") || panel.querySelector(".assistant-body") || panel).appendChild(bar);
  }

  function markMobileMenu() {
    document.querySelectorAll('[class*="md:hidden"][class*="absolute"][class*="top-full"]').forEach((node) => {
      if (/احجز خدمة|اكتشف/.test(node.textContent || "")) node.classList.add("kh-mobile-menu");
    });
  }

  function removePublicAdminEntry() {
    if (location.pathname.startsWith("/admin")) return;
    document.querySelectorAll('[data-testid="tab-login-admin"], [data-testid="button-profile-admin-access"], a[href="/admin"], a[href="/admin/"]').forEach((node) => node.remove());
  }

  function refreshInjected() {
    if (refreshInjectedRunning) return;
    refreshInjectedRunning = true;
    try {
      removePublicAdminEntry();
      markMobileMenu();
      decorateBrand();
      injectAccountTools();
      injectAssistantVoiceControls();
      injectBottomNav();
      injectHomeAssistants();
      injectSignupHeading();
      syncRegionSummary();
      syncProfileBrand();
      stripPageEmoji();
      syncPageBackground();
      optimizeImages();
    } finally {
      refreshInjectedRunning = false;
    }
  }

  function scheduleRefreshInjected() {
    if (refreshInjectedTimer) return;
    refreshInjectedTimer = setTimeout(() => {
      refreshInjectedTimer = 0;
      refreshInjected();
    }, 300);
  }

  function armAccountTools() {
    refreshInjected();
    const observer = new MutationObserver(scheduleRefreshInjected);
    observer.observe(document.body, { childList: true, subtree: true });
    new MutationObserver(scheduleRefreshInjected).observe(document.documentElement, { attributes: true, attributeFilter: ["lang", "dir"] });
    window.addEventListener("popstate", scheduleRefreshInjected);
  }

  function isAiRequest(input) {
    const url = typeof input === "string" ? input : input?.url || "";
    return /\/api\/(assistant\/chat|time-organizer\/ask|police-ai\/chat)/.test(url);
  }

  function armBackgroundResponses() {
    if (typeof window.fetch !== "function" || window.__khadamatiBackgroundFetch) return;
    window.__khadamatiBackgroundFetch = true;
    const nativeFetch = window.fetch.bind(window);
    window.fetch = async function (input, init) {
      const response = await nativeFetch(input, init);
      if (isAiRequest(input) && response?.ok) {
        try {
          const data = await response.clone().json();
          if (data?.background) applyBackground(data.background, { persist: true });
        } catch { /* non-JSON response */ }
      }
      const requestUrl = typeof input === "string" ? input : input?.url || "";
      if (/\/api\/support\/chat/.test(requestUrl) && response?.ok) {
        try {
          const data = await response.clone().json();
          if (data?.background) applyBackground(data.background, { persist: true });
          if (data?.reply) speak(data.reply, { lang: data.language || lang(), interrupt: true });
        } catch { /* non-JSON response */ }
      }
      return response;
    };
  }

  window.KhadamatiShell = {
    applyBackground,
    resetBackground,
    startAutoBackground,
    stopAutoBackground,
    resumeAutoBackground,
    autoStopped,
    hasManualBackground,
    speak,
    stopSpeech,
    lang,
    bgLabel,
    bgOrder: BG_ORDER.slice(),
    bgLabels: BG_LABELS,
    bgEmoji: BG_EMOJI,
  };

  function armAiErrorGuard() {
    const errorText = /(?:المساعد\s+راهو\s+مشغول|تعذر\s+الرد|تعذر\s+الجواب|ما\s+قدرتش\s+نجيب|المساعد\s+مشغول)/;
    try {
      const synth = window.speechSynthesis;
      if (synth && typeof synth.speak === "function" && !synth.__khadamatiGuard) {
        const nativeSpeak = synth.speak.bind(synth);
        synth.speak = (utterance) => {
          if (utterance && errorText.test(String(utterance.text || ""))) return;
          return nativeSpeak(utterance);
        };
        synth.__khadamatiGuard = true;
      }
    } catch { /* speech unavailable */ }

    const clean = (root) => {
      const scope = root && root.querySelectorAll ? root : document;
      scope.querySelectorAll('[data-testid="list-ai-replies"] article, [data-kh-positive-card], [data-kh-ai-card]').forEach((card) => {
        if (errorText.test(String(card.innerText || ""))) {
          card.setAttribute("data-kh-ai-error", "1");
          card.querySelectorAll("button").forEach((button) => {
            if (/اسمع|أوقف|صوت|speak|listen/i.test(String(button.innerText || "") + " " + String(button.getAttribute("aria-label") || ""))) {
              button.remove();
            }
          });
        }
        card.style.setProperty("background-color", "rgba(15, 23, 42, .96)", "important");
        card.style.setProperty("border-color", "rgba(255, 255, 255, .18)", "important");
        card.style.setProperty("color", "#ffffff", "important");
        card.querySelectorAll("p").forEach((paragraph) => {
          paragraph.style.setProperty("color", "#ffffff", "important");
        });
        if (card.dataset.khRevealed === "1") return;
        card.dataset.khRevealed = "1";
        requestAnimationFrame(() => {
          const nav = document.getElementById("khadamati-bottom-nav");
          const navTop = nav ? nav.getBoundingClientRect().top : window.innerHeight;
          const rect = card.getBoundingClientRect();
          if (rect.bottom > navTop - 8) {
            try { card.scrollIntoView({ block: "nearest", behavior: "smooth" }); }
            catch { card.scrollIntoView(); }
          }
        });
      });
    };
    clean(document);
    try {
      const observer = new MutationObserver((items) => {
        for (const item of items) {
          for (const node of item.addedNodes) {
            if (node.nodeType === 1) clean(node);
          }
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });
    } catch { /* observer unavailable */ }
  }


  /* ------------------------- professional additions ------------------------- */
  function ensureNetworkBanner() {
    let banner = document.getElementById("kh-network-banner");
    if (banner) return banner;
    banner = document.createElement("div");
    banner.id = "kh-network-banner";
    banner.className = "kh-network-banner";
    banner.setAttribute("role", "status");
    banner.innerHTML = '<span>ما عندكش إنترنت. التطبيق يخدم بالمعطيات المحفوظة.</span><button type="button" class="kh-network-retry">إعادة المحاولة</button>';
    banner.querySelector("button")?.addEventListener("click", () => location.reload());
    document.body.append(banner);
    return banner;
  }
  function armNetworkStatus() {
    const show = () => ensureNetworkBanner().classList.add("show");
    const hide = () => ensureNetworkBanner().classList.remove("show");
    window.addEventListener("offline", show);
    window.addEventListener("online", () => {
      hide();
      const note = document.createElement("div");
      note.className = "kh-online-toast";
      note.textContent = "رجع الإنترنت ✅";
      document.body.append(note);
      setTimeout(() => note.remove(), 2600);
    });
    // navigator.onLine can be wrong in some mobile browsers; confirm with a
    // real request before showing an offline banner over the page.
    setTimeout(async () => {
      if (navigator.onLine !== false) return;
      try {
        const response = await fetch("/api/healthz", { cache: "no-store" });
        if (response.ok) hide(); else show();
      } catch { show(); }
    }, 1500);
  }

  function timeReminderSlots() {
    try {
      const list = JSON.parse(localStorage.getItem("khadamati.slots") || "[]");
      return Array.isArray(list) ? list.filter((s) => s && s.time) : [];
    } catch { return []; }
  }
  function reminderPanel() {
    if (location.pathname !== "/time-organizer") return;
    if (document.getElementById("khadamati-time-reminders")) return;
    const main = document.querySelector("main") || document.querySelector("h1")?.parentElement;
    if (!main) return;
    const panel = document.createElement("section");
    panel.id = "khadamati-time-reminders";
    panel.className = "kh-reminder-panel";
    panel.innerHTML = '<div><strong>تذكير صوتي يومي</strong><p>التطبيق يذكّرك بصوت راجل في نفس الوقت كل يوم، حتى إذا كان الشاشة مطفية (مع إذن الإشعارات).</p></div><div class="kh-reminder-actions"><button type="button" data-kh-enable-notify>🔔 تفعيل الإشعارات</button><button type="button" data-kh-test-reminder>🔊 تجربة الصوت</button></div>';
    const first = main.querySelector("h1, h2");
    if (first && first.parentElement) first.parentElement.insertBefore(panel, first.nextSibling);
    else main.prepend(panel);
    panel.querySelector("[data-kh-enable-notify]")?.addEventListener("click", async () => {
      try {
        if (!("Notification" in window)) { speak("الإشعارات غير مدعومة في هذا المتصفح، بصح التذكير الصوتي يخدم وانت فاتح التطبيق."); return; }
        const permission = await Notification.requestPermission();
        speak(permission === "granted" ? "تم تفعيل الإشعارات. راح نذكّرك في وقتك." : "ما تمش تفعيل الإشعارات. تقدر تفعّلها من إعدادات المتصفح.");
      } catch { speak("ما قدرتش نفعّل الإشعارات. التذكير الصوتي يخدم وانت فاتح التطبيق."); }
    });
    panel.querySelector("[data-kh-test-reminder]")?.addEventListener("click", () => {
      const slots = timeReminderSlots();
      speak(slots.length ? `تذكير: ${slots[0].title || "وقتك"}` : "تذكير: أضف وقتاً أولاً باش نذكّرك بيه.");
    });
  }
  function armTimeReminders() {
    reminderPanel();
    const fired = new Set();
    const check = () => {
      reminderPanel();
      const now = new Date();
      const hhmm = String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
      const day = now.toISOString().slice(0, 10);
      for (const slot of timeReminderSlots()) {
        if (slot.enabled === false) continue;
        const key = day + "|" + slot.time + "|" + (slot.title || "");
        if (slot.time !== hhmm || fired.has(key)) continue;
        fired.add(key);
        const text = "تذكير: " + (slot.title || "وقتك");
        speak(text, { force: true });
        try {
          if ("Notification" in window && Notification.permission === "granted") {
            new Notification("خدماتي · تذكير", { body: slot.title || "وقتك", icon: "/icon-192.png", tag: key });
          }
        } catch { /* notification unavailable */ }
      }
    };
    setInterval(check, 15000);
    check();
  }

  function armPwaInstall() {
    let deferred = null;
    window.addEventListener("beforeinstallprompt", (event) => {
      event.preventDefault();
      deferred = event;
      injectInstallButton();
    });
    window.addEventListener("appinstalled", () => {
      document.getElementById("kh-install-app")?.remove();
      speak("تم تثبيت خدماتي على جهازك ✅");
    });
    function injectInstallButton() {
      const tools = document.getElementById("khadamati-account-tools");
      if (!tools || document.getElementById("kh-install-app")) return;
      const button = document.createElement("button");
      button.id = "kh-install-app";
      button.type = "button";
      button.className = "kh-install-app";
      button.textContent = "📲 تثبيت خدماتي على الهاتف";
      button.addEventListener("click", async () => {
        if (!deferred) {
          speak("من قائمة المتصفح اختار «إضافة إلى الشاشة الرئيسية» باش تثبّت خدماتي.");
          return;
        }
        deferred.prompt();
        try { await deferred.userChoice; } catch { /* ignore */ }
        deferred = null;
        button.remove();
      });
      tools.append(button);
    }
    setInterval(injectInstallButton, 1800);
  }

  function armWorkerSort() {
    if (!/^\/(services|local-services)\/?$/.test(location.pathname)) return;
    let scheduled = false;
    const apply = () => {
      scheduled = false;
      const cards = Array.from(document.querySelectorAll("article.worker-card"));
      if (!cards.length) return;
      const grid = cards[0].parentElement;
      if (!grid) return;
      let bar = document.getElementById("kh-worker-sort");
      if (!bar) {
        bar = document.createElement("div");
        bar.id = "kh-worker-sort";
        bar.className = "kh-worker-sort";
        bar.innerHTML = '<label>ترتيب الحرفيين<select data-kh-sort><option value="default">الافتراضي</option><option value="price-asc">الأقل سعراً</option><option value="price-desc">الأعلى سعراً</option><option value="rating">الأعلى تقييماً</option></select></label><label>أدنى تقييم<select data-kh-rating><option value="0">الكل</option><option value="4">4 نجوم وأكثر</option><option value="4.5">4.5 وأكثر</option></select></label>';
        grid.parentElement.insertBefore(bar, grid);
        bar.querySelector("[data-kh-sort]")?.addEventListener("change", schedule);
        bar.querySelector("[data-kh-rating]")?.addEventListener("change", schedule);
      }
      const sort = bar.querySelector("[data-kh-sort]")?.value || "default";
      const minRating = Number(bar.querySelector("[data-kh-rating]")?.value || 0);
      cards.forEach((card, index) => {
        if (!card.dataset.khOrder) card.dataset.khOrder = String(index);
        const text = card.innerText || "";
        const priceMatch = text.match(/([\d.,\u0660-\u0669]+)\s*د/);
        const ratingMatch = text.match(/\b([0-5](?:[.,]\d)?)\b/);
        const priceRaw = priceMatch ? priceMatch[1].replace(/\s/g, "").replace(/\./g, "").replace(",", ".") : "";
        card.dataset.khPrice = String(priceRaw && Number.isFinite(Number(priceRaw)) ? Number(priceRaw) : 0);
        card.dataset.khRating = String(ratingMatch ? Number(ratingMatch[1].replace(",", ".")) : 0);
        card.hidden = minRating > 0 && Number(card.dataset.khRating) < minRating;
      });
      const sorted = cards.slice().sort((a, b) => {
        if (sort === "price-asc") return Number(a.dataset.khPrice) - Number(b.dataset.khPrice);
        if (sort === "price-desc") return Number(b.dataset.khPrice) - Number(a.dataset.khPrice);
        if (sort === "rating") return Number(b.dataset.khRating) - Number(a.dataset.khRating);
        return Number(a.dataset.khOrder) - Number(b.dataset.khOrder);
      });
      const current = Array.from(grid.children).filter((node) => node.matches && node.matches("article.worker-card"));
      if (sorted.every((card, index) => current[index] === card)) return;
      sorted.forEach((card) => grid.append(card));
    };
    const schedule = () => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(apply);
    };
    try { new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true }); } catch { /* ignore */ }
    apply();
    setInterval(apply, 2500);
  }

  function hideStray404() {
    document.querySelectorAll("h1").forEach((heading) => {
      if (String(heading.textContent || "").trim() === "الصفحة غير موجودة") heading.remove();
    });
  }

  function optimizeImages() {
    document.querySelectorAll("img").forEach((img) => {
      if (img.dataset.khLazy === "1") return;
      img.dataset.khLazy = "1";
      if (!img.hasAttribute("loading")) img.loading = img.closest(".brand, .topbar") ? "eager" : "lazy";
      if (!img.hasAttribute("decoding")) img.decoding = "async";
    });
  }
  function fixHomeSeo() {
    if (location.pathname !== "/") return;
    const description = "خدماتي DZ: لقا حرفي ولا حانوت قريب منك، اطلب بصوتك، شوف عروض اليوم، وسجل كمهني ولا حانوت بلاش في الجزائر والعالم";
    document.querySelectorAll('meta[name="description"]').forEach((node) => {
      if (!node.getAttribute("lang") && node.content !== description) node.content = description;
    });
    document.querySelectorAll('meta[property="og:description"], meta[name="twitter:description"]').forEach((node) => {
      if (node.content !== description) node.content = description;
    });
  }

  function fixRouteTitles() {
    fixHomeSeo();
    const map = {
      "/": "خدماتي DZ | حرفيين وحوانيت وزبائن",
      "/offers": "عروض اليوم | خدماتي DZ | حرفيين وحوانيت وزبائن",
      "/sign-up": "إنشاء حساب | خدماتي DZ | حرفيين وحوانيت وزبائن",
      "/sign-in": "تسجيل الدخول | خدماتي DZ | حرفيين وحوانيت وزبائن",
      "/shops": "الحوانيت | خدماتي DZ | حرفيين وحوانيت وزبائن",
      "/my-shop": "حانوتي | خدماتي DZ | حرفيين وحوانيت وزبائن",
      "/support": "مساعد خدماتي | خدماتي DZ | حرفيين وحوانيت وزبائن",
    };
    const nextTitle = map[location.pathname];
    if (nextTitle && document.title !== nextTitle) document.title = nextTitle;
  }

  function init() {
    try { if ("scrollRestoration" in history) history.scrollRestoration = "manual"; } catch { /* ignore */ }
    if (location.pathname === "/" && !location.hash) {
      requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo(0, 0)));
    }
    const redirects = {
      "/workers": "/services",
      "/customers": "/clients",
      "/login": "/sign-in",
      "/register": "/sign-up",
      "/account": "/profile",
    };
    if (redirects[location.pathname]) {
      location.replace(redirects[location.pathname] + location.search);
      return;
    }
    ensureDefaultRegion();
    armVoiceLoading();
    armSpeechCancelGuard();
    armGreeting();
    armAiErrorGuard();
    initBackground();
    armBackgroundResponses();
    if (new URLSearchParams(location.search).get("assistant") === "1") {
      let attempts = 0;
      const openTimer = setInterval(() => {
        const toggle = document.querySelector('[data-testid="button-assistant-toggle"]');
        attempts += 1;
        if (toggle) {
          clearInterval(openTimer);
          toggle.click();
        } else if (attempts > 30) {
          clearInterval(openTimer);
        }
      }, 250);
    }
    decorateBrand();
    armNetworkStatus();
    armTimeReminders();
    armPwaInstall();
    armWorkerSort();
    hideStray404();
    fixRouteTitles();
    new MutationObserver(() => {
      hideStray404();
      fixRouteTitles();
      optimizeImages();
    }).observe(document.body, { childList: true, subtree: true });
    const titleNode = document.querySelector("title");
    if (titleNode) {
      new MutationObserver(() => fixRouteTitles()).observe(titleNode, { childList: true, subtree: true, characterData: true });
    }
    setTimeout(fixRouteTitles, 0);
    setTimeout(fixRouteTitles, 350);
    setTimeout(fixRouteTitles, 1200);
    armAccountTools();
    injectBottomNav();
    injectHomeAssistants();
    injectSignupHeading();
    syncRegionButton();
    syncRegionSummary();
    syncProfileBrand();
    stripPageEmoji();
    setInterval(() => { syncCountryBackground(); syncRegionButton(); refreshInjected(); hideStray404(); fixRouteTitles(); reminderPanel(); }, 4000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
