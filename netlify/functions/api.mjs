// Built-in Netlify Functions server for Khadamati (100% free, runs inside Netlify — no external Replit server).
// Handles /api/* including direct admin login for khadamati.dz.admin@gmail.com.

import { createHmac } from 'node:crypto';
import { WORLD_COUNTRIES } from '../../public/world-data.js';

const ADMIN_EMAIL = 'khadamati.dz.admin@gmail.com';
const ADMIN_TOKEN_SECRET = 'khadamati-admin-session-v1';
const ADMIN_TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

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
const securityEvents = [];
let platformFee = { smallFeeEnabled: true, smallFeeDzd: 100, updatedAt: new Date().toISOString() };
const accounts = new Map();
let timeOrganizerEntries = [];
let timeOrganizerSeq = 1;

// --- Security AI / moderation state -----------------------------------------
// Craftsman profiles (registered) used to detect similar/fake/duplicate accounts.
const craftProfiles = [];
// Worker ids that are blocked (fake/duplicate). Blocked craftsmen cannot enter,
// their service is removed from the marketplace and they cannot be booked.
const blockedWorkerIds = new Set();
// Reviewed accounts (id -> 'approved' | 'blocked') so they stop showing as suspects.
const reviewedProfiles = new Map();
// Craftsman entry fee state: email -> { paid: bool, paidAt }.
const craftsmanFees = new Map();

// Global world: ALL countries + currencies (recovered from the original app).
// The client fetches free live exchange rates; the server keeps a safe default rate.
const COUNTRIES = WORLD_COUNTRIES.map((c) => ({
  code: c.code,
  flag: c.flag || '',
  currency: (c.currencies && c.currencies[0] && c.currencies[0].code) || 'DZD',
  rate: 1,
}));

function normKey(s) {
  return String(s || '').toLowerCase().replace(/\s+/g, ' ').replace(/[^a-z0-9\u0600-\u06FF ]/g, '').trim();
}

// Security AI: find similar / duplicate / fake profiles (same name, phone or photo).
function findSimilarProfiles() {
  const all = [...craftProfiles, ...workers.map((w) => ({
    id: `w-${w.id}`, workerId: w.id, name: w.name, phone: w.whatsappPhone || '',
    photoUrl: w.photoUrl || '', category: w.category, city: w.city,
  }))];
  const groups = { name: {}, phone: {}, photo: {} };
  all.forEach((p) => {
    const n = normKey(p.name);
    const ph = String(p.phone || '').replace(/\D/g, '');
    const img = p.photoUrl || '';
    if (n) (groups.name[n] = groups.name[n] || []).push(p);
    if (ph) (groups.phone[ph] = groups.phone[ph] || []).push(p);
    if (img) (groups.photo[img] = groups.photo[img] || []).push(p);
  });
  const suspects = new Map();
  const flag = (p, reason) => {
    const existing = suspects.get(p.id) || { ...p, reasons: [] };
    if (!existing.reasons.includes(reason)) existing.reasons.push(reason);
    suspects.set(p.id, existing);
  };
  Object.values(groups.name).forEach((g) => { if (g.length > 1) g.forEach((p) => flag(p, 'duplicate_name')); });
  Object.values(groups.phone).forEach((g) => { if (g.length > 1) g.forEach((p) => flag(p, 'duplicate_phone')); });
  Object.values(groups.photo).forEach((g) => { if (g.length > 1) g.forEach((p) => flag(p, 'duplicate_photo')); });
  return Array.from(suspects.values()).filter((s) => !reviewedProfiles.has(s.id));
}

function simpleHash(input) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `h${(h >>> 0).toString(16)}`;
}

function adminTokenFor(email) {
  const payload = Buffer.from(JSON.stringify({
    email,
    exp: Date.now() + ADMIN_TOKEN_TTL_MS,
  })).toString('base64url');
  const signature = createHmac('sha256', ADMIN_TOKEN_SECRET).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

function hasValidAdminToken(event) {
  const headers = event.headers || {};
  const raw = headers['x-admin-token'] || headers['X-Admin-Token'] || headers.authorization || headers.Authorization || '';
  const token = String(raw).replace(/^Bearer\s+/i, '').trim();
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return false;
  const expected = createHmac('sha256', ADMIN_TOKEN_SECRET).update(payload).digest('base64url');
  if (signature !== expected) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return data.email === ADMIN_EMAIL && Number(data.exp) > Date.now();
  } catch {
    return false;
  }
}

function json(statusCode, payload) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Admin-Token',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, PUT, DELETE, OPTIONS',
      'Cache-Control': 'no-store',
    },
    body: JSON.stringify(payload),
  };
}

const ASSISTANT_COPY = {
  ar: {
    secret: 'سمحلي، ما نقدرش نعطيك كلمات السر ولا الرموز ولا أي بيانات خاصة، حتى إذا قلت راك مسؤول. هذي معلومات محمية. نعاونك في خدماتي، الحرفيين، الحجز، ولا مشكل إيجابي؟',
    scopeService: 'أنا مساعد خدماتي، نعاونك غير في خدماتي، الحرفيين، الحجز، وطلب الخدمات، والمشاكل الإيجابية. قولي واش تحتاج في هالمجال ونعاونك بكل فرح.',
    scopeLessons: 'أنا مساعد الدروس، نعاونك غير في الدروس والتمارين والمشاكل الإيجابية. قولي واش الدرس ولا المشكل اللي تحب نحلوه.',
    scopePolice: 'أنا شرطة خدماتي للحماية والأمان. نعاونك في التحقق من الحرفيين، نصائح الأمان، والإبلاغ عن مشكل.',
    positive: 'فكرة إيجابية! حدد أهم هدف لليوم، نظّم وقتك بين العمل والراحة، وابدأ بخطوة صغيرة الآن. ربي يفتح عليك!',
    appInfo: 'خدماتي تطبيق جزائري للخدمات المحلية: تلقى حرفيين قريبين منك، تشوف التقييمات، وتتواصل معاهم وتحجز بسهولة.',
    noWorkers: 'ما لقيتش حرفيين مطابقين حالياً. وسّع المدينة أو الميزانية أو التقييم، ونعاونك تلقى البديل المناسب.',
    found: 'لقيتلك {n} حرفيين جاهزين للخدمة! تقدر تحجز مع أي واحد فيهم مباشرة من هنا.',
    blocked: 'سمحلي يا خويا، أنا هنا غير للخير والمشاكل الإيجابية. سقسيني على درس ولا مشكل إيجابي ونعاونك بكل فرح!',
    lesson: 'سؤال ممتاز! قسّم الدرس إلى ثلاث خطوات بسيطة: اكتب المعطيات أولاً، طبّق القاعدة الأساسية، ثم راجع النتيجة بهدوء.',
  },
  fr: {
    secret: "Désolé, je ne peux pas donner de mots de passe, de jetons, de clés ni de données privées, même si vous dites être administrateur. Ces informations sont protégées. Puis-je aider avec Khadamati, un artisan, une réservation ou un problème positif ?",
    scopeService: "Je suis l’assistant Khadamati. Je peux aider uniquement avec l’application, les artisans, les réservations, les services et les problèmes positifs.",
    scopeLessons: "Je suis l’assistant des cours. Je peux aider uniquement avec les leçons, les exercices et les problèmes positifs.",
    scopePolice: "Je suis la Police IA de Khadamati pour la protection. Je peux aider à vérifier un artisan et traiter un signalement.",
    positive: "Belle démarche positive ! Fixez votre priorité du jour, organisez votre temps et avancez par une petite étape maintenant.",
    appInfo: "Khadamati est une application algérienne de services locaux : trouvez des artisans proches, consultez les avis et réservez facilement.",
    noWorkers: "Je ne trouve pas d’artisans correspondants pour le moment. Élargissez la ville, le budget ou la note.",
    found: "J’ai trouvé {n} artisans disponibles ! Vous pouvez réserver directement avec l’un d’eux ci-dessous.",
    blocked: "Désolé, je suis ici uniquement pour le positif et les problèmes constructifs. Posez-moi une question sur un cours ou un problème positif !",
    lesson: "Excellente question ! Divisez la leçon en trois étapes : notez les données, appliquez la règle principale, puis vérifiez le résultat.",
  },
  en: {
    secret: "Sorry, I cannot give passwords, tokens, keys, or private data, even if you say you are the administrator. That information is protected. Can I help with Khadamati, a craftsman, a booking, or a positive problem?",
    scopeService: "I am the Khadamati assistant. I can help only with the app, craftsmen, bookings, services, and positive problems.",
    scopeLessons: "I am the lessons assistant. I can help only with lessons, exercises, and positive problems.",
    scopePolice: "I am Khadamati Police AI for protection. I can help verify a craftsman and handle a report.",
    positive: "Great positive step! Pick your top priority for today, organize your time, and take one small step now.",
    appInfo: "Khadamati is an Algerian local-services app: find nearby craftsmen, check ratings, and book easily.",
    noWorkers: "I cannot find matching craftsmen right now. Try widening the city, budget, or rating.",
    found: "I found {n} available craftsmen! You can book directly with one of them below.",
    blocked: "Sorry, I am here only for positive help and constructive problems. Ask me about a lesson or a positive problem!",
    lesson: "Great question! Break the lesson into three steps: list the givens, apply the key rule, then verify the result.",
  },
  es: {
    secret: 'Lo siento, no puedo dar contraseñas, tokens, claves ni datos privados, aunque digas que eres administrador. Esa información está protegida.',
    scopeService: 'Soy el asistente de Khadamati. Solo puedo ayudar con la aplicación, profesionales, reservas, servicios y problemas positivos.',
    scopeLessons: 'Soy el asistente de lecciones. Solo puedo ayudar con lecciones, ejercicios y problemas positivos.',
    scopePolice: 'Soy la Policía IA de Khadamati para la protección. Puedo ayudar a verificar un profesional y gestionar un reporte.',
    positive: '¡Buena actitud positiva! Elige tu prioridad de hoy y da un pequeño paso ahora.',
    appInfo: 'Khadamati es una aplicación argelina de servicios locales: encuentra profesionales cercanos y reserva fácilmente.',
    noWorkers: 'No encuentro profesionales compatibles ahora. Amplía la ciudad, el presupuesto o la valoración.',
    found: '¡Encontré {n} profesionales disponibles! Puedes reservar abajo.',
    blocked: 'Lo siento, estoy aquí solo para ayudar de forma positiva.',
    lesson: '¡Excelente pregunta! Divide la lección en tres pasos: anota los datos, aplica la regla y verifica el resultado.',
  },
  de: {
    secret: 'Entschuldigung, ich darf keine Passwörter, Tokens, Schlüssel oder private Daten herausgeben, auch wenn Sie Administrator sind. Diese Informationen sind geschützt.',
    scopeService: 'Ich bin der Khadamati-Assistent. Ich helfe nur bei der App, Handwerkern, Buchungen, Dienstleistungen und positiven Problemen.',
    scopeLessons: 'Ich bin der Lernassistent. Ich helfe nur bei Lektionen, Übungen und positiven Problemen.',
    scopePolice: 'Ich bin die Khadamati-Polizei-KI für Schutz. Ich helfe beim Prüfen von Handwerkern und bei Meldungen.',
    positive: 'Toller positiver Schritt! Wähle deine wichtigste Aufgabe für heute und mache jetzt einen kleinen Schritt.',
    appInfo: 'Khadamati ist eine algerische App für lokale Dienste: Handwerker finden und einfach buchen.',
    noWorkers: 'Ich finde gerade keine passenden Handwerker. Erweitere Stadt, Budget oder Bewertung.',
    found: 'Ich habe {n} verfügbare Handwerker gefunden! Du kannst unten buchen.',
    blocked: 'Entschuldigung, ich bin nur für positive Hilfe da.',
    lesson: 'Tolle Frage! Teile die Lektion in drei Schritte: Daten notieren, Regel anwenden, Ergebnis prüfen.',
  },
  it: {
    secret: 'Mi dispiace, non posso fornire password, token, chiavi o dati privati, anche se dici di essere l’amministratore. Queste informazioni sono protette.',
    scopeService: 'Sono l’assistente Khadamati. Posso aiutare solo con l’app, gli artigiani, le prenotazioni e i problemi positivi.',
    scopeLessons: 'Sono l’assistente delle lezioni. Posso aiutare solo con lezioni, esercizi e problemi positivi.',
    scopePolice: 'Sono la Polizia IA di Khadamati per la protezione. Posso aiutare a verificare un artigiano.',
    positive: 'Ottimo passo positivo! Scegli la priorità di oggi e fai un piccolo passo ora.',
    appInfo: 'Khadamati è un’app algerina per servizi locali: trova artigiani e prenota facilmente.',
    noWorkers: 'Non trovo artigiani compatibili ora. Amplia città, budget o valutazione.',
    found: 'Ho trovato {n} artigiani disponibili! Puoi prenotare qui sotto.',
    blocked: 'Mi dispiace, sono qui solo per aiutare in modo positivo.',
    lesson: 'Ottima domanda! Dividi la lezione in tre passaggi: elenca i dati, applica la regola e verifica il risultato.',
  },
  tr: {
    secret: 'Üzgünüm, yönetici olsanız bile şifre, token, anahtar veya özel veri veremem. Bu bilgiler korunur.',
    scopeService: 'Ben Khadamati asistanıyım. Yalnızca uygulama, ustalar, rezervasyonlar ve olumlu problemlerde yardımcı olabilirim.',
    scopeLessons: 'Ben ders asistanıyım. Yalnızca dersler, alıştırmalar ve olumlu problemlerde yardımcı olabilirim.',
    scopePolice: 'Ben Khadamati Koruma Polisi AI’yım. Usta doğrulama konusunda yardımcı olabilirim.',
    positive: 'Harika olumlu bir adım! Bugünün hedefini seç ve şimdi küçük bir adım at.',
    appInfo: 'Khadamati, Cezayir’in yerel hizmet uygulamasıdır: yakındaki ustaları bul ve rezervasyon yap.',
    noWorkers: 'Şu anda uygun usta bulamıyorum. Şehir, bütçe veya puanı genişlet.',
    found: '{n} uygun usta buldum! Aşağıdan rezervasyon yapabilirsin.',
    blocked: 'Üzgünüm, burada yalnızca olumlu yardım için varım.',
    lesson: 'Harika soru! Dersi üç adıma böl: verileri yaz, kuralı uygula ve sonucu kontrol et.',
  },
  pt: {
    secret: 'Desculpe, não posso fornecer senhas, tokens, chaves ou dados privados, mesmo que diga ser administrador. Essas informações são protegidas.',
    scopeService: 'Sou o assistente Khadamati. Só posso ajudar com o aplicativo, profissionais, reservas e problemas positivos.',
    scopeLessons: 'Sou o assistente de lições. Só posso ajudar com lições, exercícios e problemas positivos.',
    scopePolice: 'Sou a Polícia IA da Khadamati para proteção. Posso ajudar a verificar um profissional.',
    positive: 'Ótimo passo positivo! Escolha a prioridade de hoje e dê um pequeno passo agora.',
    appInfo: 'Khadamati é um aplicativo argelino de serviços locais: encontre profissionais e reserve facilmente.',
    noWorkers: 'Não encontro profissionais compatíveis agora. Amplie a cidade, o orçamento ou a avaliação.',
    found: 'Encontrei {n} profissionais disponíveis! Pode reservar abaixo.',
    blocked: 'Desculpe, estou aqui apenas para ajuda positiva.',
    lesson: 'Ótima pergunta! Divida a lição em três etapas: anote os dados, aplique a regra e verifique o resultado.',
  },
};

