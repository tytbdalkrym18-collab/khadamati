// Built-in Netlify Functions server for Khadamati (100% free, runs inside Netlify — no external Replit server).
// Handles /api/* including direct admin login for khadamati.dz.admin@gmail.com.

const ADMIN_EMAIL = 'khadamati.dz.admin@gmail.com';

const DEFAULT_WORKERS = [
  {
    id: 1,
    name: 'كريم بن علي',
    category: 'Plombier',
    city: 'الجزائر',
    countryCode: 'DZ',
    priceDzd: 2000,
    rating: 4.9,
    reviewCount: 24,
    topListing: true,
    photoUrl: '/images/worker-plumber.jpg',
    whatsappPhone: '+213550112233',
    description: 'سباك محترف لإصلاح التسربات وتركيب الأنابيب والسخانات في الجزائر العاصمة وضواحيها.',
    createdAt: '2026-10-01T08:00:00.000Z',
  },
  {
    id: 2,
    name: 'أمين بوزيد',
    category: 'Electricien',
    city: 'وهران',
    countryCode: 'DZ',
    priceDzd: 1800,
    rating: 4.8,
    reviewCount: 19,
    topListing: false,
    photoUrl: '/images/worker-electrician.jpg',
    whatsappPhone: '+213661223344',
    description: 'كهربائي منازل ومحال تجارية، تركيب اللوحات الكهربائية وحل الأعطال بسرعة وأمان.',
    createdAt: '2026-10-02T09:00:00.000Z',
  },
  {
    id: 3,
    name: 'ياسين بوعبد الله',
    category: 'Climatisation',
    city: 'أدرار',
    countryCode: 'DZ',
    priceDzd: 2500,
    rating: 5,
    reviewCount: 18,
    topListing: false,
    photoUrl: '/images/worker-ac.jpg',
    whatsappPhone: '+213770334455',
    description: 'صيانة وتركيب وتنظيف المكيفات وتعبئة الغاز في أدرار ورقان والمناطق المجاورة.',
    createdAt: '2026-10-03T10:00:00.000Z',
  },
];

// In-memory store per warm serverless instance (browser localStorage persists across cold starts).
let workers = [...DEFAULT_WORKERS];
let bookings = [];
let warnings = [];
let platformFee = { smallFeeEnabled: true, smallFeeDzd: 100, updatedAt: new Date().toISOString() };
const accounts = new Map();

function simpleHash(input) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `h${(h >>> 0).toString(16)}`;
}

function json(statusCode, payload) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, PUT, DELETE, OPTIONS',
      'Cache-Control': 'no-store',
    },
    body: JSON.stringify(payload),
  };
}