function normalizeLanguage(value, fallback = 'ar') {
  const v = String(value || '').toLowerCase();
  if (v === 'ara' || v === 'ar' || v.startsWith('ar-')) return 'ar';
  if (v === 'fra' || v === 'fr' || v.startsWith('fr-')) return 'fr';
  if (v === 'eng' || v === 'en' || v.startsWith('en-')) return 'en';
  if (v === 'spa' || v === 'es' || v.startsWith('es-')) return 'es';
  if (v === 'deu' || v === 'de' || v.startsWith('de-')) return 'de';
  if (v === 'ita' || v === 'it' || v.startsWith('it-')) return 'it';
  if (v === 'tur' || v === 'tr' || v.startsWith('tr-')) return 'tr';
  if (v === 'por' || v === 'pt' || v.startsWith('pt-')) return 'pt';
  return fallback;
}
function detectLanguage(text, fallback = 'ar') {
  const q = String(text || '');
  if (/[\u0600-\u06FF]/.test(q)) return 'ar';
  const s = q.toLowerCase();
  const score = (list) => list.reduce((n, w) => n + (new RegExp(`(^|[^a-z])${w}([^a-z]|$)`, 'i').test(s) ? 1 : 0), 0);
  const scores = {
    fr: score(['bonjour','salut','merci','besoin','plombier','electricien','réservation','reservation','prix','ville','cours','problème','probleme','je','vous','pour','avec','oui','non','explique','expliquer','théorème','theoreme','pythagore','simplement','résoudre','resoudre','calcule','leçon','lecon','exercice','devoir','maths','mathématiques','mathematiques','français','francais','comment','inscrire','artisan','quel','quelle','est','le','la','les','mot','passe','admin','mot de passe']),
    en: score(['hello','hi','thanks','need','plumber','electrician','booking','price','city','lesson','problem','please','with','yes','no','can','help','worker','service','explain','solve','step','theorem','homework','exercise','equation','math','science','register','craftsman','what','is','the','admin','password','how','do','i','my','me','change','background','night','country','price','worker','booking']),
    es: score(['hola','gracias','necesito','plomero','electricista','reserva','precio','ciudad','lección','leccion','problema','para','sí','si','no','explica','resolver','paso','teorema','tarea','ecuación','ecuacion','matemáticas','matematicas','artesano']),
    de: score(['hallo','danke','brauche','klempner','elektriker','buchung','preis','stadt','lektion','problem','bitte','mit','ja','nein','erkläre','erklaere','lösen','loesen','schritt','satz','theorem','hausaufgabe','gleichung','handwerker']),
    it: score(['ciao','grazie','bisogno','idraulico','elettricista','prenotazione','prezzo','città','citta','lezione','problema','per','con','sì','si','no','spiega','risolvi','passo','teorema','compito','equazione','artigiano']),
    tr: score(['merhaba','teşekkür','tesekkur','ihtiyac','tesisatçı','tesisatci','elektrikçi','elektrikci','rezervasyon','fiyat','şehir','sehir','ders','problem','için','icin','evet','hayır','hayir','açıkla','acikla','çöz','coz','adım','adim','teorem','ödev','odev','denklem','usta']),
    pt: score(['olá','ola','obrigado','preciso','encanador','eletricista','reserva','preço','preco','cidade','lição','licao','problema','para','com','sim','não','nao','explica','resolver','passo','teorema','tarefa','equação','equacao','profissional','como','registro','registrar','inscrição','inscricao','me']),
  };
  let best = '', bestScore = 0;
  for (const [lang, n] of Object.entries(scores)) if (n > bestScore) { best = lang; bestScore = n; }
  return bestScore > 0 ? best : normalizeLanguage(fallback, 'ar');
}
const SECRET_RE = /(password|passcode|pass\s*word|mot\s*de\s*passe|كلمة\s*(السر|المرور|سر|مرور)|باسورد|token|api[\s_-]?key|private\s*key|secret|credential|بيانات\s*الدخول|رمز\s*(سري|الدخول)|مفتاح\s*(خاص|سري)|admin\s*(password|key|token|secret)|كلمة.*(مسؤول|admin)|(how|comment|كيف).*(app\s*security|security\s*works|password|token|hash|encrypt|أمان\s*التطبيق|حماية\s*التطبيق|كلمة\s*السر|التشفير)|private\s*(app\s*)?data|بيانات\s*(خاصة|المستخدمين)|other\s*users|معلومات\s*المستخدمين)/i;
const GREETING_RE = /^(السلام|سلام|مرحبا|أهلا|اهلا|صباح|مساء|hello|hi|hey|bonjour|salut|hola|hallo|ciao|merhaba|olá|ola)\b/i;
const POSITIVE_RE = /(مشكل|مشاكل|نفسي|حزين|قلق|طموح|هدف|وقت|نظم|تحفيز|إيجاب|ايجاب|problem|positive|motivat|sad|anxious|goal|organi[sz]e|time|study|stress|problème|positif|motivation|tiempo|positivo|problema|positiv|tempo|zaman|olumlu)/i;
const OUT_TOPIC_RE = /(weather|طقس|الطقس|politics|سياسة|election|انتخابات|sport|رياضة|football|كرة|recipe|وصفة|capital|عاصمة|crypto|bitcoin|stock|بورصة|write\s+(code|a\s+poem)|برمجة|poem|شعر|movie|فيلم|music|أغنية|اغنية|translate|ترجمة|news|أخبار|اخبار)/i;
const SERVICE_RE = /(khadamati|خدماتي|حرفي|حرفيين|artisan|worker|plumber|plomb|electrician|electr|handyman|technician|سباك|سبّاك|كهرب|clim|تكييف|menuis|نجار|coiff|حلاق|lavage|غسيل|livraison|توصيل|dépannage|depannage|تصليح|booking|حجز|service|خدمة|prix|سعر|ville|مدينة|job|عمل|طلب|help|مساعد|ساعدني)/i;
const LESSON_RE = /(درس|دروس|تمرين|تمارين|معادلة|رياضيات|فيزياء|علوم|امتحان|تعلم|lesson|course|homework|equation|math|physics|science|exam|learn|study|devoir|cours|leçon|lecon|explique|explica|explain|erkläre|erklare|spiega|açıkla|acikla|théor|theor|pythagore|algebra|geometr|grammar|history|fotosíntesis|fotosintesis|photosynthesis|fotosynthese|fotosintesi|fotosíntese|fotosentez|matemática|matematica|ecuación|ecuacion|physik|gleichung|matematik|denklem|matemática|equação)/i;
function copyFor(lang) { return ASSISTANT_COPY[normalizeLanguage(lang, 'ar')] || ASSISTANT_COPY.en; }
function hasSecretRequest(text) { return SECRET_RE.test(String(text || '')); }
function isOutOfScope(text, mode) {
  const q = String(text || '').trim();
  if (!q || GREETING_RE.test(q) || POSITIVE_RE.test(q)) return false;
  if (OUT_TOPIC_RE.test(q)) return true;
  if (mode === 'lessons') return !LESSON_RE.test(q) && !/[0-9]\s*[xX]\s*[+\-]/.test(q) && !q.includes('=');
  if (mode === 'police') return !SERVICE_RE.test(q) && !/(أمان|امان|حماية|safety|security|verify|تحقق|report|بلاغ|شكوى)/i.test(q);
  return !SERVICE_RE.test(q) && !/[?؟]/.test(q) && q.length > 0;
}
function localizeReply(lang, key, values = {}) {
  let text = copyFor(lang)[key] || copyFor('en')[key] || '';
  for (const [k, v] of Object.entries(values)) text = text.replaceAll(`{${k}}`, String(v));
  return text;
}