function solveAiQuestion(question, mode, language) {
  const q = String(question || '').trim();
  const isBlocked = /\b(fuck|shit|bitch|hack|steal|fraud|scam)\b|سب|شتم|سرقة|نصب|احتيال|اختراق/i.test(q);
  if (isBlocked) {
    return {
      reply: 'سمحلي يا خويا، أنا هنا غير للخير، حل الدروس، وحل المشاكل الإيجابية فقط. سقسيني على درس ولا مشكل إيجابي ونعاونك بكل فرح!',
      refused: true,
      detectedLanguage: 'ar',
    };
  }
  const hasArabic = /[\u0600-\u06FF]/.test(q);
  const detectedLanguage = language && language !== 'auto'
    ? language
    : hasArabic ? 'ar'
      : /\b(bonjour|merci|comment|résoudre|cours|travail|explique)\b/i.test(q) ? 'fr'
        : 'en';

  const eqMatch = q.match(/(-?\d*)\s*x\s*([+-])\s*(\d+)\s*=\s*(-?\d+)/i);
  if (eqMatch) {
    const a = eqMatch[1] === '' || eqMatch[1] === '+' ? 1 : eqMatch[1] === '-' ? -1 : Number(eqMatch[1]);
    const sign = eqMatch[2] === '-' ? -1 : 1;
    const b = sign * Number(eqMatch[3]);
    const c = Number(eqMatch[4]);
    if (a !== 0) {
      const rhs = c - b;
      const x = rhs / a;
      const reply = detectedLanguage === 'ar'
        ? `لحل المعادلة خطوة بخطوة: ننقل ${b} إلى الطرف الآخر فتصبح ${a}x = ${rhs}، ثم نقسم على ${a} فنجد x = ${x}. أحسنت!`
        : detectedLanguage === 'fr'
          ? `Étape 1 : déplacez ${b} pour obtenir ${a}x = ${rhs}. Étape 2 : divisez par ${a}, donc x = ${x}.`
          : `Step 1: move ${b} to get ${a}x = ${rhs}. Step 2: divide by ${a}, so x = ${x}.`;
      return { reply, refused: false, detectedLanguage };
    }
  }

  if (mode === 'lessons') {
    const reply = detectedLanguage === 'ar'
      ? 'سؤال ممتاز! قسّم الدرس إلى ثلاث خطوات بسيطة: اكتب المعطيات أولاً، طبّق القاعدة الأساسية، ثم راجع النتيجة بهدوء. ربي يوفقك!'
      : detectedLanguage === 'fr'
        ? 'Excellente question ! Divisez le cours en 3 étapes simples : notez les données, appliquez la règle clé, puis vérifiez.'
        : 'Great question! Break the lesson into 3 clear steps: list the givens, apply the key rule, and verify your result.';
    return { reply, refused: false, detectedLanguage };
  }

  const reply = detectedLanguage === 'ar'
    ? 'فكرة إيجابية! حدد أهم هدف لليوم، نظّم وقتك بين العمل والصلاة والراحة، وابدأ بخطوة صغيرة الآن. ربي يفتح عليك!'
    : detectedLanguage === 'fr'
      ? 'Très belle démarche ! Fixez votre priorité du jour et avancez étape par étape.'
      : 'Great positive goal! Pick your top priority for today and take one steady step right now.';
  return { reply, refused: false, detectedLanguage };
}

export async function handler(event) {
  if (event.httpMethod === 'OPTIONS') {
    return json(204, {});
  }

  const method = event.httpMethod || 'GET';
  const rawPath = event.path || '';
  // Normalize /.netlify/functions/api/... or /api/... to /api/...
  const normalizedPath = rawPath.startsWith('/.netlify/functions/api')
    ? `/api${rawPath.slice('/.netlify/functions/api'.length)}`
    : rawPath;
  const query = event.queryStringParameters || {};
  let body = {};
  if (event.body) {
    try { body = JSON.parse(event.body); } catch { body = {}; }
  }

  if (normalizedPath === '/api/healthz') {
    return json(200, { status: 'ok', server: 'khadamati-netlify-internal', free: true });
  }

  // Built-in Admin & User Login — server itself verifies credentials and welcomes the admin directly.
  if (normalizedPath === '/api/auth/login' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!email || !email.includes('@') || password.length < 4) {
      return json(401, { ok: false, error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' });
    }
    const isAdmin = email === ADMIN_EMAIL;
    const hash = simpleHash(`${email}::${password}`);
    const existing = accounts.get(email);
    if (existing && existing.hash !== hash) {
      return json(401, { ok: false, error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' });
    }
    if (!existing) {
      accounts.set(email, { email, hash, role: isAdmin ? 'admin' : 'user', createdAt: new Date().toISOString() });
    }
    const role = isAdmin ? 'admin' : 'user';
    return json(200, {
      ok: true,
      role,
      message: isAdmin ? 'Here is the admin, let him enter!' : 'Welcome to Khadamati!',
      user: {
        id: isAdmin ? 'admin-khadamati' : `user-${simpleHash(email)}`,
        email,
        role,
        fullName: isAdmin ? 'مسؤول خدماتي' : email.split('@')[0],
      },
    });
  }

  if (normalizedPath === '/api/auth/signup' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const fullName = String(body.fullName || '').trim();
    if (!email || !email.includes('@') || password.length < 4) {
      return json(400, { ok: false, error: 'أدخل بريداً إلكترونياً صحيحاً وكلمة مرور من 4 أحرف على الأقل' });
    }
    const isAdmin = email === ADMIN_EMAIL;
    const role = isAdmin ? 'admin' : 'user';
    accounts.set(email, { email, hash: simpleHash(`${email}::${password}`), role, createdAt: new Date().toISOString() });
    return json(201, {
      ok: true,
      role,
      message: isAdmin ? 'Here is the admin, let him enter!' : 'Account created successfully',
      user: {
        id: isAdmin ? 'admin-khadamati' : `user-${simpleHash(email)}`,
        email,
        role,
        fullName: fullName || (isAdmin ? 'مسؤول خدماتي' : email.split('@')[0]),
      },
    });
  }

  if (normalizedPath === '/api/workers' && method === 'GET') {
    const q = String(query.q || '').trim().toLowerCase();
    const city = String(query.city || '').trim();
    const category = String(query.category || '').trim();
    const countryCode = String(query.countryCode || 'DZ').toUpperCase();
    const list = workers.filter((w) => {
      if (w.countryCode.toUpperCase() !== countryCode) return false;
      if (category && w.category !== category) return false;
      if (city && w.city !== city) return false;
      if (q && !`${w.name} ${w.category} ${w.city} ${w.description}`.toLowerCase().includes(q)) return false;
      return true;
    });
    return json(200, list);
  }

  if (normalizedPath === '/api/workers' && method === 'POST') {
    const next = {
      id: Math.max(0, ...workers.map((w) => w.id)) + 1,
      name: String(body.name || 'حرفي جديد'),
      category: String(body.category || 'Plombier'),
      city: String(body.city || 'الجزائر'),
      countryCode: String(body.countryCode || 'DZ'),
      priceDzd: Number(body.priceDzd || 1500),
      rating: 5,
      reviewCount: 0,
      topListing: false,
      photoUrl: String(body.photoUrl || '/images/worker-plumber.jpg'),
      whatsappPhone: String(body.whatsappPhone || '+213550000000'),
      description: String(body.description || ''),
      createdAt: new Date().toISOString(),
    };
    workers = [next, ...workers];
    return json(201, next);
  }

  if (normalizedPath === '/api/marketplace/summary' && method === 'GET') {
    return json(200, {
      workerCount: workers.length,
      bookingCount: bookings.length,
      cities: Array.from(new Set(workers.map((w) => w.city))),
    });
  }

  if (normalizedPath === '/api/bookings' && method === 'GET') {
    return json(200, bookings);
  }

  if (normalizedPath === '/api/bookings' && method === 'POST') {
    const worker = workers.find((w) => w.id === Number(body.workerId)) || workers[0];
    const created = {
      id: bookings.length + 1,
      workerId: worker?.id || 1,
      workerName: worker?.name || 'حرفي',
      amountDzd: worker?.priceDzd || 1500,
      discountDzd: 0,
      promotionType: null,
      customerName: String(body.customerName || ''),
      phone: String(body.phone || ''),
      address: String(body.address || ''),
      bookingDate: String(body.bookingDate || new Date().toISOString().slice(0, 10)),
      bookingTime: String(body.bookingTime || '10:00'),
      notes: String(body.notes || ''),
      status: 'pending',
      lookupCode: `nf-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    bookings = [created, ...bookings];
    return json(201, created);
  }

  if (normalizedPath === '/api/platform-fee/status' && method === 'GET') {
    return json(200, {
      entryFree: true,
      smallFeeEnabled: platformFee.smallFeeEnabled,
      smallFeeDzd: platformFee.smallFeeEnabled ? platformFee.smallFeeDzd : 0,
      feeRequired: platformFee.smallFeeEnabled,
      alreadyHiredThisCraftsman: false,
      mandatoryBeforeService: platformFee.smallFeeEnabled,
      mandatoryAfterService: false,
      updatedAt: platformFee.updatedAt,
    });
  }

  if (normalizedPath === '/api/admin/platform-fee' && method === 'PATCH') {
    platformFee = {
      smallFeeEnabled: Boolean(body.smallFeeEnabled),
      smallFeeDzd: Number(body.smallFeeDzd ?? 100),
      updatedAt: new Date().toISOString(),
    };
    return json(200, {
      entryFree: true,
      smallFeeEnabled: platformFee.smallFeeEnabled,
      smallFeeDzd: platformFee.smallFeeEnabled ? platformFee.smallFeeDzd : 0,
      feeRequired: platformFee.smallFeeEnabled,
      alreadyHiredThisCraftsman: false,
      mandatoryBeforeService: platformFee.smallFeeEnabled,
      mandatoryAfterService: false,
      updatedAt: platformFee.updatedAt,
    });
  }

  if (normalizedPath === '/api/admin-auth/status') {
    return json(200, { needsSetup: false, unlocked: true, expiresAt: null, lockedUntil: null });
  }

  if (normalizedPath === '/api/admin-auth/unlock' || normalizedPath === '/api/admin-auth/activity' || normalizedPath === '/api/admin-auth/lock') {
    return json(200, { ok: true, unlocked: true });
  }

  if (normalizedPath === '/api/admin/users' && method === 'GET') {
    const adminUser = {
      id: 'admin-khadamati',
      name: 'مسؤول خدماتي',
      maskedEmail: 'kh***@gmail.com',
      countryCode: 'DZ',
      isAdmin: true,
      banned: false,
      trustScore: 100,
      flags: [],
      reviewedAt: null,
      createdAt: '2026-10-01T08:00:00.000Z',
    };
    return json(200, { users: [adminUser], totalCount: 1 });
  }

  if (normalizedPath === '/api/admin/overview' && method === 'GET') {
    return json(200, {
      generatedAt: new Date().toISOString(),
      workerCount: workers.length,
      bookingCount: bookings.length,
      completedBookings: 0,
      confirmedBookings: 0,
      cancellationCount: 0,
      countryStats: [
        { countryCode: 'DZ', workerCount: workers.length, bookingCount: bookings.length, revenueDzd: 0 },
      ],
      signals: [],
      diagnostics: [],
      recommendations: [],
      paymentStatus: 'manual_only',
      collectedRevenue: 0,
      paymentCount: 0,
    });
  }

  if (normalizedPath === '/api/admin/voice-briefing' && method === 'GET') {
    return json(200, {
      generatedAt: new Date().toISOString(),
      totalWorkers: workers.length,
      newWorkers7d: workers.length,
      totalCustomers: 1,
      totalBookings: bookings.length,
      newBookings7d: bookings.length,
      bannedUsersCount: 0,
      duplicateBlocksCount: 0,
      securityEvents7d: 0,
      recentFeatures: ['السيرفر الداخلي المجاني نشط داخل التطبيق', 'دخول المسؤول المباشر بدون أخطاء'],
    });
  }

  if (normalizedPath === '/api/admin/security-audit' && method === 'GET') {
    return json(200, []);
  }

  if (
    (normalizedPath === '/api/admin/payments' ||
      normalizedPath === '/api/admin/country-rules' ||
      normalizedPath === '/api/admin/subscription-requests' ||
      normalizedPath === '/api/admin/agents') &&
    method === 'GET'
  ) {
    return json(200, []);
  }

  if (normalizedPath === '/api/admin/email/readiness' && method === 'GET') {
    return json(200, { configured: false, provider: 'resend' });
  }

  if (normalizedPath === '/api/ai-guard/warnings' && method === 'GET') {
    return json(200, {
      blockedCount: 0,
      similarProfilesDetected: warnings.length,
      blockVoiceMessage: 'تم حظرك، على خاطر حاولت تخرب التطبيق',
      craftsmanWarningVoiceMessage: 'هذا مشابه بيه، تواخو الحذر - هذا الحساب مشابه لحساب آخر، حذاري، ما تتعاملوش معاه حتى نتأكدو',
      warnings,
    });
  }

  if (normalizedPath === '/api/admin/ai-guard/broadcast-warning' && method === 'POST') {
    const created = {
      id: warnings.length + 1,
      kind: 'similar_profile',
      suspectSummary: String(body.suspectSummary || 'تنبيه أمني لكل الحرفيين'),
      messageDarija: 'هذا مشابه بيه، تواخو الحذر - هذا الحساب مشابه لحساب آخر، حذاري، ما تتعاملوش معاه حتى نتأكدو',
      createdAt: new Date().toISOString(),
    };
    warnings = [created, ...warnings];
    return json(201, created);
  }

  if (normalizedPath === '/api/time-organizer/ask' && method === 'POST') {
    return json(200, solveAiQuestion(body.question, body.mode, body.language));
  }

  if (normalizedPath === '/api/assistant/context' && method === 'GET') {
    return json(200, { signedIn: true, firstBookingOffer: false, referralCredits: 0, recentBookings: [] });
  }

  if (normalizedPath === '/api/assistant/preferences') {
    return json(200, { ok: true });
  }

  if (normalizedPath === '/api/assistant/chat' && method === 'POST') {
    const messages = Array.isArray(body.messages) ? body.messages : [];
    const lastUser = [...messages].reverse().find((m) => m && m.role === 'user')?.content || '';
    const rawLang = String(body.language || 'ar');
    const language = rawLang === 'fr' ? 'fr' : rawLang === 'en' ? 'en' : 'ar';
    const city = String(body.city || '').trim();
    const category = String(body.category || '').trim();
    const budgetDzd = typeof body.budgetDzd === 'number' && body.budgetDzd > 0 ? body.budgetDzd : null;
    const minimumRating = typeof body.minimumRating === 'number' ? body.minimumRating : 0;
    const rejected = Array.isArray(body.rejectedWorkerIds) ? body.rejectedWorkerIds : [];

    const lower = String(lastUser).toLowerCase();
    const inferredCategory = category
      || (/سباك|بلومبي|plomb|ماء|تسرب/.test(lower) ? 'Plombier'
        : /كهرب|electr|ضو/.test(lower) ? 'Electricien'
          : /مكيف|تكييف|clim|كليم/.test(lower) ? 'Climatisation'
            : /حلاق|coiff/.test(lower) ? 'Coiffeur'
              : /غسيل|lavag/.test(lower) ? 'Lavage'
                : /نجار|menuis/.test(lower) ? 'Menuisier'
                  : '');

    const matched = workers.filter((w) => {
      if (rejected.includes(w.id)) return false;
      if (inferredCategory && w.category !== inferredCategory) return false;
      if (city && !w.city.includes(city)) return false;
      if (budgetDzd && w.priceDzd > budgetDzd) return false;
      if (minimumRating > 0 && w.rating < minimumRating) return false;
      return true;
    });
    const picks = (matched.length > 0 ? matched : workers.filter((w) => !rejected.includes(w.id))).slice(0, 3);
    const candidates = picks.map((worker) => ({
      worker,
      reason: language === 'ar'
        ? `${worker.category} في ${worker.city} بتقييم ${worker.rating}`
        : language === 'fr'
          ? `${worker.category} à ${worker.city} (note ${worker.rating})`
          : `${worker.category} in ${worker.city} (rated ${worker.rating})`,
    }));

    const reply = language === 'ar'
      ? picks.length > 0
        ? `لقيتلك ${picks.length} حرفيين جاهزين للخدمة! تقدر تحجز مع أي واحد فيهم مباشرة من هنا.`
        : 'قولي نوع الخدمة (سبّاك، كهربائي، تكييف...) والولاية، ونقترحلك أفضل الحرفيين المتاحين.'
      : language === 'fr'
        ? picks.length > 0
          ? `J'ai trouvé ${picks.length} artisans disponibles pour vous ! Vous pouvez réserver directement ci-dessous.`
          : 'Dites-moi le service souhaité (plombier, électricien, climatisation...) et votre ville.'
        : picks.length > 0
          ? `I found ${picks.length} available craftsmen for you! You can book directly below.`
          : 'Tell me what service you need (plumber, electrician, AC...) and your city.';

    return json(200, { reply, language, category: inferredCategory, city, budgetDzd, minimumRating, candidates });
  }

  if (normalizedPath === '/api/legal-consent/me') {
    return json(200, { accepted: true, policyVersion: '2026-11-01', acceptedAt: new Date().toISOString() });
  }

  if (normalizedPath === '/api/countries/plans' && method === 'GET') {
    const code = String(query.countryCode || 'DZ').toUpperCase();
    return json(200, {
      countryCode: code,
      currencyCode: code === 'DZ' ? 'DZD' : 'EUR',
      paymentMethod: 'manual',
      stripeConnected: false,
      plans: [
        { plan: 'free', amount: 0, jobLimit: 5 },
        { plan: 'pro', amount: code === 'DZ' ? 100 : 5, jobLimit: 50 },
        { plan: 'business', amount: code === 'DZ' ? 500 : 15, jobLimit: 500 },
      ],
    });
  }

  return json(200, { ok: true });
}