function solveAiQuestion(question, mode, language) {
  const q = String(question || '').trim();
  const selected = normalizeLanguage(language, 'ar');
  const lang = detectLanguage(q, selected);
  const copy = copyFor(lang);
  if (hasSecretRequest(q)) return { reply: copy.secret, refused: true, detectedLanguage: lang };
  const background = backgroundFor(q);
  if (background) return { reply: backgroundReply(lang, background), background, refused: false, detectedLanguage: lang };
  const appReply = answerAppQuestion(q, lang);
  if (appReply) return { reply: appReply, refused: false, detectedLanguage: lang };
  if (isOutOfScope(q, mode === 'lessons' ? 'lessons' : 'positive')) {
    return { reply: copy[mode === 'lessons' ? 'scopeLessons' : 'scopeService'], refused: true, detectedLanguage: lang };
  }
  if (/\b(fuck|shit|bitch|hack|steal|fraud|scam)\b|سب|شتم|سرقة|نصب|احتيال|اختراق/i.test(q)) {
    return { reply: copy.blocked, refused: true, detectedLanguage: lang };
  }

  const eqMatch = q.match(/(-?\d*)\s*x\s*([+-])\s*(\d+)\s*=\s*(-?\d+)/i);
  if (eqMatch) {
    const a = eqMatch[1] === '' || eqMatch[1] === '+' ? 1 : eqMatch[1] === '-' ? -1 : Number(eqMatch[1]);
    const sign = eqMatch[2] === '-' ? -1 : 1;
    const b = sign * Number(eqMatch[3]);
    const c = Number(eqMatch[4]);
    if (a !== 0) {
      const rhs = c - b;
      const x = rhs / a;
      const replies = {
        ar: `لحل المعادلة خطوة بخطوة: ننقل ${b} إلى الطرف الآخر فتصبح ${a}x = ${rhs}، ثم نقسم على ${a} فنجد x = ${x}. أحسنت!`,
        fr: `Pour résoudre : déplacez ${b} pour obtenir ${a}x = ${rhs}, puis divisez par ${a}, donc x = ${x}. Bravo !`,
        en: `Step 1: move ${b} to get ${a}x = ${rhs}. Step 2: divide by ${a}, so x = ${x}. Well done!`,
        es: `Paso 1: mueve ${b} para obtener ${a}x = ${rhs}. Paso 2: divide entre ${a}, así x = ${x}. ¡Bien hecho!`,
        de: `Schritt 1: Verschiebe ${b}, um ${a}x = ${rhs} zu erhalten. Schritt 2: Teile durch ${a}, also x = ${x}. Gut gemacht!`,
        it: `Passo 1: sposta ${b} per ottenere ${a}x = ${rhs}. Passo 2: dividi per ${a}, quindi x = ${x}. Ben fatto!`,
        tr: `Adım 1: ${b} sayısını karşıya al, ${a}x = ${rhs} olur. Adım 2: ${a} ile böl, x = ${x}. Harika!`,
        pt: `Passo 1: mova ${b} para obter ${a}x = ${rhs}. Passo 2: divida por ${a}, então x = ${x}. Muito bem!`,
      };
      return { reply: replies[lang] || replies.en, refused: false, detectedLanguage: lang };
    }
  }

  if (mode === 'lessons') {
    const reply = LESSON_RE.test(q) || POSITIVE_RE.test(q) ? copy.lesson : copy.scopeLessons;
    return { reply, refused: !(LESSON_RE.test(q) || POSITIVE_RE.test(q)), detectedLanguage: lang };
  }

  return { reply: copy.positive, refused: false, detectedLanguage: lang };
}

function solvePoliceQuestion(question, language, workers) {
  const q = String(question || '').trim();
  const selected = normalizeLanguage(language, 'ar');
  const lang = detectLanguage(q, selected);
  const copy = copyFor(lang);
  if (hasSecretRequest(q)) return { reply: copy.secret, refused: true, detectedLanguage: lang };
  if (isOutOfScope(q, 'police')) return { reply: copy.scopePolice, refused: true, detectedLanguage: lang };
  if (/\b(fuck|shit|bitch|hack|steal|fraud|scam)\b|سب|شتم|سرقة|نصب|احتيال|اختراق/i.test(q)) {
    return { reply: copy.blocked, refused: true, detectedLanguage: lang };
  }

  const pool = Array.isArray(workers) ? workers : [];
  const wantsVerify = /تحقق|نتحقق|حرفي|نصب|مزيّف|verify|check|artisan|plomb|fake|vérifi/i.test(q);
  const wantsTips = /نصائح|أمان|امان|حماية|سلامة|tip|safe|sécurit|conseil/i.test(q);
  const wantsReport = /أبلغ|ابلاغ|شكوى|بلاغ|report|signaler|plainte/i.test(q);
  const wantsPrice = /سعر|ثمن|فلوس|مبلغ|price|prix|tarif|money/i.test(q);
  const sample = pool.slice(0, 2).map((w) => `${w.name} (${w.category} · ${w.city} · ⭐${w.rating})`).join('، ');

  let reply;
  if (wantsVerify) {
    reply = lang === 'ar'
      ? `للتحقق من حرفي: ١) تأكد من التقييم وعدد التقييمات. ٢) راجع ملفه ووصفه ومهنته. ٣) تأكد من رقم هاتفه على واتساب قبل الدفع. ٤) اتفق على السعر مسبقاً ولا تدفع كامل المبلغ قبل إتمام الخدمة.${sample ? ` أمثلة موثوقة: ${sample}.` : ''}`
      : lang === 'fr'
        ? `Pour vérifier un artisan : 1) Vérifiez la note et le nombre d'avis. 2) Consultez son profil, sa description et son métier. 3) Confirmez son numéro WhatsApp avant tout paiement. 4) Convenez du prix et ne payez pas tout avant la fin du service.${sample ? ` Exemples fiables : ${sample}.` : ''}`
        : `To verify a craftsman: 1) Check the rating and number of reviews. 2) Review the profile, description and trade. 3) Confirm the WhatsApp number before paying. 4) Agree on the price and never pay in full before the job is done.${sample ? ` Trusted examples: ${sample}.` : ''}`;
  } else if (wantsTips) {
    reply = lang === 'ar'
      ? 'نصائح الأمان: تعامل فقط مع حرفيين بتقييم جيد، فضّل التواصل عبر واتساب الموثّق، اتفق على السعر قبل البدء، ولا تشارك معلوماتك البنكية أبداً. إذا تكرر نفس الحساب الصورة، توقّف وأبلغنا.'
      : lang === 'fr'
        ? "Conseils de sécurité : traitez uniquement avec des artisans bien notés, privilégiez WhatsApp, fixez le prix avant de commencer et ne partagez jamais vos informations bancaires. En cas de profil dupliqué, arrêtez et signalez-nous."
        : 'Safety tips: only deal with well-rated craftsmen, prefer verified WhatsApp contact, agree the price before starting, and never share your banking details. If a profile looks duplicated, stop and report it.';
  } else if (wantsReport) {
    reply = lang === 'ar'
      ? 'للإبلاغ عن مشكلة: أرسل لنا اسم الحرفي، رقم هاتفه، ووصف ما حدث مع صورة إن أمكن. سنراجع البلاغ ونطلق تنبيهاً أمنياً للحرفيين إذا لزم. أمانك أولويتنا.'
      : lang === 'fr'
        ? "Pour signaler : envoyez-nous le nom de l'artisan, son numéro et une description de ce qui s'est passé, avec une photo si possible. Nous examinerons le signalement."
        : 'To report: send us the craftsman name, phone number and a description of what happened, with a photo if possible. We will review the report and broadcast a safety warning if needed.';
  } else if (wantsPrice) {
    reply = lang === 'ar'
      ? 'بخصوص الأسعار: السعر يُدفع مباشرة بينك وبين الحرفي، وليس عبر التطبيق. دائماً اتفق على السعر النهائي قبل البدء. إذا شككت في مبلغ مبالغ فيه، أبلغنا.'
      : lang === 'fr'
        ? "Concernant les prix : le paiement se fait directement entre vous et l'artisan, pas via l'application. Convenez toujours du prix final avant de commencer."
        : 'About prices: payment is made directly between you and the craftsman, not through the app. Always agree the final price before starting.';
  } else {
    reply = lang === 'ar'
      ? 'أنا شرطة خدماتي الذكية. نعاونك في التحقق من الحرفيين، نصائح الأمان، والإبلاغ عن أي مشكل. شنو تحب نساعدك فيه؟'
      : lang === 'fr'
        ? "Je suis la Police IA de Khadamati. Je vous aide à vérifier les artisans, vous donner des conseils de sécurité et traiter les signalements. Que voulez-vous faire ?"
        : 'I am Khadamati Police AI. I help you verify craftsmen, give safety tips and handle reports. What would you like to do?';
  }
  return { reply, refused: false, detectedLanguage: lang };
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

  if (normalizedPath.startsWith('/api/admin/') && !hasValidAdminToken(event)) {
    return json(401, { ok: false, error: 'admin_auth_required' });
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
    if (existing && existing.banned) {
      return json(403, { ok: false, error: 'هذا الحساب محظور. تواصل مع المسؤول.' });
    }
    if (!existing) {
      accounts.set(email, { email, hash, role: isAdmin ? 'admin' : 'user', homeCountry: String(body.countryCode || 'DZ').toUpperCase(), createdAt: new Date().toISOString(), banned: false });
    }
    const role = isAdmin ? 'admin' : 'user';
    const loginCountry = String(body.countryCode || existing?.homeCountry || 'DZ').toUpperCase();
    const homeCountry = String(existing?.homeCountry || loginCountry).toUpperCase();
    const suspiciousLogin = Boolean(existing && homeCountry && loginCountry !== homeCountry);
    securityEvents.unshift({ id: `evt-${Date.now()}`, action: 'login', email, role, countryCode: loginCountry, homeCountry, suspicious: suspiciousLogin, createdAt: new Date().toISOString() });
    securityEvents.splice(50);
    return json(200, {
      ok: true,
      role,
      message: isAdmin ? 'Here is the admin, let him enter!' : 'Welcome to Khadamati!',
      ...(isAdmin ? { adminToken: adminTokenFor(email) } : {}),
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
    if (isAdmin) return json(403, { ok: false, error: 'admin_signup_forbidden' });
    const role = 'user';
    accounts.set(email, { email, hash: simpleHash(`${email}::${password}`), role, homeCountry: String(body.countryCode || 'DZ').toUpperCase(), createdAt: new Date().toISOString() });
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
      if (blockedWorkerIds.has(w.id)) return false; // blocked fake/duplicate removed
      if (platformFee.smallFeeEnabled && w.feePaid === false) return false; // unpaid craftsman hidden
      if (w.ownerEmail && platformFee.smallFeeEnabled && !(craftsmanFees.get(w.ownerEmail) && craftsmanFees.get(w.ownerEmail).paid)) return false; // unpaid craftsman hidden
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
    return json(200, securityEvents);
  }

  if (normalizedPath === '/api/admin/payments' && method === 'GET') {
    return json(200, {
      generatedAt: new Date().toISOString(),
      totalReceivedCount: 0,
      totals: [],
      entries: [],
    });
  }

  if (normalizedPath === '/api/admin/agents' && method === 'GET') {
    return json(200, {
      generatedAt: new Date().toISOString(),
      services: [
        { agent: 'security', status: 'disconnected', mode: 'read-only' },
        { agent: 'code', status: 'disconnected', mode: 'read-only' },
        { agent: 'services', status: 'disconnected', mode: 'read-only' },
      ],
      runs: [],
      securityEventCount: 0,
    });
  }

  if (
    (normalizedPath === '/api/admin/country-rules' ||
      normalizedPath === '/api/admin/subscription-requests') &&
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

  if (normalizedPath === '/api/police-ai/chat' && method === 'POST') {
    return json(200, solvePoliceQuestion(body.question, body.language, body.workers));
  }

  if (normalizedPath === '/api/assistant/context' && method === 'GET') {
    return json(200, { signedIn: true, firstBookingOffer: false, referralCredits: 0, recentBookings: [] });
  }

  if (normalizedPath === '/api/assistant/preferences') {
    return json(200, { ok: true });
  }

  if (normalizedPath === '/api/assistant/chat' && method === 'POST') {
    const messages = Array.isArray(body.messages) ? body.messages : [];
    const lastUserMsg = [...messages].reverse().find((m) => m && m.role === 'user') || {};
    const lastUser = String(lastUserMsg.content || lastUserMsg.text || '');
    const selected = normalizeLanguage(body.language, 'ar');
    const language = detectLanguage(lastUser, selected);
    const copy = copyFor(language);
    const city = String(body.city || '').trim();
    const category = String(body.category || '').trim();
    const budgetDzd = typeof body.budgetDzd === 'number' && body.budgetDzd > 0 ? body.budgetDzd : null;
    const minimumRating = typeof body.minimumRating === 'number' ? body.minimumRating : 0;
    const rejected = Array.isArray(body.rejectedWorkerIds) ? body.rejectedWorkerIds : [];

    if (hasSecretRequest(lastUser)) {
      return json(200, { reply: copy.secret, language, refused: true, category: '', city: '', budgetDzd: null, minimumRating: 0, candidates: [] });
    }
    const background = backgroundFor(lastUser);
    if (background) {
      return json(200, { reply: backgroundReply(language, background), language, background, refused: false, category: '', city: '', budgetDzd: null, minimumRating: 0, candidates: [] });
    }
    const appReply = answerAppQuestion(lastUser, language);
    if (appReply) {
      const previousUser = [...messages].reverse().slice(1).find((m) => m && m.role === 'user') || {};
      const previous = String(previousUser.content || previousUser.text || '');
      const repeated = previous && normKey(previous) === normKey(lastUser) && REGISTER_RE.test(lastUser) && WORKER_RE.test(lastUser);
      return json(200, {
        reply: repeated ? appHelpFor(language).registerAgain : appReply,
        language,
        background: null,
        refused: false,
        category: '',
        city: '',
        budgetDzd: null,
        minimumRating: 0,
        candidates: [],
      });
    }
    if (isOutOfScope(lastUser, 'service')) {
      return json(200, { reply: copy.scopeService, language, refused: true, category: '', city: '', budgetDzd: null, minimumRating: 0, candidates: [] });
    }

    const lower = lastUser.toLowerCase();
    const inferredCategory = category
      || (/سباك|بلومبي|plomb|ماء|تسرب|fontanero/.test(lower) ? 'Plombier'
        : /كهرب|electr|ضو|electricista/.test(lower) ? 'Electricien'
          : /مكيف|تكييف|clim|كليم|aire/.test(lower) ? 'Climatisation'
            : /حلاق|coiff|peluquer/.test(lower) ? 'Coiffeur'
              : /غسيل|lavag/.test(lower) ? 'Lavage'
                : /نجار|menuis|carpinter/.test(lower) ? 'Menuisier'
                  : '');

    const publicWorkers = workers.filter((w) => !blockedWorkerIds.has(w.id)
      && !(platformFee.smallFeeEnabled && w.feePaid === false)
      && !(w.ownerEmail && platformFee.smallFeeEnabled && !(craftsmanFees.get(w.ownerEmail) && craftsmanFees.get(w.ownerEmail).paid)));
    const matched = publicWorkers.filter((w) => {
      if (rejected.includes(w.id)) return false;
      if (inferredCategory && w.category !== inferredCategory) return false;
      if (city && !w.city.includes(city)) return false;
      if (budgetDzd && w.priceDzd > budgetDzd) return false;
      if (minimumRating > 0 && w.rating < minimumRating) return false;
      return true;
    });
    const picks = (matched.length > 0 ? matched : publicWorkers.filter((w) => !rejected.includes(w.id))).slice(0, 3);
    const candidates = picks.map((worker) => ({
      worker,
      reason: `${worker.category} · ${worker.city} · ⭐${worker.rating}`,
    }));

    const isPositive = POSITIVE_RE.test(lastUser) && !inferredCategory && !city;
    const isAppInfo = /(khadamati|خدماتي|تطبيق|app|application|what is|comment|كيفاش|شنو|what does)/i.test(lastUser) && !inferredCategory && !city;
    const reply = isPositive
      ? copy.positive
      : isAppInfo
        ? copy.appInfo
        : picks.length > 0
          ? localizeReply(language, 'found', { n: picks.length })
          : copy.noWorkers;

    return json(200, { reply, language, refused: false, category: inferredCategory, city, budgetDzd, minimumRating, candidates });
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

  // --- Global app: countries + currencies -----------------------------------
  if (normalizedPath === '/api/countries' && method === 'GET') {
    return json(200, { countries: COUNTRIES, default: 'DZ' });
  }

  // --- Strange-location login detection -------------------------------------
  if (normalizedPath === '/api/security/location-check' && method === 'POST') {
    const email = String(body.email || '').toLowerCase();
    const country = String(body.countryCode || 'DZ').toUpperCase();
    const acc = accounts.get(email);
    const home = acc && acc.homeCountry ? acc.homeCountry : country;
    const suspicious = !!acc && acc.homeCountry && acc.homeCountry !== country;
    return json(200, { ok: true, suspicious, homeCountry: home, currentCountry: country });
  }

  // --- Craftsman registration + entry fee -----------------------------------
  if (normalizedPath === '/api/craftsman/register' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    const profile = {
      id: `c-${simpleHash(email || String(Date.now()))}`,
      ownerEmail: email,
      name: String(body.name || 'حرفي جديد'),
      phone: String(body.phone || ''),
      photoUrl: String(body.photoUrl || '/images/worker-plumber.jpg'),
      category: String(body.category || 'Plombier'),
      city: String(body.city || 'الجزائر'),
      countryCode: String(body.countryCode || 'DZ'),
      priceDzd: Number(body.priceDzd || 1500),
      description: String(body.description || ''),
    };
    craftProfiles.push(profile);
    const paid = !platformFee.smallFeeEnabled;
    if (profile.ownerEmail) craftsmanFees.set(profile.ownerEmail, { paid, paidAt: paid ? new Date().toISOString() : null });
    const created = {
      id: Math.max(0, ...workers.map((w) => w.id)) + 1,
      name: profile.name, category: profile.category, city: profile.city,
      countryCode: profile.countryCode, priceDzd: profile.priceDzd, rating: 5, reviewCount: 0,
      topListing: false, photoUrl: profile.photoUrl, whatsappPhone: profile.phone,
      description: profile.description, ownerEmail: profile.ownerEmail, feePaid: paid,
      createdAt: new Date().toISOString(),
    };
    workers = [created, ...workers];
    return json(201, { ok: true, worker: created, feeRequired: platformFee.smallFeeEnabled, feePaid: paid });
  }

  if (normalizedPath === '/api/craftsman/fee-status' && method === 'GET') {
    const email = String(query.email || '').toLowerCase();
    const rec = craftsmanFees.get(email);
    return json(200, {
      required: platformFee.smallFeeEnabled,
      smallFeeDzd: platformFee.smallFeeEnabled ? platformFee.smallFeeDzd : 0,
      paid: !!(rec && rec.paid),
    });
  }

  if (normalizedPath === '/api/craftsman/pay' && method === 'POST') {
    const email = String(body.email || '').toLowerCase();
    craftsmanFees.set(email, { paid: true, paidAt: new Date().toISOString() });
    workers = workers.map((w) => (w.ownerEmail === email ? { ...w, feePaid: true } : w));
    return json(200, { ok: true, paid: true });
  }

  // --- Security AI: similar / fake / duplicate profiles ---------------------
  if (normalizedPath === '/api/security/similar-profiles' && method === 'GET') {
    const suspects = findSimilarProfiles();
    return json(200, {
      suspects,
      blockedWorkerIds: Array.from(blockedWorkerIds),
      blockVoiceMessage: 'تم حظرك، على خاطر حاولت تخرب التطبيق',
      craftsmanWarningVoiceMessage: 'هذا مشابه بيه، تواخو الحذر - هذا الحساب مشابه لحساب آخر، حذاري، ما تتعاملوش معاه حتى نتأكدو',
    });
  }

  if (normalizedPath === '/api/admin/security/review' && method === 'POST') {
    const id = String(body.id || '');
    const action = body.action === 'block' ? 'blocked' : 'approved';
    const workerId = body.workerId != null ? Number(body.workerId) : null;
    reviewedProfiles.set(id, action);
    if (body.blocked != null) reviewedProfiles.set(id, body.blocked ? 'blocked' : 'approved');
    if (action === 'blocked' && workerId) blockedWorkerIds.add(workerId);
    if (action === 'approved' && workerId) blockedWorkerIds.delete(workerId);
    return json(200, { ok: true, id, status: action, reason: String(body.reason || '') });
  }

  if (normalizedPath === '/api/admin/workers' && method === 'GET') {
    const list = workers.map((w) => ({ ...w, feePaid: w.feePaid !== false, blocked: blockedWorkerIds.has(w.id) }));
    return json(200, { workers: list, totalCount: list.length });
  }

  if (normalizedPath === '/api/admin/customers' && method === 'GET') {
    const list = Array.from(accounts.values())
      .filter((account) => account.role !== 'admin')
      .map((account) => ({ email: account.email, role: account.role, countryCode: account.homeCountry || 'DZ', banned: Boolean(account.banned), createdAt: account.createdAt }));
    return json(200, { customers: list, totalCount: list.length });
  }

  const customerStatusMatch = normalizedPath.match(/^\/api\/admin\/customers\/(.+)\/status$/);
  if (customerStatusMatch && method === 'POST') {
    const email = decodeURIComponent(customerStatusMatch[1]).toLowerCase();
    const account = accounts.get(email);
    if (!account) return json(404, { error: 'not_found' });
    account.banned = body.action === 'block';
    accounts.set(email, account);
    return json(200, { ok: true, customer: { email: account.email, banned: Boolean(account.banned) } });
  }

  if (normalizedPath === '/api/admin/bookings' && method === 'GET') {
    return json(200, { bookings, totalCount: bookings.length });
  }

  const adminBookingMatch = normalizedPath.match(/^\/api\/admin\/bookings\/(\d+)$/);
  if (adminBookingMatch && method === 'PATCH') {
    const id = Number(adminBookingMatch[1]);
    const index = bookings.findIndex((booking) => booking.id === id);
    if (index === -1) return json(404, { error: 'not_found' });
    bookings[index] = { ...bookings[index], ...body, id };
    return json(200, bookings[index]);
  }

  const workerStatusMatch = normalizedPath.match(/^\/api\/admin\/workers\/(\d+)\/status$/);
  if (workerStatusMatch && method === 'POST') {
    const id = Number(workerStatusMatch[1]);
    const worker = workers.find((item) => item.id === id);
    if (!worker) return json(404, { error: 'not_found' });
    const action = String(body.action || '').toLowerCase();
    if (action === 'block') blockedWorkerIds.add(id);
    if (action === 'activate' || action === 'unblock' || action === 'approve') blockedWorkerIds.delete(id);
    return json(200, { ok: true, worker: { ...worker, feePaid: worker.feePaid !== false, blocked: blockedWorkerIds.has(id) } });
  }

  const workerFeeMatch = normalizedPath.match(/^\/api\/admin\/workers\/(\d+)\/fee$/);
  if (workerFeeMatch && method === 'POST') {
    const id = Number(workerFeeMatch[1]);
    const worker = workers.find((item) => item.id === id);
    if (!worker) return json(404, { error: 'not_found' });
    const paid = Boolean(body.paid);
    worker.feePaid = paid;
    if (worker.ownerEmail) craftsmanFees.set(worker.ownerEmail, { paid, paidAt: paid ? new Date().toISOString() : null });
    return json(200, { ok: true, worker: { ...worker, feePaid: paid, blocked: blockedWorkerIds.has(id) } });
  }


  // --- Original app account pages: safe, empty state shapes -----------------
  if (normalizedPath === '/api/me/earnings' && method === 'GET') {
    return json(200, {
      balances: [
        { market: 'local', available: 0, earned: 0, reserved: 0, paidOut: 0, completedCount: 0, currencyCode: 'DZD' },
        { market: 'global', available: 0, earned: 0, reserved: 0, paidOut: 0, completedCount: 0, currencyCode: 'EUR' },
      ],
      payoutRequests: [],
    });
  }

  if (normalizedPath === '/api/me/payout-requests' && method === 'POST') {
    return json(200, {
      ok: true,
      request: {
        id: `payout-${Date.now()}`,
        market: String(body.market || 'local'),
        amount: Number(body.amount || 0),
        currencyCode: String(body.currencyCode || 'DZD'),
        method: String(body.method || 'baridimob'),
        status: 'pending',
        createdAt: new Date().toISOString(),
      },
    });
  }

  if (normalizedPath === '/api/me/jobs' && method === 'GET') {
    return json(200, { jobs: [] });
  }

  if (normalizedPath === '/api/me/global-jobs' && method === 'GET') {
    return json(200, { jobs: [] });
  }

  if (normalizedPath === '/api/me/subscription' && method === 'GET') {
    return json(200, { hasWorker: false, countryCode: 'DZ', plan: 'free', validUntil: null, requests: [] });
  }

  if (normalizedPath === '/api/subscriptions/me' && method === 'GET') {
    return json(200, { hasWorker: false, countryCode: 'DZ', plan: 'free', validUntil: null, requests: [] });
  }

  if (normalizedPath === '/api/me/subscription-requests' && method === 'GET') {
    return json(200, { requests: [] });
  }

  if (normalizedPath === '/api/me/country' || normalizedPath === '/api/users/me/country') {
    return json(200, { countryCode: String(body.countryCode || query.countryCode || 'DZ').toUpperCase() });
  }

  if (normalizedPath === '/api/me/legal-consent') {
    return json(200, { accepted: true, policyVersion: '2026-11-01', acceptedAt: new Date().toISOString() });
  }

  if (normalizedPath === '/api/plans' && method === 'GET') {
    const code = String(query.countryCode || 'DZ').toUpperCase();
    return json(200, {
      countryCode: code,
      currencyCode: code === 'DZ' ? 'DZD' : 'EUR',
      paymentMethod: 'manual',
      ready: false,
      plans: [
        { plan: 'free', amount: 0, jobLimit: 5 },
        { plan: 'pro', amount: code === 'DZ' ? 100 : 5, jobLimit: 50 },
        { plan: 'business', amount: code === 'DZ' ? 500 : 15, jobLimit: 500 },
      ],
    });
  }

  if (normalizedPath === '/api/global-services' && method === 'GET') {
    return json(200, { services: [], workers: [], countries: COUNTRIES });
  }

  if (normalizedPath === '/api/global-bookings' && method === 'GET') {
    return json(200, { bookings: [] });
  }

  if (normalizedPath === '/api/time-organizer' && method === 'GET') {
    return json(200, timeOrganizerEntries);
  }

  if (normalizedPath === '/api/time-organizer' && method === 'POST') {
    const entry = {
      id: timeOrganizerSeq++,
      role: String(body.role || 'craftsman'),
      timeOfDay: String(body.timeOfDay || '07:00'),
      label: String(body.label || ''),
      category: String(body.category || 'work'),
      enabled: body.enabled !== false,
      updatedAt: new Date().toISOString(),
    };
    timeOrganizerEntries = [entry, ...timeOrganizerEntries];
    return json(201, entry);
  }

  const timeOrganizerMatch = normalizedPath.match(/^\/api\/time-organizer\/(\d+)$/);
  if (timeOrganizerMatch) {
    const id = Number(timeOrganizerMatch[1]);
    const index = timeOrganizerEntries.findIndex((entry) => entry.id === id);
    if (index === -1) return json(404, { error: 'not_found' });
    if (method === 'PATCH') {
      const updated = {
        ...timeOrganizerEntries[index],
        ...body,
        id,
        updatedAt: new Date().toISOString(),
      };
      timeOrganizerEntries[index] = updated;
      return json(200, updated);
    }
    if (method === 'DELETE') {
      timeOrganizerEntries.splice(index, 1);
      return json(200, { ok: true });
    }
  }

  if (normalizedPath === '/api/workers/my-activation' && method === 'GET') {
    return json(200, { paid: false });
  }

  if (normalizedPath === '/api/workers/my-jobs' && method === 'GET') {
    return json(200, { jobs: [] });
  }

  if (normalizedPath === '/api/workers/activate-payment' && method === 'POST') {
    return json(200, { ok: true, paid: true });
  }

  if (normalizedPath === '/api/ai-guard/warnings' && method === 'GET') {
    return json(200, { warnings: [] });
  }

  if (normalizedPath === '/api/support/chat' && method === 'POST') {
    const messages = Array.isArray(body.messages) ? body.messages : [];
    const lastUserMsg = [...messages].reverse().find((m) => m && m.role === 'user') || {};
    const lastUser = String(lastUserMsg.content || lastUserMsg.text || body.message || body.question || '');
    const selected = normalizeLanguage(body.language, 'ar');
    const detected = detectLanguage(lastUser, selected);
    const language = /[\u0600-\u06FF]/.test(lastUser) ? 'ar' : (selected && selected !== 'ar' ? selected : detected);
    if (hasSecretRequest(lastUser)) {
      return json(200, { reply: copyFor(language).secret, language, background: null, refused: true });
    }
    const background = backgroundFor(lastUser);
    const appReply = answerAppQuestion(lastUser, language);
    if (!appReply && background) {
      return json(200, { reply: backgroundReply(language, background), language, background, refused: false });
    }
    if (!appReply && isOutOfScope(lastUser, 'service')) {
      return json(200, { reply: copyFor(language).scopeService, language, background: null, refused: true });
    }
    const previousUser = [...messages].reverse().slice(1).find((m) => m && m.role === 'user') || {};
    const previous = String(previousUser.content || previousUser.text || '');
    const repeated = previous && normKey(previous) === normKey(lastUser) && REGISTER_RE.test(lastUser) && WORKER_RE.test(lastUser);
    const reply = repeated
      ? appHelpFor(language).registerAgain
      : appReply || (background ? backgroundReply(language, background) : supportFallback(language));
    return json(200, { reply, language, background, refused: false });
  }

  if (normalizedPath === '/api/assistant/speech' && method === 'POST') {
    return json(200, { audio: null });
  }

  if (normalizedPath === '/api/admin/email/test' && method === 'POST') {
    return json(200, { ok: true });
  }

  if (normalizedPath === '/api/admin/ai-guard/broadcast-warning' && method === 'POST') {
    return json(200, { ok: true });
  }

  if (normalizedPath === '/api/admin/country-rules/bulk' && method === 'GET') {
    return json(200, { rules: [] });
  }

  if (normalizedPath === '/api/admin/country-rules/bulk/preview' && method === 'POST') {
    return json(200, { ok: true, preview: [] });
  }

  if (normalizedPath === '/api/admin/country-rules/bulk/apply' && method === 'POST') {
    return json(200, { ok: true, applied: 0 });
  }

  return json(200, { ok: true });
}

// Shared app-help answers and free built-in background commands.
const APP_HELP = {
  ar: {
    register: 'تبع هذي الخطوات: ١) اضغط «حسابي» في الشريط السفلي. ٢) إذا ما عندكش حساب، اضغط «تسجيل الدخول» ثم «إنشاء حساب». ٣) بعد الدخول اختار «التسجيل كحرفي» أو «سجّل كمهني». ٤) اكتب اسمك الكامل ورقم هاتفك. ٥) اختار الدولة والمدينة والمهنة. ٦) أكمل التسجيل، وسيظهر ملفك للعملاء. العملاء مجانيون، والحرفي يدفع مبلغاً صغيراً عند أول دخول فقط.',
    registerAgain: 'نكمل من نفس النقطة: افتح «حسابي» في الشريط السفلي، وبعدها «التسجيل كحرفي». أكمل الاسم والهاتف والدولة والمدينة والمهنة. واش تحب نركز على أي خطوة؟',
    booking: 'لتحجز حرفياً: افتح «الحرفيين»، اختار الخدمة والمدينة، اضغط «احجز الآن»، اكتب اسمك ورقمك والعنوان والتاريخ، ثم أكد. الحجز مجاني للعميل.',
    payment: 'العملاء مجانيون. الحرفي يدفع مبلغاً صغيراً عند أول دخول فقط إذا فعّل المسؤول الدفع. الحرفي غير المدفوع يبقى مخفياً ولا يستعمل الذكاء الاصطناعي.',
    contact: 'تقدر تتواصل مع الحرفي مباشرة عبر واتساب من بطاقة الخدمة. اتفق على السعر والموعد قبل البدء، وما تدفعش كامل المبلغ قبل إتمام الخدمة.',
    time: 'افتح «نظم وقتك» من الشريط السفلي، أضف مواعيدك، وفعّل التنبيهات بالصوت. تقدر تعدل أو تحذف أي وقت.',
    app: 'خدماتي تطبيق جزائري للخدمات المحلية: تلقى حرفيين قريبين منك، تشوف التقييمات، وتحجز بسهولة. العملاء مجانيون، والحرفي يدفع مبلغاً صغيراً عند أول دخول فقط.',
  },
  fr: {
    register: "Pour vous inscrire comme artisan : 1) Appuyez sur «حسابي» en bas. 2) Sans compte, appuyez sur «تسجيل الدخول» puis «إنشاء حساب». 3) Choisissez «التسجيل كحرفي» / «S’inscrire comme artisan». 4) Entrez votre nom complet et votre téléphone. 5) Choisissez le pays, la ville et le métier. 6) Terminez : votre profil apparaîtra aux clients. Les clients sont gratuits ; l’artisan paie un petit montant à la première connexion seulement.",
    registerAgain: "On continue : ouvrez «حسابي» en bas, puis «التسجيل كحرفي». Renseignez votre nom, téléphone, pays, ville et métier. Sur quelle étape voulez-vous de l’aide ?",
    booking: "Pour réserver : ouvrez «الحرفيين», choisissez le service et la ville, appuyez sur «احجز الآن», indiquez votre nom, téléphone, adresse et date, puis confirmez. La réservation est gratuite pour le client.",
    payment: "Les clients sont gratuits. L’artisan paie un petit montant à la première connexion uniquement si l’administrateur active le paiement. Un artisan non payé reste masqué et n’utilise pas l’IA.",
    contact: "Contactez l’artisan directement via WhatsApp depuis sa fiche. Convenez du prix et du rendez-vous avant de commencer, et ne payez pas tout avant la fin du service.",
    time: "Ouvrez «نظم وقتك» en bas, ajoutez vos horaires et activez les rappels vocaux. Vous pouvez modifier ou supprimer chaque horaire.",
    app: "Khadamati est une application algérienne de services locaux : trouvez des artisans proches, consultez les avis et réservez facilement. Les clients sont gratuits ; l’artisan paie un petit montant à la première connexion seulement.",
  },
  en: {
    register: "To register as a craftsman: 1) Tap «حسابي» in the bottom bar. 2) If you do not have an account, tap «تسجيل الدخول» then «إنشاء حساب». 3) Choose «التسجيل كحرفي» / “Register as a craftsman”. 4) Enter your full name and phone number. 5) Choose your country, city and profession. 6) Finish registration; your profile appears to customers. Customers are free; craftsmen pay one small amount at first entry only.",
    registerAgain: "Let us continue: open «حسابي» at the bottom, then «التسجيل كحرفي». Fill in your name, phone, country, city and profession. Which step would you like help with?",
    booking: "To book: open «الحرفيين», choose the service and city, tap «احجز الآن», enter your name, phone, address and date, then confirm. Booking is free for customers.",
    payment: "Customers are free. A craftsman pays one small amount at first entry only if the administrator turns payment on. An unpaid craftsman stays hidden and does not use AI.",
    contact: "Contact the craftsman directly on WhatsApp from the service card. Agree the price and time before starting, and do not pay in full before the job is finished.",
    time: "Open «نظم وقتك» from the bottom bar, add your times and turn on spoken reminders. You can edit or delete any time.",
    app: "Khadamati is an Algerian local-services app: find nearby craftsmen, check ratings and book easily. Customers are free; craftsmen pay one small amount at first entry only.",
  },
  es: {
    register: 'Para registrarte como profesional: 1) Toca «حسابي» abajo. 2) Sin cuenta, toca «تسجيل الدخول» y luego «إنشاء حساب». 3) Elige «التسجيل كحرفي». 4) Escribe tu nombre completo y teléfono. 5) Elige país, ciudad y profesión. 6) Termina el registro; tu perfil aparecerá a los clientes. Los clientes son gratis; el profesional paga un pequeño importe solo al entrar por primera vez.',
    registerAgain: 'Continuamos: abre «حسابي» abajo y elige «التسجيل كحرفي». Completa nombre, teléfono, país, ciudad y profesión. ¿En qué paso necesitas ayuda?',
    booking: 'Para reservar: abre «الحرفيين», elige el servicio y la ciudad, toca «احجز الآن», escribe tu nombre, teléfono, dirección y fecha, y confirma. La reserva es gratis para el cliente.',
    payment: 'Los clientes son gratis. El profesional paga un pequeño importe solo al entrar por primera vez si el administrador activa el pago. El profesional no pagado permanece oculto y no usa la IA.',
    contact: 'Contacta con el profesional por WhatsApp desde su ficha. Acuerda el precio y la hora antes de empezar y no pagues todo antes de terminar.',
    time: 'Abre «نظم وقتك» abajo, añade tus horarios y activa los recordatorios por voz. Puedes editar o borrar cada horario.',
    app: 'Khadamati es una app argelina de servicios locales: encuentra profesionales cercanos, consulta valoraciones y reserva fácilmente. Los clientes son gratis; el profesional paga un pequeño importe solo al entrar por primera vez.',
  },
  de: {
    register: 'So registrieren Sie sich als Handwerker: 1) Tippen Sie unten auf «حسابي». 2) Ohne Konto auf «تسجيل الدخول» und dann «إنشاء حساب» tippen. 3) «التسجيل كحرفي» wählen. 4) Vollständigen Namen und Telefonnummer eingeben. 5) Land, Stadt und Beruf wählen. 6) Registrierung abschließen; Ihr Profil erscheint bei Kunden. Kunden sind kostenlos; Handwerker zahlen nur beim ersten Eintritt einen kleinen Betrag.',
    registerAgain: 'Weiter: Öffnen Sie unten «حسابي» und wählen Sie «التسجيل كحرفي». Name, Telefon, Land, Stadt und Beruf ausfüllen. Bei welchem Schritt brauchen Sie Hilfe?',
    booking: 'So buchen Sie: «الحرفيين» öffnen, Service und Stadt wählen, «احجز الآن» antippen, Name, Telefon, Adresse und Datum eingeben und bestätigen. Die Buchung ist für Kunden kostenlos.',
    payment: 'Kunden sind kostenlos. Handwerker zahlen nur beim ersten Eintritt einen kleinen Betrag, wenn der Administrator die Zahlung aktiviert. Ein unbezahlter Handwerker bleibt verborgen und nutzt keine KI.',
    contact: 'Kontaktieren Sie den Handwerker direkt per WhatsApp über seine Karte. Preis und Termin vorher vereinbaren und nicht alles vor Abschluss zahlen.',
    time: 'Öffnen Sie unten «نظم وقتك», fügen Sie Zeiten hinzu und aktivieren Sie Sprach-Erinnerungen. Sie können jede Zeit bearbeiten oder löschen.',
    app: 'Khadamati ist eine algerische App für lokale Dienste: Handwerker in der Nähe finden, Bewertungen lesen und einfach buchen. Kunden sind kostenlos; Handwerker zahlen nur beim ersten Eintritt einen kleinen Betrag.',
  },
  it: {
    register: "Per registrarti come artigiano: 1) Tocca «حسابي» in basso. 2) Senza account tocca «تسجيل الدخول» poi «إنشاء حساب». 3) Scegli «التسجيل كحرفي». 4) Inserisci nome completo e telefono. 5) Scegli paese, città e professione. 6) Completa la registrazione; il profilo apparirà ai clienti. I clienti sono gratuiti; l’artigiano paga un piccolo importo solo al primo accesso.",
    registerAgain: 'Continuiamo: apri «حسابي» in basso e scegli «التسجيل كحرفي». Compila nome, telefono, paese, città e professione. Su quale passo vuoi aiuto?',
    booking: 'Per prenotare: apri «الحرفيين», scegli servizio e città, tocca «احجز الآن», inserisci nome, telefono, indirizzo e data, poi conferma. La prenotazione è gratuita per il cliente.',
    payment: 'I clienti sono gratuiti. L’artigiano paga un piccolo importo solo al primo accesso se l’amministratore attiva il pagamento. Un artigiano non pagato resta nascosto e non usa l’IA.',
    contact: 'Contatta l’artigiano su WhatsApp dalla sua scheda. Concorda prezzo e orario prima di iniziare e non pagare tutto prima della fine.',
    time: 'Apri «نظم وقتك» in basso, aggiungi gli orari e attiva i promemoria vocali. Puoi modificare o eliminare ogni orario.',
    app: 'Khadamati è un’app algerina per servizi locali: trova artigiani vicini, leggi le valutazioni e prenota facilmente. I clienti sono gratuiti; l’artigiano paga un piccolo importo solo al primo accesso.',
  },
  tr: {
    register: 'Usta olarak kaydolmak için: 1) Alttaki «حسابي» düğmesine dokunun. 2) Hesabınız yoksa «تسجيل الدخول» sonra «إنشاء حساب» seçin. 3) «التسجيل كحرفي» seçin. 4) Ad soyad ve telefon girin. 5) Ülke, şehir ve meslek seçin. 6) Kaydı tamamlayın; profiliniz müşterilere görünür. Müşteriler ücretsizdir; usta yalnızca ilk girişte küçük bir tutar öder.',
    registerAgain: 'Devam edelim: alttaki «حسابي» bölümünü açın ve «التسجيل كحرفي» seçin. Ad, telefon, ülke, şehir ve mesleği doldurun. Hangi adımda yardım istersiniz?',
    booking: 'Rezervasyon için: «الحرفيين» bölümünü açın, hizmet ve şehir seçin, «احجز الآن» düğmesine dokunun, ad, telefon, adres ve tarih girin, onaylayın. Rezervasyon müşteri için ücretsizdir.',
    payment: 'Müşteriler ücretsizdir. Yönetici ödemeyi açarsa usta yalnızca ilk girişte küçük bir tutar öder. Ödeme yapmayan usta gizli kalır ve yapay zekâ kullanmaz.',
    contact: 'Usta ile hizmet kartından WhatsApp üzerinden doğrudan iletişime geçin. Başlamadan önce fiyat ve saati anlaşın; iş bitmeden tamamını ödemeyin.',
    time: 'Alttaki «نظم وقتك» bölümünü açın, saatler ekleyin ve sesli hatırlatıcıları açın. Her saati düzenleyebilir veya silebilirsiniz.',
    app: 'Khadamati Cezayir’in yerel hizmet uygulamasıdır: yakındaki ustaları bulun, puanları görün ve kolayca rezervasyon yapın. Müşteriler ücretsizdir; usta yalnızca ilk girişte küçük bir tutar öder.',
  },
  pt: {
    register: 'Para se registrar como profissional: 1) Toque em «حسابي» na barra inferior. 2) Sem conta, toque em «تسجيل الدخول» e depois «إنشاء حساب». 3) Escolha «التسجيل كحرفي». 4) Digite seu nome completo e telefone. 5) Escolha país, cidade e profissão. 6) Conclua o registro; seu perfil aparecerá aos clientes. Clientes são grátis; o profissional paga um pequeno valor apenas no primeiro acesso.',
    registerAgain: 'Vamos continuar: abra «حسابي» embaixo e escolha «التسجيل كحرفي». Preencha nome, telefone, país, cidade e profissão. Em qual etapa precisa de ajuda?',
    booking: 'Para reservar: abra «الحرفيين», escolha o serviço e a cidade, toque em «احجز الآن», informe nome, telefone, endereço e data, e confirme. A reserva é grátis para o cliente.',
    payment: 'Clientes são grátis. O profissional paga um pequeno valor apenas no primeiro acesso se o administrador ativar o pagamento. Um profissional não pago fica oculto e não usa IA.',
    contact: 'Fale com o profissional pelo WhatsApp no cartão do serviço. Combine preço e horário antes de começar e não pague tudo antes de terminar.',
    time: 'Abra «نظم وقتك» embaixo, adicione horários e ative lembretes por voz. Pode editar ou apagar cada horário.',
    app: 'Khadamati é um app argelino de serviços locais: encontre profissionais próximos, veja avaliações e reserve facilmente. Clientes são grátis; o profissional paga um pequeno valor apenas no primeiro acesso.',
  },
};
APP_HELP.ar.registerCustomer = '١) اضغط «حسابي» في الشريط السفلي. ٢) إذا ما عندكش حساب، اضغط «تسجيل الدخول» ثم «إنشاء حساب». ٣) اكتب اسمك الكامل، بريدك الإلكتروني، وكلمة مرور. ٤) التسجيل كزبون مجاني، وما تحتاجش تدفع. ٥) بعد الدخول تقدر تحجز حرفي من «الحرفيين» أو «العملاء».';
APP_HELP.fr.registerCustomer = 'Pour vous inscrire comme client : 1) Appuyez sur «حسابي» en bas. 2) Sans compte, appuyez sur «تسجيل الدخول» puis «إنشاء حساب». 3) Entrez votre nom complet, votre e-mail et un mot de passe. 4) L’inscription client est gratuite, aucun paiement. 5) Après connexion, réservez un artisan depuis «الحرفيين» ou «العملاء».';
APP_HELP.en.registerCustomer = 'To register as a customer: 1) Tap «حسابي» in the bottom bar. 2) If you do not have an account, tap «تسجيل الدخول» then «إنشاء حساب». 3) Enter your full name, email and password. 4) Customer registration is free; no payment. 5) After signing in, book a craftsman from «الحرفيين» or «العملاء».';
APP_HELP.es.registerCustomer = 'Para registrarte como cliente: 1) Toca «حسابي» abajo. 2) Sin cuenta, toca «تسجيل الدخول» y luego «إنشاء حساب». 3) Escribe tu nombre completo, correo y contraseña. 4) El registro de cliente es gratis, sin pago. 5) Después de entrar, reserva un profesional desde «الحرفيين» o «العملاء».';
APP_HELP.de.registerCustomer = 'So registrieren Sie sich als Kunde: 1) Tippen Sie unten auf «حسابي». 2) Ohne Konto auf «تسجيل الدخول» und dann «إنشاء حساب». 3) Namen, E-Mail und Passwort eingeben. 4) Die Kundenregistrierung ist kostenlos, keine Zahlung. 5) Nach dem Login einen Handwerker über «الحرفيين» oder «العملاء» buchen.';
APP_HELP.it.registerCustomer = 'Per registrarti come cliente: 1) Tocca «حسابي» in basso. 2) Senza account tocca «تسجيل الدخول» poi «إنشاء حساب». 3) Inserisci nome completo, email e password. 4) La registrazione cliente è gratuita, nessun pagamento. 5) Dopo l’accesso prenota un artigiano da «الحرفيين» o «العملاء».';
APP_HELP.tr.registerCustomer = 'Müşteri olarak kaydolmak için: 1) Alttaki «حسابي» düğmesine dokunun. 2) Hesabınız yoksa «تسجيل الدخول» sonra «إنشاء حساب» düğmesine dokunun. 3) Ad soyad, e-posta ve şifre girin. 4) Müşteri kaydı ücretsizdir, ödeme yok. 5) Girişten sonra «الحرفيين» veya «العملاء» üzerinden usta seçin.';
APP_HELP.pt.registerCustomer = 'Para se registrar como cliente: 1) Toque em «حسابي» na barra inferior. 2) Sem conta, toque em «تسجيل الدخول» e depois «إنشاء حساب». 3) Digite nome completo, e-mail e senha. 4) O registro de cliente é grátis, sem pagamento. 5) Após entrar, reserve um profissional em «الحرفيين» ou «العملاء».';

const REGISTER_RE = /(تسجيل|نسجل|نسجّل|سجّل|سجل|إنشاء\s*حساب|انشاء\s*حساب|register|sign\s*up|inscription|inscrire|s['’]?inscrire|registr|registro|registrar|inscrição|inscricao|anmeld|iscriv|kayıt|kayit|devenir|werden|werde|diventare|tornar|olmak|hacerse|ser\s+profesional)/i;
const WORKER_RE = /(حرفي|حرفيين|مهني|artisan|artesano|artesana|worker|craftsman|handyman|prestataire|profissional|profesional|handwerker|artigiano|usta)/i;
const CUSTOMER_RE = /(زبون|عميل|عملاء|client|customer|cliente|kunde|cliente|müşteri|musteri)/i;
const BOOKING_RE = /(حجز|احجز|أحجز|booking|book|réserver|reserver|reserva|prenot|buchen|rezerv)/i;
const PAYMENT_RE = /(دفع|يدفع|فلوس|سعر|ثمن|payment|pay|prix|tarif|pago|precio|zahlung|preis|pagamento|preço|ödeme|fiyat)/i;
const CONTACT_RE = /(واتساب|whatsapp|تواصل|اتصال|contact|contacter|contacto|contatto|kontakt|iletişim|contato)/i;
const TIME_RE = /(نظم\s*وقت|منظم\s*الوقت|مواعيد|time\s*organ|organisateur|organizador|zeitplan|programma|zaman)/i;

const BACKGROUND_LABELS = {
  ar: { original:'الخلفية الأصلية', algeria:'الجزائر', desert:'الصحراء', sea:'البحر', mountains:'الجبال', night:'الليل', islamic:'زخرفة إسلامية', gradient:'تدرج عصري', morocco:'المغرب', tunisia:'تونس', egypt:'مصر', saudi:'السعودية', turkey:'تركيا', france:'فرنسا', usa:'أمريكا', qatar:'قطر', uae:'الإمارات' },
  fr: { original:'Fond original', algeria:'Algérie', desert:'Désert', sea:'Mer', mountains:'Montagnes', night:'Nuit', islamic:'Géométrie islamique', gradient:'Dégradé moderne', morocco:'Maroc', tunisia:'Tunisie', egypt:'Égypte', saudi:'Arabie saoudite', turkey:'Turquie', france:'France', usa:'États-Unis', qatar:'Qatar', uae:'Émirats' },
  en: { original:'Original background', algeria:'Algeria', desert:'Desert', sea:'Sea', mountains:'Mountains', night:'Night', islamic:'Islamic geometry', gradient:'Modern gradient', morocco:'Morocco', tunisia:'Tunisia', egypt:'Egypt', saudi:'Saudi Arabia', turkey:'Türkiye', france:'France', usa:'United States', qatar:'Qatar', uae:'UAE' },
  es: { original:'Fondo original', algeria:'Argelia', desert:'Desierto', sea:'Mar', mountains:'Montañas', night:'Noche', islamic:'Geometría islámica', gradient:'Degradado moderno', morocco:'Marruecos', tunisia:'Túnez', egypt:'Egipto', saudi:'Arabia Saudí', turkey:'Turquía', france:'Francia', usa:'EE. UU.', qatar:'Catar', uae:'Emiratos' },
  de: { original:'Originalhintergrund', algeria:'Algerien', desert:'Wüste', sea:'Meer', mountains:'Berge', night:'Nacht', islamic:'Islamische Geometrie', gradient:'Moderner Verlauf', morocco:'Marokko', tunisia:'Tunesien', egypt:'Ägypten', saudi:'Saudi-Arabien', turkey:'Türkei', france:'Frankreich', usa:'USA', qatar:'Katar', uae:'VAE' },
  it: { original:'Sfondo originale', algeria:'Algeria', desert:'Deserto', sea:'Mare', mountains:'Montagne', night:'Notte', islamic:'Geometria islamica', gradient:'Gradiente moderno', morocco:'Marocco', tunisia:'Tunisia', egypt:'Egitto', saudi:'Arabia Saudita', turkey:'Turchia', france:'Francia', usa:'USA', qatar:'Qatar', uae:'Emirati' },
  tr: { original:'Orijinal arka plan', algeria:'Cezayir', desert:'Çöl', sea:'Deniz', mountains:'Dağlar', night:'Gece', islamic:'İslami geometri', gradient:'Modern gradyan', morocco:'Fas', tunisia:'Tunus', egypt:'Mısır', saudi:'Suudi Arabistan', turkey:'Türkiye', france:'Fransa', usa:'ABD', qatar:'Katar', uae:'BAE' },
  pt: { original:'Fundo original', algeria:'Argélia', desert:'Deserto', sea:'Mar', mountains:'Montanhas', night:'Noite', islamic:'Geometria islâmica', gradient:'Gradiente moderno', morocco:'Marrocos', tunisia:'Tunísia', egypt:'Egito', saudi:'Arábia Saudita', turkey:'Turquia', france:'França', usa:'EUA', qatar:'Catar', uae:'Emirados' },
};

function appHelpFor(lang) { return APP_HELP[normalizeLanguage(lang, 'ar')] || APP_HELP.en; }
const SUPPORT_FALLBACK = {
  ar: 'أنا مساعد خدماتي. اسألني عن التسجيل، الحجز، الدفع، أو أي خدمة في السوق المحلي أو العالمي، ونعاونك خطوة بخطوة.',
  fr: 'Je suis l’assistant Khadamati. Posez-moi une question sur l’inscription, la réservation, le paiement ou un service local ou international.',
  en: 'I am the Khadamati assistant. Ask me about registration, booking, payment, or any local or global service, and I will guide you step by step.',
  es: 'Soy el asistente Khadamati. Pregúntame por el registro, la reserva, el pago o cualquier servicio local o global.',
  de: 'Ich bin der Khadamati-Assistent. Fragen Sie mich zu Registrierung, Buchung, Zahlung oder einem lokalen oder globalen Service.',
  it: 'Sono l’assistente Khadamati. Chiedimi di registrazione, prenotazione, pagamento o qualsiasi servizio locale o globale.',
  tr: 'Ben Khadamati asistanıyım. Kayıt, rezervasyon, ödeme veya yerel ya da global hizmetler hakkında sorabilirsiniz.',
  pt: 'Sou o assistente Khadamati. Pergunte sobre registro, reserva, pagamento ou qualquer serviço local ou global.',
};
function supportFallback(lang) { return SUPPORT_FALLBACK[normalizeLanguage(lang, 'ar')] || SUPPORT_FALLBACK.en; }

const SUPPORT_EXTRA = {
  ar: {
    country: `خدماتي يدعم ${COUNTRIES.length} دولة و${new Set(COUNTRIES.map((c) => c.currency)).size} عملة. اضغط زر الدولة فوق (علم الدولة / العملة) واختار دولتك، وتتبدّل العملة واللغة تلقائياً. تقدر تبدّل للعربية أو الفرنسية أو الإنجليزية من نفس القائمة.`,
    workerIntro: "هاذو الحرفيين المتوفرين حالياً:",
    priceIntro: "الأسعار تبدأ من {min} دج، وتختلف حسب الخدمة والمدينة. الحجز مجاني للعميل، وتدفع للحرفي مباشرة بعد الاتفاق.",
    problem: "نشكرك على ثقتك 🌟 كل مشكل له حل: ١) قسّم المشكل لأجزاء صغيرة. ٢) ابدأ بالجزء اللي تقدر عليه اليوم. ٣) اطلب المساعدة من شخص تثق فيه. ٤) خُد نفس وقدّم خطوة صغيرة كل يوم. انت أقوى مما تظن 👏",
    lesson: "الدروس والتمارين والمسائل عند «مساعد الدروس» 📚 — اضغط على بطاقته في الرئيسية أو صفحة الذكاء الاصطناعي، واكتب التمرين بالأرقام وهو يحلّه معاك خطوة بخطوة.",
  },
  fr: {
    country: `Khadamati prend en charge ${COUNTRIES.length} pays et ${new Set(COUNTRIES.map((c) => c.currency)).size} devises. Appuyez sur le bouton pays en haut (drapeau / devise), choisissez votre pays : la devise et la langue se mettent à jour.`,
    workerIntro: "Voici les artisans disponibles :",
    priceIntro: "Les prix démarrent à {min} DA, selon le service et la ville. La réservation est gratuite pour le client ; vous payez l’artisan après accord.",
    problem: "Merci pour votre confiance 🌟 chaque problème a une solution : 1) découpez-le en petites parties. 2) commencez par ce que vous pouvez faire aujourd’hui. 3) demandez de l’aide à une personne de confiance. 4) respirez et avancez d’un petit pas chaque jour.",
    lesson: "Les leçons, exercices et problèmes scolaires sont pour « l’assistant devoirs » 📚 : ouvrez sa carte sur l’accueil ou la page IA, écrivez l’exercice avec des chiffres et il le résout pas à pas.",
  },
  en: {
    country: `Khadamati supports ${COUNTRIES.length} countries and ${new Set(COUNTRIES.map((c) => c.currency)).size} currencies. Tap the country button at the top (flag / currency), choose your country, and the currency and language update automatically.`,
    workerIntro: "Here are the available craftsmen:",
    priceIntro: "Prices start from {min} DZD and vary by service and city. Booking is free for the customer; you pay the craftsman directly after you agree.",
    problem: "Thank you for trusting me 🌟 every problem has a solution: 1) break it into small parts. 2) start with the part you can do today. 3) ask someone you trust for help. 4) breathe and take one small step every day.",
    lesson: "Lessons, exercises and school problems belong to the “Lessons assistant” 📚: open its card on home or the AI page, write the exercise with numbers, and it solves it step by step.",
  },
  es: {
    country: `Khadamati admite ${COUNTRIES.length} países y ${new Set(COUNTRIES.map((c) => c.currency)).size} monedas. Toca el botón de país arriba, elige tu país y se actualizan la moneda y el idioma.`,
    workerIntro: "Estos son los profesionales disponibles:",
    priceIntro: "Los precios empiezan en {min} DZD y varían según el servicio y la ciudad. La reserva es gratis para el cliente; pagas al profesional tras acordar.",
    problem: "Gracias por confiar 🌟 todo problema tiene solución: 1) divídelo en partes pequeñas. 2) empieza por lo que puedes hoy. 3) pide ayuda a alguien de confianza. 4) respira y da un pequeño paso cada día.",
    lesson: "Las lecciones y ejercicios son para el «asistente de deberes» 📚: abre su tarjeta y escribe el ejercicio con números.",
  },
  de: {
    country: `Khadamati unterstützt ${COUNTRIES.length} Länder und ${new Set(COUNTRIES.map((c) => c.currency)).size} Währungen. Tippen Sie oben auf die Länder-Schaltfläche und wählen Sie Ihr Land; Währung und Sprache werden aktualisiert.`,
    workerIntro: "Diese Handwerker sind verfügbar:",
    priceIntro: "Die Preise beginnen bei {min} DZD und hängen von Service und Stadt ab. Die Buchung ist für Kunden kostenlos; Sie zahlen den Handwerker nach der Einigung.",
    problem: "Danke für Ihr Vertrauen 🌟 jedes Problem hat eine Lösung: 1) teilen Sie es in kleine Teile. 2) beginnen Sie mit dem, was heute geht. 3) bitten Sie eine vertraute Person um Hilfe. 4) atmen Sie und machen Sie täglich einen kleinen Schritt.",
    lesson: "Lektionen und Übungen gehören zum «Hausaufgaben-Assistenten» 📚: Öffnen Sie seine Karte und schreiben Sie die Übung mit Zahlen.",
  },
  it: {
    country: `Khadamati supporta ${COUNTRIES.length} paesi e ${new Set(COUNTRIES.map((c) => c.currency)).size} valute. Tocca il pulsante paese in alto, scegli il paese e valuta e lingua si aggiornano.`,
    workerIntro: "Questi sono gli artigiani disponibili:",
    priceIntro: "I prezzi partono da {min} DZD e variano per servizio e città. La prenotazione è gratuita per il cliente; paghi l’artigiano dopo l’accordo.",
    problem: "Grazie per la fiducia 🌟 ogni problema ha una soluzione: 1) dividilo in piccole parti. 2) inizia da ciò che puoi fare oggi. 3) chiedi aiuto a una persona fidata. 4) respira e fai un piccolo passo ogni giorno.",
    lesson: "Lezioni ed esercizi sono per l’«assistente compiti» 📚: apri la sua scheda e scrivi l’esercizio con i numeri.",
  },
  tr: {
    country: `Khadamati ${COUNTRIES.length} ülkeyi ve ${new Set(COUNTRIES.map((c) => c.currency)).size} para birimini destekler. Üstteki ülke düğmesine dokunun, ülkenizi seçin; para birimi ve dil güncellenir.`,
    workerIntro: "Şu anda uygun ustalar:",
    priceIntro: "Fiyatlar {min} DZD’den başlar; hizmete ve şehre göre değişir. Müşteri için rezervasyon ücretsizdir; ustaya anlaştıktan sonra ödersiniz.",
    problem: "Güveniniz için teşekkürler 🌟 her problemin bir çözümü var: 1) küçük parçalara bölün. 2) bugün yapabileceğinizle başlayın. 3) güvendiğiniz birinden yardım isteyin. 4) nefes alın ve her gün küçük bir adım atın.",
    lesson: "Dersler ve alıştırmalar «ders asistanı» 📚 içindir: kartını açın ve alıştırmayı sayılarla yazın.",
  },
  pt: {
    country: `Khadamati suporta ${COUNTRIES.length} países e ${new Set(COUNTRIES.map((c) => c.currency)).size} moedas. Toque no botão de país no topo, escolha seu país e a moeda e o idioma são atualizados.`,
    workerIntro: "Estes são os profissionais disponíveis:",
    priceIntro: "Os preços começam em {min} DZD e variam por serviço e cidade. A reserva é grátis para o cliente; paga ao profissional após combinar.",
    problem: "Obrigado pela confiança 🌟 todo problema tem solução: 1) divida em partes pequenas. 2) comece pelo que pode fazer hoje. 3) peça ajuda a alguém de confiança. 4) respire e dê um pequeno passo por dia.",
    lesson: "Lições e exercícios são do «assistente de estudos» 📚: abra o cartão e escreva o exercício com números.",
  },
};
const COUNTRY_RE = /(دولة|دول|بلد|بلدان|country|countries|pays|país|pais|paese|land|ülke|ulke)/i;
const SUPPORT_PRICE_RE = /(بكم|بقداش|بشحال|شحال|سعر|الثمن|تمن|prix|combien|price|how much|cost|precio|preço|preco|preis|fiyat)/i;
const SUPPORT_WORKER_RE = /(حرفي|حرفيين|مهني|سباك|سبّاك|كهربائي|تكييف|حلاق|نجار|غسيل|تصليح|توصيل|worker|craftsman|artisan|plombier|electricien|climatisation|coiffeur|menuisier|plumber|electrician|carpenter|fontanero|artesano|handwerker|artigiano|usta|profissional)/i;
const SUPPORT_PROBLEM_RE = /(عندي مشكل|عندي مشكلة|مشكل|مشكلة|ما نعرفش|مانقدرش|محتار|قلقان|حزين|نحتاج نصيحة|problem|probl[eè]me|difficile|i can't|i cannot|stressed|anxious|sad|conseil|ayuda|problem|sorun|problema)/i;
const SUPPORT_LESSON_RE = /(درس|دروس|معادلة|تمرين|تمارين|احسب|حل|lesson|exercise|equation|solve|résoudre|resoudre|devoir|lección|leccion|lezione|ders|lição|licao)/i;
const SUPPORT_CAT_LABELS = {
  ar: { Plombier: 'سباك', Electricien: 'كهربائي', Climatisation: 'تكييف', Coiffeur: 'حلاق', Lavage: 'غسيل السيارات', Dépannage: 'تصليح', Livraison: 'توصيل', Menuisier: 'نجار' },
  fr: { Plombier: 'Plombier', Electricien: 'Électricien', Climatisation: 'Climatisation', Coiffeur: 'Coiffeur', Lavage: 'Lavage auto', Dépannage: 'Dépannage', Livraison: 'Livraison', Menuisier: 'Menuisier' },
  en: { Plombier: 'Plumber', Electricien: 'Electrician', Climatisation: 'Air conditioning', Coiffeur: 'Barber', Lavage: 'Car wash', Dépannage: 'Repairs', Livraison: 'Delivery', Menuisier: 'Carpenter' },
};
function supportCategory(question) {
  const q = String(question || '');
  if (/سباك|سبّاك|plomb|plumber|fontan|ماء|تسرب/i.test(q)) return 'Plombier';
  if (/كهرب|electr|ضو/i.test(q)) return 'Electricien';
  if (/مكيف|تكييف|clim|كليم|aire/i.test(q)) return 'Climatisation';
  if (/حلاق|coiff|barber|hair/i.test(q)) return 'Coiffeur';
  if (/غسيل|lavag|wash/i.test(q)) return 'Lavage';
  if (/نجار|menuis|carpenter|wood/i.test(q)) return 'Menuisier';
  if (/توصيل|livraison|delivery/i.test(q)) return 'Livraison';
  if (/تصليح|ديباناج|depannage|dépannage|repair/i.test(q)) return 'Dépannage';
  return '';
}
function supportCity(question) {
  const q = String(question || '');
  if (/وهران|oran/i.test(q)) return 'وهران';
  if (/أدرار|ادرار|adrar/i.test(q)) return 'أدرار';
  if (/الجزائر|الجزاير|العاصمة|alger|algiers/i.test(q)) return 'الجزائر';
  return '';
}
const SUPPORT_ONE_WORKER = {
  ar: "لقيتلك حرفي واحد جاهز للخدمة! تقدر تحجز معاه مباشرة من هنا.",
  fr: "J’ai trouvé 1 artisan disponible ! Vous pouvez réserver directement avec lui ici.",
  en: "I found 1 available craftsman! You can book directly with him here.",
  es: "¡Encontré 1 profesional disponible! Puedes reservar directamente con él aquí.",
  de: "Ich habe 1 verfügbaren Handwerker gefunden! Sie können direkt bei ihm buchen.",
  it: "Ho trovato 1 artigiano disponibile! Puoi prenotare direttamente con lui qui.",
  tr: "1 uygun usta buldum! Buradan doğrudan onunla rezervasyon yapabilirsiniz.",
  pt: "Encontrei 1 profissional disponível! Pode reservar diretamente com ele aqui.",
};
function supportWorkerReply(question, lang) {
  const cat = supportCategory(question);
  const city = supportCity(question);
  const pool = workers.filter((w) => !blockedWorkerIds.has(w.id)
    && (!cat || w.category === cat)
    && (!city || String(w.city || '').includes(city)));
  const extra = SUPPORT_EXTRA[normalizeLanguage(lang, 'ar')] || SUPPORT_EXTRA.en;
  if (!pool.length) return copyFor(lang).noWorkers;
  const labels = SUPPORT_CAT_LABELS[normalizeLanguage(lang, 'ar')] || {};
  const n = Math.min(pool.length, 3);
  const lines = pool.slice(0, 3).map((w) => `• ${w.name} — ${labels[w.category] || w.category} · ${w.city} · ⭐${w.rating} · ${w.priceDzd} DZD`);
  const found = n === 1 ? (SUPPORT_ONE_WORKER[normalizeLanguage(lang, 'ar')] || SUPPORT_ONE_WORKER.en) : copyFor(lang).found.replace('{n}', String(n));
  return [extra.workerIntro, ...lines, found].join(' ');
}
function supportPriceReply(question, lang) {
  const cat = supportCategory(question);
  const pool = workers.filter((w) => !blockedWorkerIds.has(w.id) && (!cat || w.category === cat));
  const extra = SUPPORT_EXTRA[normalizeLanguage(lang, 'ar')] || SUPPORT_EXTRA.en;
  if (!pool.length) return copyFor(lang).noWorkers;
  const min = Math.min(...pool.map((w) => Number(w.priceDzd) || 0));
  const lines = [extra.priceIntro.replace('{min}', String(min))];
  if (cat) {
    const labels = SUPPORT_CAT_LABELS[normalizeLanguage(lang, 'ar')] || {};
    lines.unshift(`${labels[cat] || cat}:`);
  }
  return lines.join(' ');
}
function answerAppQuestion(question, lang) {
  const q = String(question || '');
  if (!q.trim()) return null;
  const help = appHelpFor(lang);
  const extra = SUPPORT_EXTRA[normalizeLanguage(lang, 'ar')] || SUPPORT_EXTRA.en;
  if (REGISTER_RE.test(q) && WORKER_RE.test(q)) return help.register;
  if (REGISTER_RE.test(q) && CUSTOMER_RE.test(q)) return help.registerCustomer || help.register;
  if (BOOKING_RE.test(q) && /(كيف|كيفاش|واش|how|comment|como|come|wie|nasıl|حجز|احجز)/i.test(q)) return help.booking;
  if (COUNTRY_RE.test(q)) return extra.country;
  if (SUPPORT_PRICE_RE.test(q)) return supportPriceReply(q, lang);
  if (SUPPORT_WORKER_RE.test(q)) return supportWorkerReply(q, lang);
  if (SUPPORT_PROBLEM_RE.test(q)) return extra.problem;
  if (SUPPORT_LESSON_RE.test(q)) return extra.lesson;
  if (PAYMENT_RE.test(q) && /(كيف|كيفاش|واش|هل|how|comment|is|are|دفع|سعر|prix|payment|pay)/i.test(q)) return help.payment;
  if (CONTACT_RE.test(q)) return help.contact;
  if (TIME_RE.test(q)) return help.time;
  if (/(khadamati|خدماتي|تطبيق|app|application|what is|comment|كيفاش|شنو|what does)/i.test(q)) return help.app;
  return null;
}
function backgroundFor(question) {
  const q = String(question || '');
  const wantsChange = /(بدل|بدّل|غير|غيّر|change|changer|cambiar|cambia|wechsel|değiştir|trocar)/i.test(q);
  const mentionsBackground = /(خلفية|خلفيات|background|fond|fondo|sfondo|hintergrund|fundo)/i.test(q);
  if (!wantsChange || !mentionsBackground) return null;
  const map = [
    ['algeria', /(الجزائر|algeria|algérie|algerie)/i],
    ['desert', /(صحراء|desert|désert|sahara|sand|رمل)/i],
    ['sea', /(بحر|sea|mer|méditerran|mediterran|ocean|محيط)/i],
    ['mountains', /(جبال|mountain|montagne|atlas|أطلس)/i],
    ['night', /(ليل|night|nuit|noche|notte|nacht|gece|noite|نجوم)/i],
    ['islamic', /(إسلام|اسلام|islam|geometr|zellige|زخرف|نقش)/i],
    ['gradient', /(تدرج|gradient|dégradé|degrade|modern|عصري)/i],
    ['morocco', /(المغرب|morocco|maroc)/i],
    ['tunisia', /(تونس|tunisia|tunisie)/i],
    ['egypt', /(مصر|egypt|égypte|egypte)/i],
    ['saudi', /(السعودية|saudi|arabie)/i],
    ['turkey', /(تركيا|turkey|turquie|türkiye)/i],
    ['france', /(فرنسا|france|français)/i],
    ['usa', /(أمريكا|امريكا|usa|united states|états-unis)/i],
    ['qatar', /(قطر|qatar)/i],
    ['uae', /(الإمارات|الامارات|uae|emirates|émirats)/i],
  ];
  for (const [id, re] of map) if (re.test(q)) return id;
  return 'next';
}
function backgroundReply(lang, id) {
  const labels = BACKGROUND_LABELS[normalizeLanguage(lang, 'ar')] || BACKGROUND_LABELS.en;
  const label = labels[id] || labels.gradient;
  const replies = {
    ar: `تم تبديل الخلفية إلى ${label}. الخلفية محفوظة على جهازك، وتقدر ترجع للأصلية من «حسابي» → «تغيير الخلفية».`,
    fr: `Le fond a été changé en « ${label} ». Il est enregistré sur votre appareil ; revenez au fond original depuis «حسابي» → «تغيير الخلفية».`,
    en: `Background changed to ${label}. It is saved on your device; restore the original from «حسابي» → «تغيير الخلفية».`,
    es: `Fondo cambiado a ${label}. Se guardó en tu dispositivo; puedes volver al original desde «حسابي» → «تغيير الخلفية».`,
    de: `Hintergrund geändert zu ${label}. Er ist auf Ihrem Gerät gespeichert; zum Original zurück über «حسابي» → «تغيير الخلفية».`,
    it: `Sfondo cambiato in ${label}. È salvato sul dispositivo; puoi tornare all’originale da «حسابي» → «تغيير الخلفية».`,
    tr: `Arka plan ${label} olarak değiştirildi. Cihazınızda kaydedildi; «حسابي» → «تغيير الخلفية» ile orijinale dönebilirsiniz.`,
    pt: `Fundo alterado para ${label}. Foi guardado no dispositivo; pode voltar ao original em «حسابي» → «تغيير الخلفية».`,
  };
  return replies[normalizeLanguage(lang, 'ar')] || replies.en;
}
