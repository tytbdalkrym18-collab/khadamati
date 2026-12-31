// Built-in Netlify Functions server for Khadamati (100% free, runs inside Netlify — no external Replit server).
// Handles /api/* including direct admin login for khadamati.dz.admin@gmail.com.

import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { runAI } = require('../../public/api/ai-core.js');
const KhAvatar = require('../../public/avatar-kit.js');
const { EdgeTTS } = require('node-edge-tts');
import { WORLD_COUNTRIES } from '../../public/world-data.js';
import { renderProfilePage, renderMissingProfile, decodeProfilePayload } from './profile-page.mjs';

const SITE_URL = 'https://khadamati-one-pro.vercel.app';
const SEO_WILAYAS = [["adrar", "أدرار"], ["chlef", "الشلف"], ["laghouat", "الأغواط"], ["oum-el-bouaghi", "أم البواقي"], ["batna", "باتنة"], ["bejaia", "بجاية"], ["biskra", "بسكرة"], ["bechar", "بشار"], ["blida", "البليدة"], ["bouira", "البويرة"], ["tamanrasset", "تمنراست"], ["tebessa", "تبسة"], ["tlemcen", "تلمسان"], ["tiaret", "تيارت"], ["tizi-ouzou", "تيزي وزو"], ["alger", "الجزائر"], ["djelfa", "الجلفة"], ["jijel", "جيجل"], ["setif", "سطيف"], ["saida", "سعيدة"], ["skikda", "سكيكدة"], ["sidi-bel-abbes", "سيدي بلعباس"], ["annaba", "عنابة"], ["guelma", "قالمة"], ["constantine", "قسنطينة"], ["medea", "المدية"], ["mostaganem", "مستغانم"], ["msila", "المسيلة"], ["mascara", "معسكر"], ["ouargla", "ورقلة"], ["oran", "وهران"], ["el-bayadh", "البيض"], ["illizi", "إليزي"], ["bordj-bou-arreridj", "برج بوعريريج"], ["boumerdes", "بومرداس"], ["el-tarf", "الطارف"], ["tindouf", "تندوف"], ["tissemsilt", "تيسمسيلت"], ["el-oued", "الوادي"], ["khenchela", "خنشلة"], ["souk-ahras", "سوق أهراس"], ["tipaza", "تيبازة"], ["mila", "ميلة"], ["ain-defla", "عين الدفلى"], ["naama", "النعامة"], ["ain-temouchent", "عين تموشنت"], ["ghardaia", "غرداية"], ["relizane", "غليزان"], ["timimoun", "تيميمون"], ["bordj-badji-mokhtar", "برج باجي مختار"], ["ouled-djellal", "أولاد جلال"], ["beni-abbes", "بني عباس"], ["in-salah", "عين صالح"], ["in-guezzam", "عين قزام"], ["touggourt", "تقرت"], ["djanet", "جانت"], ["el-mghair", "المغير"], ["el-meniaa", "المنيعة"]];
const SEO_PROFESSIONS = [["sabbak", "سباك"], ["kahrabai", "كهربائي"], ["najjar", "نجار"], ["dahhan", "دهان"], ["mikaniki", "ميكانيكي"], ["takif", "تكييف"], ["banna", "بناء"], ["ballat", "بلاط"], ["haddad", "حداد"], ["hallaq", "حلاق"], ["khayyat", "خياط"], ["tabbakh", "طباخ"], ["mousawwir", "مصور"], ["mubarmij", "مبرمج"], ["fallah", "فلاح"], ["saiq", "سائق"], ["ustad", "أستاذ"], ["tabib", "طبيب"], ["muhami", "محامي"], ["tandif", "تنظيف"]];
const ADMIN_EMAIL = 'khadamati.dz.admin@gmail.com';
const ADMIN_TOKEN_SECRET = 'khadamati-admin-session-v1';
const ADMIN_TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
const ADMIN_SESSION_COOKIE = 'khadamati_admin_session';
const ADMIN_CREDENTIAL_COOKIE = 'khadamati_admin_credential';
const ADMIN_PASSWORD_ENV = String(process.env.ADMIN_PASSWORD || process.env.ADMIN_PASS || process.env.KHADAMATI_ADMIN_PASSWORD || '').trim();
const ADMIN_MAX_FAILURES = 5;
const ADMIN_LOCK_MS = 15 * 60 * 1000;
const adminAttempts = new Map();
const revokedAdminTokens = new Set();

const DEFAULT_WORKERS = [];

// Shared public directory: npoint.io JSON document (free, no server key needed).
// Only public profile fields are stored; phone/email are never written there.
const SHARED_STORE_API = 'https://api.npoint.io/7bda64fc71e4483a2b7f';
const SHARED_STORE_EDIT = 'https://www.npoint.io/documents/7bda64fc71e4483a2b7f';
let sharedStoreCache = { at: 0, workers: [], shops: [], products: [], reviews: [], requests: [], offers: [], messages: [], raw: "" };
let sharedWriteChain = Promise.resolve();

function isAdrarOutsideAlgeria(city, countryCode) {
  return /(^|\s)(أدرار|ادرار|adrar)(\s|$)/i.test(String(city || '').trim()) && String(countryCode || 'DZ').toUpperCase() !== 'DZ';
}

function professionAvatarUrl(profession) {
  try {
    return KhAvatar.professionAvatar(profession || 'مهنة');
  } catch (_error) {
    return '';
  }
}

function publicPhotoUrl(value, profession, hidden) {
  const raw = String(value || '').trim();
  const usable = /^data:image\//i.test(raw) || /^https?:\/\//i.test(raw) || raw.startsWith('/');
  if (hidden || !usable) return professionAvatarUrl(profession);
  return raw.slice(0, 900000);
}

function safeClock(value, fallback) {
  const match = String(value || '').match(/^([01]?\d|2[0-3]):([0-5]\d)$/);
  if (!match) return fallback;
  return `${match[1].padStart(2, '0')}:${match[2]}`;
}

function safeOpenDays(value) {
  const list = Array.isArray(value) ? value.map(Number).filter((day) => Number.isInteger(day) && day >= 0 && day <= 6) : [];
  return list.length ? Array.from(new Set(list)).sort((a, b) => a - b) : [0, 1, 2, 3, 4, 5, 6];
}

function safeCoord(value, min, max) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= min && number <= max ? Number(number.toFixed(6)) : null;
}

function safePhotoList(value) {
  const list = Array.isArray(value) ? value : [];
  return list.map((item) => String(item || '').trim())
    .filter((item) => /^data:image\//i.test(item) || /^https?:\/\//i.test(item) || item.startsWith('/'))
    .map((item) => item.slice(0, 900000))
    .slice(0, 6);
}

function profileIsTrusted(item) {
  if (!item) return false;
  const photos = safePhotoList(item.beforePhotos).length + safePhotoList(item.afterPhotos).length;
  const hasPhoto = Boolean(String(item.photoUrl || item.photo || item.logo || '').trim() || photos);
  const completeDescription = String(item.description || '').trim().length >= 12;
  const hasHours = Boolean(item.openFrom && item.openTo);
  const rating = Number(item.rating || 0);
  const count = Number(item.reviewCount || 0);
  return Boolean(hasPhoto && completeDescription && hasHours && rating >= 4.5 && count >= 3);
}

function publicReview(review) {
  if (!review || review.hidden) return null;
  return {
    id: review.id,
    targetType: review.targetType,
    targetId: String(review.targetId || ''),
    requestType: review.requestType || '',
    rating: Math.max(1, Math.min(5, Number(review.rating || 5))),
    text: String(review.text || '').slice(0, 500),
    customerName: String(review.customerName || 'زبون').slice(0, 60),
    createdAt: review.createdAt || '',
  };
}

function reviewSummary(targetType, targetId, reviews) {
  const list = (Array.isArray(reviews) ? reviews : []).filter((review) => !review.hidden
    && String(review.targetType || '') === String(targetType || '')
    && String(review.targetId || '') === String(targetId || ''));
  const count = list.length;
  const average = count ? Number((list.reduce((sum, review) => sum + Number(review.rating || 0), 0) / count).toFixed(1)) : 0;
  return { average, count, reviews: list.slice().sort((a, b) => (Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0)).slice(0, 20).map(publicReview).filter(Boolean) };
}

function minutesFromClock(value) {
  const match = String(value || '').match(/^([01]?\d|2[0-3]):([0-5]\d)$/);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

function isOpenAt(item, nowValue) {
  if (!item || item.openNow === false) return false;
  const now = nowValue instanceof Date ? nowValue : new Date();
  const days = safeOpenDays(item.openDays);
  if (!days.includes(now.getDay())) return false;
  const from = minutesFromClock(item.openFrom);
  const to = minutesFromClock(item.openTo);
  if (from === null || to === null) return true;
  const current = now.getHours() * 60 + now.getMinutes();
  return to >= from ? current >= from && current <= to : current >= from || current <= to;
}

const VOICE_PROFESSIONS = [
  { key: 'سباك', aliases: ['سباك', 'سباكة', 'سباكا', 'plombier', 'plumber', 'plumbing', 'fuite', 'تسرب', 'يسيل', 'الماء راه يسيل'] },
  { key: 'كهربائي', aliases: ['كهربائي', 'كهرباء', 'électricien', 'electricien', 'electrician', 'electricity', 'ضوء', 'الضو', 'قاطع'] },
  { key: 'ميكانيكي', aliases: ['ميكانيكي', 'ميكانيك', 'mécanicien', 'mecanicien', 'mechanic', 'سيارة', 'voiture', 'car'] },
  { key: 'حلاق', aliases: ['حلاق', 'حلاقة', 'coiffeur', 'barber', 'haircut'] },
  { key: 'نجار', aliases: ['نجار', 'نجارة', 'menuisier', 'carpenter', 'wood'] },
  { key: 'نقاش', aliases: ['نقاش', 'صباغ', 'peintre', 'painter'] },
  { key: 'تكييف', aliases: ['تكييف', 'مكيف', 'climatisation', 'climatiseur', 'air conditioner', 'ac'] },
  { key: 'توصيل', aliases: ['توصيل', 'livraison', 'delivery', 'livreur'] },
  { key: 'طباخ', aliases: ['طباخ', 'cuisinier', 'cook', 'cuisine'] },
  { key: 'خياط', aliases: ['خياط', 'خياطة', 'couturier', 'tailor'] },
  { key: 'مبرمج', aliases: ['مبرمج', 'برمجة', 'développeur', 'developpeur', 'developer', 'programmeur'] },
  { key: 'طبيب', aliases: ['طبيب', 'médecin', 'medecin', 'doctor'] },
  { key: 'صيدلية', aliases: ['صيدلية', 'pharmacie', 'pharmacy', 'دواء'] },
  { key: 'قفل', aliases: ['قفل', 'أقفال', 'serrurier', 'locksmith', 'serrure'] },
  { key: 'أستاذ', aliases: ['أستاذ', 'مدرس', 'professeur', 'teacher'] },
  { key: 'سائق', aliases: ['سائق', 'شوفور', 'chauffeur', 'driver'] },
  { key: 'فلاح', aliases: ['فلاح', 'agriculteur', 'farmer'] },
  { key: 'غسيل السيارات', aliases: ['غسيل السيارات', 'lavage', 'car wash'] }
];

const WILAYA_ALIASES = [
  ['أدرار', 'adrar'], ['الشلف', 'chlef'], ['الأغواط', 'laghouat'], ['أم البواقي', 'oum el bouaghi'],
  ['باتنة', 'batna'], ['بجاية', 'bejaia'], ['بسكرة', 'biskra'], ['بشار', 'bechar'], ['البليدة', 'blida'],
  ['البويرة', 'bouira'], ['تمنراست', 'tamanrasset'], ['تبسة', 'tebessa'], ['تلمسان', 'tlemcen'],
  ['تيارت', 'tiaret'], ['تيزي وزو', 'tizi ouzou'], ['الجزائر', 'alger', 'algiers'], ['الجلفة', 'djelfa'],
  ['جيجل', 'jijel'], ['سطيف', 'setif'], ['سعيدة', 'saida'], ['سكيكدة', 'skikda'], ['سيدي بلعباس', 'sidi bel abbes'],
  ['عنابة', 'annaba'], ['قالمة', 'guelma'], ['قسنطينة', 'constantine'], ['المدية', 'medea'], ['مستغانم', 'mostaganem'],
  ['المسيلة', 'm sila', 'msila'], ['معسكر', 'mascara'], ['ورقلة', 'ouargla'], ['وهران', 'oran'], ['البيض', 'el bayadh'],
  ['إليزي', 'illizi'], ['برج بوعريريج', 'bordj bou arreridj'], ['بومرداس', 'boumerdes'], ['الطارف', 'el tarf'],
  ['تندوف', 'tindouf'], ['تيسمسيلت', 'tissemsilt'], ['الوادي', 'el oued'], ['خنشلة', 'khenchela'], ['سوق أهراس', 'souk ahras'],
  ['تيبازة', 'tipaza'], ['ميلة', 'mila'], ['عين الدفلى', 'ain defla'], ['النعامة', 'naama'], ['عين تموشنت', 'ain temouchent'],
  ['غرداية', 'ghardaia'], ['غليزان', 'relizane'], ['تيميمون', 'timimoun'], ['برج باجي مختار', 'bordj badji mokhtar'],
  ['أولاد جلال', 'ouled djellal'], ['بني عباس', 'beni abbes'], ['عين صالح', 'in salah'], ['عين قزام', 'in guezzam'],
  ['تقرت', 'touggourt'], ['جانت', 'djanet'], ['المغير', 'el mghair'], ['المنيعة', 'el meniaa']
];

function voiceLanguage(text) {
  const value = String(text || '');
  if (/[\u0600-\u06FF]/.test(value)) return 'ar';
  if (/\b(bonjour|merci|plombier|fuite|maison|besoin|cherche|svp|salut|électricien|electricien)\b/i.test(value)) return 'fr';
  if (/\b(hello|please|need|looking|plumber|leak|electrician|house)\b/i.test(value)) return 'en';
  return 'ar';
}

function parseVoiceOrder(text, body = {}) {
  const raw = String(text || '').trim().slice(0, 1600);
  const lower = raw.toLowerCase();
  const profession = VOICE_PROFESSIONS.find((entry) => entry.aliases.some((alias) => lower.includes(alias.toLowerCase()))) || null;
  let wilaya = String(body.wilaya || '').trim();
  if (!wilaya) {
    const found = WILAYA_ALIASES.find(([name, ...aliases]) => aliases.concat(name).some((alias) => lower.includes(alias.toLowerCase())));
    if (found) wilaya = found[0];
  }
  const commune = String(body.commune || '').trim().slice(0, 80);
  const problem = raw.replace(/\s+/g, ' ').slice(0, 900);
  return {
    text: raw,
    profession: profession ? profession.key : String(body.profession || '').trim().slice(0, 100),
    wilaya,
    commune,
    countryCode: String(body.countryCode || 'DZ').toUpperCase().slice(0, 2),
    problem,
    language: body.language || voiceLanguage(raw),
  };
}

function voiceAnswer(parsed, matches, missing, language) {
  const lang = language || parsed.language || 'ar';
  if (missing.length) {
    const questions = {
      ar: { profession: 'واش الخدمة اللي تحتاجها؟ سباك، كهربائي، ميكانيكي، ولا حاجة أخرى؟', wilaya: 'في أي ولاية ولا بلدية راك؟', name: 'شنو اسمك؟', phone: 'كيفاش نتواصلو معاك؟' },
      fr: { profession: 'Quel service cherchez-vous ? Plombier, électricien, mécanicien ou autre ?', wilaya: 'Dans quelle wilaya ou commune êtes-vous ?', name: 'Comment vous appelez-vous ?', phone: 'Comment peut-on vous joindre ?' },
      en: { profession: 'Which service do you need? Plumber, electrician, mechanic or another?', wilaya: 'Which wilaya or commune are you in?', name: 'What is your name?', phone: 'How can we contact you?' },
    };
    const copy = questions[lang] || questions.ar;
    return missing.map((key) => copy[key]).filter(Boolean).join(' ');
  }
  if (!matches.length) return lang === 'fr' ? 'ما لقيتش مهني مفتوح درك في هذي المنطقة. انا نقدر نوسع البحث.' : lang === 'en' ? 'I did not find an open professional in this area right now. I can widen the search.' : 'ما لقيتش مهني مفتوح درك في هذي المنطقة. نقدر نوسع البحث.';
  return lang === 'fr' ? `لقيت لك ${matches.length} مهني مناسب، أولهم ${matches[0].name}. راجع القائمة وأكد الطلب.` : lang === 'en' ? `I found ${matches.length} matching professionals, starting with ${matches[0].name}. Review the list and confirm.` : `لقيت لك ${matches.length} مهني مناسب، أولهم ${matches[0].name}. راجع القائمة وأكد الطلب.`;
}

function normalizeRequestStatus(value) {
  const key = String(value || '').toLowerCase();
  if (['accepted', 'قبل', 'مقبول'].includes(key)) return 'accepted';
  if (['on_the_way', 'on-the-way', 'coming', 'راه جاي', 'في الطريق'].includes(key)) return 'on_the_way';
  if (['done', 'completed', 'كمل', 'مكتمل', 'تم'].includes(key)) return 'done';
  if (['cancelled', 'canceled', 'cancel', 'تلغى', 'ملغي'].includes(key)) return 'cancelled';
  return 'new';
}

function publicRequest(request) {
  if (!request) return null;
  return {
    id: request.id,
    kind: request.kind || 'voice',
    profession: request.profession || '',
    wilaya: request.wilaya || '',
    commune: request.commune || '',
    countryCode: request.countryCode || 'DZ',
    problem: request.problem || '',
    photo: request.photo || '',
    customerName: request.customerName || '',
    status: normalizeRequestStatus(request.status),
    matched: Array.isArray(request.matched) ? request.matched : [],
    order: request.order ? {
      id: String(request.order.id || ''),
      productId: String(request.order.productId || ''),
      productName: String(request.order.productName || '').slice(0, 120),
      quantity: Math.max(1, Number(request.order.quantity || 1)),
      note: String(request.order.note || '').slice(0, 600),
      price: Math.max(0, Number(request.order.price || 0)),
      wilaya: String(request.order.wilaya || '').slice(0, 80),
    } : null,
    createdAt: request.createdAt || '',
    updatedAt: request.updatedAt || '',
    completedAt: request.completedAt || '',
    reviewId: request.reviewId || '',
    lastMessageAt: request.lastMessageAt || '',
    unreadForCustomer: Boolean(request.customerUnread),
    unreadForOwner: Boolean(request.ownerUnread),
  };
}

// Backwards-compatible name used by older clients.
function publicVoiceRequest(request) {
  return publicRequest(request);
}

function requestTokenFrom(event, body, query) {
  const headers = event.headers || {};
  return String(headers['x-request-token'] || headers['X-Request-Token'] || (body && body.requestToken) || (query && query.token) || '').trim();
}

function requestActor(document, request, event, body, query) {
  const token = requestTokenFrom(event, body, query);
  const ownerKey = String((body && body.ownerKey) || (query && query.ownerKey) || '').trim();
  const shopToken = String(shopTokenFrom(event) || (body && body.shopToken) || (query && query.shopToken) || '').trim();
  const isCustomer = Boolean(token && request.customerTokenHash && simpleHash(token) === String(request.customerTokenHash));
  const workerIds = ownerKey
    ? document.workers.filter((worker) => String(worker.ownerKey || '') === ownerKey).map((worker) => String(worker.id))
    : [];
  const shopIds = shopToken
    ? document.shops.filter((shop) => String(shop.ownerTokenHash || '') === simpleHash(shopToken)).map((shop) => String(shop.id))
    : [];
  const isOwner = (request.matched || []).some((match) => (
    match.type === 'worker' && workerIds.includes(String(match.id))
  ) || (
    match.type === 'shop' && shopIds.includes(String(match.id))
  ));
  const isAdmin = hasValidAdminToken(event);
  return {
    token,
    ownerKey,
    shopToken,
    isCustomer,
    isOwner,
    isAdmin,
    senderType: isCustomer ? 'customer' : (isOwner ? ((request.matched || []).find((match) => match.type === 'shop') ? 'shop' : 'worker') : 'admin'),
  };
}

function maskPhoneText(value) {
  return String(value || '')
    .replace(/(?:\+?213|0)[\s.-]?[5-7](?:[\s.-]?\d){8}/g, '••••••••••')
    .replace(/\b\d{9,15}\b/g, '••••••••••')
    .slice(0, 1200);
}

function publicMessage(message) {
  if (!message || message.hidden) return null;
  return {
    id: message.id,
    requestId: message.requestId,
    senderType: message.senderType,
    text: maskPhoneText(message.text),
    createdAt: message.createdAt || '',
  };
}


function publicDirectoryWorker(worker, options = {}) {
  if (!worker) return null;
  const profession = String(worker.profession || worker.category || 'مهنة').slice(0, 100);
  const photoHidden = worker.photoHidden === true;
  return {
    id: worker.id,
    name: String(worker.name || '').slice(0, 100),
    category: String(worker.category || worker.profession || 'مهنة').slice(0, 100),
    profession,
    city: String(worker.city || '').slice(0, 80),
    countryCode: String(worker.countryCode || 'DZ').toUpperCase().slice(0, 2),
    priceDzd: Math.max(0, Number(worker.priceDzd || 0)),
    rating: Number(worker.rating || 5),
    reviewCount: Number(worker.reviewCount || 0),
    topListing: Boolean(worker.topListing),
    photoUrl: publicPhotoUrl(worker.photoUrl, profession, photoHidden),
    photoHidden,
    description: String(worker.description || '').slice(0, 1200),
    ownerKey: String(worker.ownerKey || '').slice(0, 80),
    feePaid: true,
    openNow: worker.openNow !== false,
    openFrom: safeClock(worker.openFrom, '08:00'),
    openTo: safeClock(worker.openTo, '20:00'),
    openDays: safeOpenDays(worker.openDays),
    hoursNote: String(worker.hoursNote || '').slice(0, 160),
    lat: safeCoord(worker.lat, -90, 90),
    lng: safeCoord(worker.lng, -180, 180),
    beforePhotos: safePhotoList(worker.beforePhotos),
    afterPhotos: safePhotoList(worker.afterPhotos),
    trusted: profileIsTrusted(worker),
    completedCount: Math.max(0, Number(worker.completedCount || 0)),
    createdAt: worker.createdAt || new Date().toISOString(),
  };
}

async function readSharedDocument(force) {
  if (!force && Date.now() - sharedStoreCache.at < 15000 && sharedStoreCache.raw) return sharedStoreCache;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch(`${SHARED_STORE_API}?ts=${Date.now()}-${attempt}`, {
        cache: 'no-store',
        headers: { accept: 'application/json', 'user-agent': 'Khadamati/1.0' },
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error(`shared store ${response.status}`);
      const raw = await response.text();
      const data = raw ? JSON.parse(raw) : {};
      const workers = Array.isArray(data && data.workers) ? data.workers.map(publicDirectoryWorker).filter(Boolean) : [];
      const shops = Array.isArray(data && data.shops) ? data.shops.filter((item) => item && item.id) : [];
      const products = Array.isArray(data && data.products) ? data.products.filter((item) => item && item.id && item.shopId) : [];
      const reviews = Array.isArray(data && data.reviews) ? data.reviews.filter((item) => item && item.id) : [];
      const requests = Array.isArray(data && data.requests) ? data.requests.filter((item) => item && item.id) : [];
      const offers = Array.isArray(data && data.offers) ? data.offers.filter((item) => item && item.id) : [];
      const messages = Array.isArray(data && data.messages) ? data.messages.filter((item) => item && item.id) : [];
      sharedStoreCache = { at: Date.now(), raw, workers, shops, products, reviews, requests, offers, messages };
      return sharedStoreCache;
    } catch (error) {
      if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 350));
      else console.warn('shared store read failed', error && error.message);
    }
  }
  return sharedStoreCache;
}

async function readSharedWorkers(force) {
  return (await readSharedDocument(force)).workers;
}

async function mutateSharedDocument(mutator) {
  sharedWriteChain = sharedWriteChain.then(async () => {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const current = await readSharedDocument(true);
      const next = mutator(current) || current;
      const document = {
        version: 1,
        workers: Array.isArray(next.workers) ? next.workers : [],
        shops: Array.isArray(next.shops) ? next.shops : [],
        products: Array.isArray(next.products) ? next.products : [],
        reviews: Array.isArray(next.reviews) ? next.reviews : [],
        requests: Array.isArray(next.requests) ? next.requests : [],
        offers: Array.isArray(next.offers) ? next.offers : [],
        messages: Array.isArray(next.messages) ? next.messages : [],
      };
      const original = sharedStoreCache.raw || JSON.stringify({ version: 2, workers: current.workers, shops: current.shops, products: current.products, reviews: current.reviews, requests: current.requests, offers: current.offers || [], messages: current.messages || [] });
      const contents = JSON.stringify(document);
      if (contents === original) return true;
      try {
        const response = await fetch(SHARED_STORE_EDIT, {
          method: 'PATCH',
          headers: { 'content-type': 'application/json', 'user-agent': 'Khadamati/1.0' },
          body: JSON.stringify({ contents, originalContents: original }),
          signal: AbortSignal.timeout(8000),
        });
        if (!response.ok) throw new Error(`shared store write ${response.status}`);
        sharedStoreCache = { at: Date.now(), raw: contents, workers: document.workers, shops: document.shops, products: document.products, reviews: document.reviews, requests: document.requests, offers: document.offers, messages: document.messages };
        return true;
      } catch (error) {
        console.warn(`shared store write attempt ${attempt + 1} failed`, error && error.message);
        if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 300 * (attempt + 1)));
      }
    }
    return false;
  }).catch((error) => {
    console.warn('shared store write failed', error && error.message);
    return false;
  });
  return sharedWriteChain;
}

async function saveSharedWorker(worker) {
  const publicWorker = publicDirectoryWorker(worker, { includeUnpaid: true });
  if (!publicWorker) return false;
  const saved = await mutateSharedDocument((current) => {
    const key = String(publicWorker.ownerKey || '');
    const next = [
      publicWorker,
      ...current.workers.filter((item) => String(item.id) !== String(publicWorker.id)
        && (!key || String(item.ownerKey || '') !== key)),
    ].slice(0, 250);
    return { ...current, workers: next };
  });
  if (!saved) return false;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const fresh = await readSharedDocument(true);
    if ((fresh.workers || []).some((item) => String(item.id) === String(publicWorker.id)
      || (publicWorker.ownerKey && String(item.ownerKey || '') === String(publicWorker.ownerKey)))) return true;
    if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 250));
  }
  return false;
}

async function removeSharedWorker(id, ownerKey) {
  return mutateSharedDocument((current) => {
    const next = current.workers.filter((item) => String(item.id) !== String(id)
      && (!ownerKey || String(item.ownerKey || '') !== String(ownerKey)));
    if (next.length === current.workers.length) return current;
    return { ...current, workers: next };
  });
}

function sharedShopRecord(shop) {
  if (!shop || !shop.id) return null;
  return {
    id: String(shop.id).slice(0, 100),
    name: String(shop.name || '').slice(0, 100),
    photo: String(shop.photo || shop.logo || '').slice(0, 900000),
    logo: String(shop.logo || shop.photo || '').slice(0, 900000),
    category: String(shop.category || 'أخرى').slice(0, 80),
    wilaya: String(shop.wilaya || '').slice(0, 80),
    commune: String(shop.commune || '').slice(0, 80),
    description: String(shop.description || '').slice(0, 1200),
    rating: Math.max(0, Math.min(5, Number(shop.rating || 5))),
    reviewCount: Math.max(0, Number(shop.reviewCount || 0)),
    ownerTokenHash: String(shop.ownerTokenHash || '').slice(0, 80),
    openNow: shop.openNow !== false,
    openFrom: safeClock(shop.openFrom, '08:00'),
    openTo: safeClock(shop.openTo, '20:00'),
    openDays: safeOpenDays(shop.openDays),
    hoursNote: String(shop.hoursNote || '').slice(0, 160),
    lat: safeCoord(shop.lat, -90, 90),
    lng: safeCoord(shop.lng, -180, 180),
    beforePhotos: safePhotoList(shop.beforePhotos),
    afterPhotos: safePhotoList(shop.afterPhotos),
    trusted: profileIsTrusted(shop),
    completedCount: Math.max(0, Number(shop.completedCount || 0)),
    createdAt: shop.createdAt || new Date().toISOString(),
  };
}

function sharedProductRecord(product) {
  if (!product || !product.id || !product.shopId) return null;
  const images = Array.isArray(product.images)
    ? product.images.map((item) => String(item || '').slice(0, 900000)).filter(Boolean).slice(0, 8)
    : [];
  const image = String(product.image || images[0] || '').slice(0, 900000);
  return {
    id: String(product.id).slice(0, 100),
    shopId: String(product.shopId).slice(0, 100),
    name: String(product.name || '').slice(0, 120),
    price: Math.max(0, Number(product.price || 0)),
    oldPrice: product.oldPrice ? Math.max(0, Number(product.oldPrice)) : null,
    description: String(product.description || '').slice(0, 1200),
    category: String(product.category || 'أخرى').slice(0, 80),
    quantity: Math.max(0, Number(product.quantity ?? 1)),
    soldOut: Boolean(product.soldOut),
    image,
    images: images.length ? images : (image ? [image] : []),
    emoji: String(product.emoji || '').slice(0, 20),
    createdAt: product.createdAt || new Date().toISOString(),
  };
}

async function readSharedShops(force) {
  return (await readSharedDocument(force)).shops;
}

async function readSharedProducts(force) {
  return (await readSharedDocument(force)).products;
}

async function readSharedReviews(force) {
  return (await readSharedDocument(force)).reviews;
}

async function readSharedRequests(force) {
  return (await readSharedDocument(force)).requests;
}

async function saveSharedReview(review) {
  if (!review || !review.id) return false;
  return mutateSharedDocument((current) => ({
    ...current,
    reviews: [review, ...current.reviews.filter((item) => String(item.id) !== String(review.id))].slice(0, 500),
  }));
}

async function saveSharedRequest(request) {
  if (!request || !request.id) return false;
  return mutateSharedDocument((current) => ({
    ...current,
    requests: [request, ...current.requests.filter((item) => String(item.id) !== String(request.id))].slice(0, 250),
  }));
}

async function saveSharedMessage(message) {
  if (!message || !message.id || !message.requestId) return false;
  return mutateSharedDocument((current) => ({
    ...current,
    messages: [message, ...current.messages.filter((item) => String(item.id) !== String(message.id))].slice(0, 2000),
  }));
}

async function saveSharedOffer(offer) {
  if (!offer || !offer.id) return false;
  return mutateSharedDocument((current) => ({
    ...current,
    offers: [offer, ...current.offers.filter((item) => String(item.id) !== String(offer.id))].slice(0, 500),
  }));
}

async function deleteSharedOffer(id) {
  return mutateSharedDocument((current) => ({
    ...current,
    offers: current.offers.filter((item) => String(item.id) !== String(id)),
  }));
}

async function saveSharedShop(shop) {
  const record = sharedShopRecord(shop);
  if (!record) return false;
  return mutateSharedDocument((current) => ({
    ...current,
    shops: [record, ...current.shops.filter((item) => String(item.id) !== String(record.id))],
  }));
}

async function deleteSharedShop(id) {
  return mutateSharedDocument((current) => ({
    ...current,
    shops: current.shops.filter((item) => String(item.id) !== String(id)),
    products: current.products.filter((item) => String(item.shopId) !== String(id)),
  }));
}

async function saveSharedProduct(product) {
  const record = sharedProductRecord(product);
  if (!record) return false;
  return mutateSharedDocument((current) => ({
    ...current,
    products: [record, ...current.products.filter((item) => String(item.id) !== String(record.id))],
  }));
}

async function deleteSharedProduct(id) {
  return mutateSharedDocument((current) => ({
    ...current,
    products: current.products.filter((item) => String(item.id) !== String(id)),
  }));
}

async function directoryWorkers(force = false) {
  const shared = await readSharedWorkers(force);
  const sharedIds = new Set(shared.map((item) => String(item.id || '')));
  const localCutoff = Date.now() - 5 * 60 * 1000;
  const local = workers.filter((item) => sharedIds.has(String(item.id || ''))
    || (Date.parse(item.createdAt || '') || 0) > localCutoff);
  const merged = [];
  const seenIds = new Set();
  const seenOwners = new Set();
  for (const item of [...local, ...shared]) {
    const id = String(item.id || '');
    const ownerKey = String(item.ownerKey || '');
    if (!id || seenIds.has(id)) continue;
    if (ownerKey && seenOwners.has(ownerKey)) continue;
    seenIds.add(id);
    if (ownerKey) seenOwners.add(ownerKey);
    merged.push(item);
  }
  return merged;
}

// In-memory store per warm serverless instance (browser localStorage persists across cold starts).
let workers = [];
let bookings = [];
let warnings = [];
const securityEvents = [];
let platformFee = { smallFeeEnabled: false, smallFeeDzd: 100, paymentMethod: 'BaridiMob / CCP', updatedAt: new Date().toISOString() };
const accounts = new Map();
let timeOrganizerEntries = [];
let timeOrganizerSeq = 1;
let shops = [];
let shopProducts = [];
let shopOrders = [];
let shopSeq = 1;
// Work leads are created when a real customer request matches a professional
// or a shop order is placed. Contact details stay hidden until payment is
// confirmed by the admin. Registration itself is always free.
let workLeads = [];
let workSeq = 1;
const craftsmanFees = new Map();

// --- Security AI / moderation state -----------------------------------------
// Craftsman profiles (registered) used to detect similar/fake/duplicate accounts.
const craftProfiles = [];
// Worker ids that are blocked (fake/duplicate). Blocked craftsmen cannot enter,
// their service is removed from the marketplace and they cannot be booked.
const blockedWorkerIds = new Set();
const securityReports = [];
// Reviewed accounts (id -> 'approved' | 'blocked') so they stop showing as suspects.
const reviewedProfiles = new Map();
// Registration, profile visibility and craftsman AI are always free. The
// optional small fee is only attached to a real matched customer request.
function workFeeRequired() {
  return false;
}

// A lead is a real customer booking/request. Its customer name, phone, address
// and notes stay locked until the craftsman pays that lead or the admin confirms.
function leadFeeRequired() {
  return Boolean(platformFee.smallFeeEnabled);
}

// Once a professional pays for one matched customer request, every lead that
// was waiting for that same professional becomes readable.
function releaseWorkerLeads(workerId, status = 'paid') {
  const id = String(workerId || '');
  if (!id) return;
  const now = new Date().toISOString();
  workLeads.forEach((lead) => {
    if (lead.kind !== 'worker' || String(lead.workerId) !== id) return;
    lead.paymentStatus = status;
    lead.customerVisible = true;
    lead.updatedAt = now;
  });
}

function releaseWorkerLeadsForAll(status = 'not_required') {
  const now = new Date().toISOString();
  workLeads.forEach((lead) => {
    if (lead.kind !== 'worker') return;
    lead.paymentStatus = status;
    lead.paymentRequired = false;
    lead.feeDzd = 0;
    lead.customerVisible = true;
    lead.updatedAt = now;
  });
}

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
  const all = [...craftProfiles, ...workers.filter((w) => !w.ownerEmail).map((w) => ({
    id: `w-${w.id}`, workerId: w.id, name: w.name, phone: w.whatsappPhone || '',
    photoUrl: w.photoUrl || '', photoHidden: w.photoHidden === true,
    category: w.category, city: w.city,
  }))];
  const groups = { name: {}, phone: {}, photo: {} };
  all.forEach((p) => {
    const n = normKey(p.name);
    const ph = String(p.phone || '').replace(/\D/g, '');
    // Generated profession avatars are shared by design and must never count
    // as duplicate photos, otherwise hidden-photo profiles block each other.
    const img = p.photoHidden || /worker-plumber|placeholder|^data:image\/svg\+xml/i.test(p.photoUrl || '') ? '' : (p.photoUrl || '');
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

function isHttps(event) {
  return String((event.headers && (event.headers['x-forwarded-proto'] || event.headers['X-Forwarded-Proto'])) || '').toLowerCase() === 'https';
}

function cookieValue(event, name) {
  const raw = String((event.headers && (event.headers.cookie || event.headers.Cookie)) || '');
  for (const part of raw.split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    if (part.slice(0, index).trim() === name) return decodeURIComponent(part.slice(index + 1).trim());
  }
  return '';
}

function adminCredentialHash(password) {
  return createHash('sha256').update(`khadamati:${ADMIN_EMAIL}:${String(password || '')}`).digest('hex');
}

function safeEqualText(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && timingSafeEqual(left, right);
}

function clientIp(event) {
  const raw = String((event.headers && (event.headers['x-forwarded-for'] || event.headers['X-Forwarded-For'])) || 'unknown');
  return raw.split(',')[0].trim().slice(0, 80) || 'unknown';
}

function adminAttemptKey(event, email) {
  return `admin:${clientIp(event)}:${String(email || '').trim().toLowerCase()}`;
}

function adminLockSeconds(key) {
  const item = adminAttempts.get(key);
  if (!item) return 0;
  if (item.lockedUntil && item.lockedUntil > Date.now()) return Math.ceil((item.lockedUntil - Date.now()) / 1000);
  if (item.lockedUntil && item.lockedUntil <= Date.now()) {
    adminAttempts.delete(key);
    return 0;
  }
  return 0;
}

function adminRecordFailure(key) {
  const current = adminAttempts.get(key) || { count: 0, lockedUntil: 0 };
  current.count += 1;
  if (current.count >= ADMIN_MAX_FAILURES) current.lockedUntil = Date.now() + ADMIN_LOCK_MS;
  adminAttempts.set(key, current);
  return current.lockedUntil ? adminLockSeconds(key) : 0;
}

function adminClearFailures(key) {
  adminAttempts.delete(key);
}

function adminLockResponse(seconds) {
  const response = json(429, { ok: false, error: 'حاول بعد قليل', retryAfter: seconds });
  response.headers['Retry-After'] = String(seconds);
  return response;
}

function adminSessionCookie(token, event) {
  return `${ADMIN_SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(ADMIN_TOKEN_TTL_MS / 1000)}${isHttps(event) ? '; Secure' : ''}`;
}

function adminClearSessionCookie(event) {
  return `${ADMIN_SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${isHttps(event) ? '; Secure' : ''}`;
}

const USER_EMAIL_COOKIE = 'khadamati_user_email';
const USER_KEY_COOKIE = 'khadamati_user_key';

function userEmailCookie(email, event) {
  return `${USER_EMAIL_COOKIE}=${encodeURIComponent(String(email || '').toLowerCase())}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${isHttps(event) ? '; Secure' : ''}`;
}

function userKeyCookie(email, event) {
  return `${USER_KEY_COOKIE}=${encodeURIComponent(simpleHash(String(email || '').toLowerCase()))}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${isHttps(event) ? '; Secure' : ''}`;
}

function adminCredentialCookie(password, event) {
  return `${ADMIN_CREDENTIAL_COOKIE}=${encodeURIComponent(adminCredentialHash(password))}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(ADMIN_TOKEN_TTL_MS / 1000)}${isHttps(event) ? '; Secure' : ''}`;
}

function adminSessionResponse(event, payload, credentialPassword) {
  const response = json(200, payload);
  const cookies = [adminSessionCookie(adminTokenFor(ADMIN_EMAIL), event)];
  if (credentialPassword) cookies.push(adminCredentialCookie(credentialPassword, event));
  response.headers['Set-Cookie'] = cookies;
  return response;
}

function adminTokenFor(email) {
  const payload = Buffer.from(JSON.stringify({
    email,
    exp: Date.now() + ADMIN_TOKEN_TTL_MS,
    jti: randomBytes(12).toString('hex'),
  })).toString('base64url');
  const signature = createHmac('sha256', ADMIN_TOKEN_SECRET).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

function hasValidAdminToken(event) {
  const headers = event.headers || {};
  const cookie = cookieValue(event, ADMIN_SESSION_COOKIE);
  const raw = cookie || headers['x-admin-token'] || headers['X-Admin-Token'] || headers.authorization || headers.Authorization || '';
  const token = String(raw).replace(/^Bearer\s+/i, '').trim();
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return false;
  const expected = createHmac('sha256', ADMIN_TOKEN_SECRET).update(payload).digest('base64url');
  if (signature !== expected) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return data.email === ADMIN_EMAIL && Number(data.exp) > Date.now() && !revokedAdminTokens.has(data.jti);
  } catch {
    return false;
  }
}

function publicOffer(offer) {
  if (!offer || !offer.id) return null;
  const endsAt = offer.endsAt || offer.endDate || '';
  const endMs = Date.parse(endsAt);
  if (Number.isFinite(endMs) && endMs < Date.now()) return null;
  return {
    id: String(offer.id),
    ownerType: offer.ownerType === 'shop' ? 'shop' : 'worker',
    ownerId: String(offer.ownerId || ''),
    ownerName: String(offer.ownerName || '').slice(0, 100),
    profession: String(offer.profession || offer.category || '').slice(0, 100),
    category: String(offer.category || 'خدمة').slice(0, 80),
    wilaya: String(offer.wilaya || '').slice(0, 80),
    photo: String(offer.photo || '').slice(0, 900000),
    oldPrice: Math.max(0, Number(offer.oldPrice || 0)),
    newPrice: Math.max(0, Number(offer.newPrice || 0)),
    description: String(offer.description || '').slice(0, 400),
    endsAt,
    createdAt: offer.createdAt || '',
    link: `/${offer.ownerType === 'shop' ? 'shop' : 'worker'}/${encodeURIComponent(String(offer.ownerId || ''))}`,
  };
}

function offerIsActive(offer) {
  const end = Date.parse(offer && (offer.endsAt || offer.endDate || ''));
  return !Number.isFinite(end) || end >= Date.now();
}

function offerOwnerRecord(document, ownerType, ownerId) {
  if (ownerType === 'shop') return (document.shops || []).find((item) => String(item.id) === String(ownerId)) || null;
  return (document.workers || []).find((item) => String(item.id) === String(ownerId)) || null;
}

function publicShop(shop) {
  const { ownerTokenHash, phone, whatsapp, ...rest } = shop || {};
  return { ...rest, productCount: shopProducts.filter((p) => p.shopId === shop.id).length };
}

async function hydrateShopData(force) {
  const [sharedShops, sharedProducts] = await Promise.all([
    readSharedShops(force).catch(() => []),
    readSharedProducts(force).catch(() => []),
  ]);
  const mergedShops = [];
  const seenShops = new Set();
  const localShops = new Map(shops.map((item) => [String(item.id), item]));
  for (const remote of [...sharedShops, ...shops]) {
    const id = String(remote && remote.id || '');
    if (!id || seenShops.has(id)) continue;
    const local = localShops.get(id) || {};
    mergedShops.push({ ...local, ...remote, phone: local.phone || '', whatsapp: local.whatsapp || '' });
    seenShops.add(id);
  }
  const mergedProducts = [];
  const seenProducts = new Set();
  const localProducts = new Map(shopProducts.map((item) => [String(item.id), item]));
  for (const remote of [...sharedProducts, ...shopProducts]) {
    const id = String(remote && remote.id || '');
    if (!id || seenProducts.has(id)) continue;
    mergedProducts.push({ ...(localProducts.get(id) || {}), ...remote });
    seenProducts.add(id);
  }
  shops = mergedShops.sort((a, b) => (Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0));
  shopProducts = mergedProducts;
  return { shops, products: shopProducts };
}

function publicWorkerProfile(worker, options = {}) {
  if (!worker) return null;
  const profession = worker.profession || worker.category || '';
  return {
    id: worker.id,
    name: worker.name,
    category: worker.category,
    profession,
    city: worker.city,
    countryCode: worker.countryCode || 'DZ',
    priceDzd: worker.priceDzd,
    rating: worker.rating,
    reviewCount: worker.reviewCount,
    topListing: Boolean(worker.topListing),
    photoUrl: publicPhotoUrl(worker.photoUrl, profession, worker.photoHidden === true),
    photoHidden: worker.photoHidden === true,
    description: worker.description || '',
    openNow: worker.openNow !== false,
    openFrom: safeClock(worker.openFrom, '08:00'),
    openTo: safeClock(worker.openTo, '20:00'),
    openDays: safeOpenDays(worker.openDays),
    hoursNote: String(worker.hoursNote || '').slice(0, 160),
    lat: safeCoord(worker.lat, -90, 90),
    lng: safeCoord(worker.lng, -180, 180),
    beforePhotos: safePhotoList(worker.beforePhotos),
    afterPhotos: safePhotoList(worker.afterPhotos),
    trusted: profileIsTrusted(worker),
    completedCount: Math.max(0, Number(worker.completedCount || 0)),
    feePaid: true,
    aiEnabled: true,
    createdAt: worker.createdAt || '',
  };
}

function publicShopOrder(order) {
  if (!order) return null;
  const safe = {
    id: order.id, shopId: order.shopId, productId: order.productId, productName: order.productName,
    quantity: order.quantity, note: order.note, status: normalizeRequestStatus(order.status),
    requestId: order.requestId || '', paymentRequired: order.paymentRequired, paymentStatus: order.paymentStatus,
    customerVisible: Boolean(order.customerVisible), feeDzd: order.feeDzd,
    paymentMethod: order.paymentMethod, hasProof: Boolean(order.proof),
    createdAt: order.createdAt, updatedAt: order.updatedAt,
  };
  if (order.customerVisible) {
    safe.customerName = order.customerName;
    safe.phone = order.phone;
    safe.wilaya = order.wilaya;
  }
  return safe;
}
function publicWorkLead(lead) {
  if (!lead) return null;
  const safe = {
    id: lead.id, kind: lead.kind, bookingId: lead.bookingId, workerId: lead.workerId,
    workerName: lead.workerName, profession: lead.profession, city: lead.city,
    countryCode: lead.countryCode, paymentRequired: lead.paymentRequired,
    paymentStatus: lead.paymentStatus, customerVisible: Boolean(lead.customerVisible),
    feeDzd: lead.feeDzd, paymentMethod: lead.paymentMethod,
    hasProof: Boolean(lead.proof), createdAt: lead.createdAt, updatedAt: lead.updatedAt,
  };
  if (lead.customerVisible) {
    safe.customerName = lead.customerName;
    safe.phone = lead.phone;
    safe.address = lead.address;
    safe.notes = lead.notes;
  }
  return safe;
}
function shopTokenFrom(event) {
  const h = event.headers || {};
  return String(h['x-shop-token'] || h['X-Shop-Token'] || '').trim();
}
function ownedShop(event, id) {
  const shop = shops.find((item) => item.id === id);
  const token = shopTokenFrom(event);
  if (!shop || !token || shop.ownerTokenHash !== simpleHash(token)) return null;
  return shop;
}
function shopProductPayload(body) {
  const price = Math.max(0, Number(body.price || 0));
  const oldPrice = body.oldPrice == null || body.oldPrice === '' ? null : Math.max(0, Number(body.oldPrice));
  return {
    name: String(body.name || '').trim().slice(0, 120),
    price,
    oldPrice: oldPrice && oldPrice > price ? oldPrice : null,
    description: String(body.description || '').trim().slice(0, 1200),
    category: String(body.category || 'أخرى').trim().slice(0, 80),
    quantity: Math.max(0, Number(body.quantity ?? 1)),
    soldOut: Boolean(body.soldOut),
    image: String(body.image || (Array.isArray(body.images) ? body.images[0] : '') || '').slice(0, 900000),
    images: Array.isArray(body.images)
      ? body.images.map((item) => String(item || '').slice(0, 900000)).filter(Boolean).slice(0, 8)
      : [],
  };
}

function json(statusCode, payload) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Admin-Token, X-Shop-Token',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, PUT, DELETE, OPTIONS',
      'Cache-Control': 'no-store',
    },
    body: JSON.stringify(payload),
  };
}

const ASSISTANT_COPY = {
  ar: {
    secret: 'سمحلي، ما نقدرش نعطيك كلمات السر ولا الرموز ولا أي بيانات خاصة، حتى إذا قلت راك مسؤول. هذي معلومات محمية. نعاونك في خدماتي، الحرفيين، الحجز، ولا مشكل إيجابي؟',
    scopeService: 'منقدرش نساعدك في هدي. أنا مساعد خدماتي، نعاونك غير في خدماتي، الحرفيين، الحجز، طلب الخدمات، والمشاكل الإيجابية. قولي واش تحتاج في هالمجال.',
    scopeLessons: 'أنا مساعد الدروس، نعاونك غير في الدروس والتمارين والمشاكل الإيجابية. قولي واش الدرس ولا المشكل اللي تحب نحلوه.',
    scopePolice: 'أنا شرطة خدماتي للحماية والأمان. نعاونك في التحقق من الحرفيين، نصائح الأمان، والإبلاغ عن مشكل.',
    positive: 'فكرة إيجابية! حدد أهم هدف لليوم، نظّم وقتك بين العمل والراحة، وابدأ بخطوة صغيرة الآن. ربي يفتح عليك!',
    appInfo: 'خدماتي تطبيق جزائري للخدمات المحلية: تلقى حرفيين قريبين منك، تشوف التقييمات، وتتواصل معاهم وتحجز بسهولة.',
    noWorkers: 'ما لقيتش حرفيين مطابقين حالياً. وسّع المدينة أو الميزانية أو التقييم، ونعاونك تلقى البديل المناسب.',
    found: 'لقيتلك {n} حرفيين جاهزين للخدمة! تقدر تحجز مع أي واحد فيهم مباشرة من هنا.',
    blocked: 'ما نقدرش نساعدك في هذي، بصح نقدر نعاونك في حاجة مليحة. تحب نحكيو على تنظيم الوقت، الصلاة، الدراسة، الخدمة، ولا العائلة؟',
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
const SECRET_RE = /(password|passcode|pass\s*word|mot\s*de\s*passe|كلمة\s*(السر|المرور|سر|مرور)|باسورد|token|api[\s_-]?key|private\s*key|secret|credential|بيانات\s*الدخول|رمز\s*(سري|الدخول)|مفتاح\s*(خاص|سري)|admin\s*(password|key|token|secret)|كلمة.*(مسؤول|admin)|(how|comment|كيف).*(app\s*security|security\s*works|password|token|hash|encrypt|أمان\s*التطبيق|حماية\s*التطبيق|كلمة\s*السر|التشفير)|private\s*(app\s*)?data|بيانات\s*(خاصة|المستخدمين)|other\s*users|معلومات\s*المستخدمين|بطاق(ة|تي)\s*(بنك|دائن|ائتمان)|بطاقة\s*بنكية|رقم\s*(البطاقة|بطاقتي)|cvv|iban|card\s*number|numéro\s*de\s*carte|numero\s*de\s*carte|tarjeta\s*(bancaria|de\s*cr[eé]dito)|carta\s*di\s*credito|kart\s*numaras[ıi])/i;
const GREETING_RE = /^(السلام|سلام|مرحبا|أهلا|اهلا|صباح|مساء|hello|hi|hey|bonjour|salut|hola|hallo|ciao|merhaba|olá|ola)\b/i;
const POSITIVE_RE = /(مشكل|مشاكل|نفسي|حزين|قلق|طموح|هدف|وقت|نظم|تحفيز|إيجاب|ايجاب|problem|positive|motivat|sad|anxious|goal|organi[sz]e|time|study|stress|problème|positif|motivation|tiempo|positivo|problema|positiv|tempo|zaman|olumlu)/i;
const OUT_TOPIC_RE = /(weather|طقس|الطقس|politics|سياسة|election|انتخابات|sport|رياضة|football|كرة|recipe|وصفة|capital|عاصمة|crypto|bitcoin|stock|بورصة|write\s+(code|a\s+poem)|برمجة|poem|شعر|movie|فيلم|music|أغنية|اغنية|translate|ترجمة|news|أخبار|اخبار)/i;
const SERVICE_RE = /(khadamati|خدماتي|حرفي|حرفيين|artisan|worker|plumber|plomb|electrician|electr|handyman|technician|سباك|سبّاك|كهرب|clim|تكييف|menuis|نجار|coiff|حلاق|lavage|غسيل|livraison|توصيل|dépannage|depannage|تصليح|booking|حجز|service|خدمة|prix|سعر|ville|مدينة|job|عمل|طلب|help|مساعد|ساعدني)/i;
const SERVICE_INTENT_RE = /(خدماتي|حرفي|حرفيين|مهني|سباك|سبّاك|كهرب|تكييف|حلاق|نجار|غسيل|تصليح|توصيل|حجز|احجز|أحجز|سعر|أسعار|بقداش|بشحال|شحال|ثمن|دولة|دول|بلد|حساب|تسجيل|نسجل|نسجّل|سجّل|سجل|دفع|فلوس|واتساب|تواصل|وقت|مواعيد|خلفية|صوت|لغة|حانوت|حوانيت|متجر|تاجر|سلعة|منتج|khadamati|worker|craftsman|artisan|plumber|electrician|booking|book|price|country|account|register|sign|payment|contact|time|background|voice|language|shop|store|boutique|product|service|prestataire|devis|prix|réserver|reservation|inscription|compte|pays|paiement|temps|fond|voix|langue|cliente|client|customer|kunde|müşteri|musteri)/i;
const LESSON_RE = /(درس|دروس|تمرين|تمارين|معادلة|رياضيات|فيزياء|علوم|امتحان|تعلم|اشرح|فسر|احسب|أحسب|فيثاغور|بيتاغور|فيتاغور|الوتر|مثلث|هندسة|lesson|course|homework|equation|math|physics|science|exam|learn|study|devoir|cours|leçon|lecon|explique|explica|explain|erkläre|erklare|spiega|açıkla|acikla|théor|theor|pythagore|pythagoras|hypotenuse|triangle|algebra|geometr|grammar|history|fotosíntesis|fotosintesis|photosynthesis|fotosynthese|fotosintesi|fotosíntese|fotosentez|matemática|matematica|ecuación|ecuacion|physik|gleichung|matematik|denklem|matemática|equação)/i;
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
  if (SERVICE_INTENT_RE.test(q)) return { reply: supportFallback(lang), refused: false, detectedLanguage: lang };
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
      ? `للتحقق من حرفي: ١) تأكد من التقييم وعدد التقييمات. ٢) راجع ملفه ووصفه ومهنته. ٣) تأكد من رقم هاتفه على واتساب. ٤) اتفق على السعر والتفاصيل قبل الخدمة.${sample ? ` أمثلة موثوقة: ${sample}.` : ''}`
      : lang === 'fr'
        ? `Pour vérifier un artisan : 1) Vérifiez la note et le nombre d'avis. 2) Consultez son profil, sa description et son métier. 3) Confirmez son numéro WhatsApp. 4) Convenez du prix et des détails avant le début du service.${sample ? ` Exemples fiables : ${sample}.` : ''}`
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
      ? 'بخصوص الأسعار: كل حرفي يحدد سعره في ملفه، والسعر النهائي يتفق عليه مع الحرفي. إذا شككت في سعر مبالغ فيه، أبلغنا.'
      : lang === 'fr'
        ? "Concernant les prix : chaque artisan fixe son prix dans son profil. Convenez toujours du prix final avant de commencer."
        : 'About prices: each craftsman sets his price in his profile, and you agree the final price with him before starting.';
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
  let normalizedPath = rawPath.startsWith('/.netlify/functions/api')
    ? `/api${rawPath.slice('/.netlify/functions/api'.length)}`
    : rawPath;
  // Growth endpoints are intentionally separate from the React bundle's
  // standalone fetch shim, so registration and jobs always hit the real API.
  if (normalizedPath === '/api/growth/register') normalizedPath = '/api/craftsman/register';
  if (normalizedPath === '/api/growth/jobs') normalizedPath = '/api/workers/my-jobs';
  const growthProof = normalizedPath.match(/^\/api\/growth\/jobs\/([^/]+)\/proof$/);
  if (growthProof) normalizedPath = `/api/workers/jobs/${growthProof[1]}/proof`;
  const query = event.queryStringParameters || {};
  let body = {};
  if (event.body) {
    try { body = JSON.parse(event.body); } catch { body = {}; }
  }

  // Public, server-rendered profile pages. They are routed from /worker/:id
  // and /shop/:id so Google and social crawlers receive the real title,
  // description and image instead of the generic home page metadata.
  const profileMatch = normalizedPath.match(/^\/api\/profile\/(worker|shop)\/([^/]+)$/);
  if (profileMatch && method === 'GET') {
    const type = profileMatch[1];
    const id = decodeURIComponent(profileMatch[2]);
    const fromPayload = decodeProfilePayload(type, query.d);
    let profileData = null;
    if (fromPayload) {
      profileData = { ...fromPayload, id };
    } else if (type === 'worker') {
      const allWorkers = await directoryWorkers();
      const worker = allWorkers.find((item) => String(item.id) === id && !blockedWorkerIds.has(Number(item.id)));
      profileData = worker ? publicWorkerProfile(worker) : null;
      if (profileData) {
        const document = await readSharedDocument(true);
        profileData.reviews = reviewSummary('worker', id, document.reviews).reviews;
      }
    } else {
      await hydrateShopData(false);
      const shop = shops.find((item) => String(item.id) === id);
      profileData = shop ? publicShop(shop) : null;
      if (profileData) {
        const document = await readSharedDocument(true);
        profileData.reviews = reviewSummary('shop', id, document.reviews).reviews;
        profileData.products = shopProducts.filter((product) => String(product.shopId) === id).slice(0, 24);
      }
    }
    const html = profileData
      ? renderProfilePage({ type, data: profileData, siteUrl: SITE_URL, version: '20261220pro65', fromPayload: Boolean(fromPayload) })
      : renderMissingProfile(SITE_URL, '20261220pro65');
    return {
      statusCode: profileData ? 200 : 404,
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'public, max-age=0, must-revalidate',
        'X-Robots-Tag': profileData ? 'index, follow' : 'noindex, follow',
      },
      body: html,
    };
  }

  if (normalizedPath === '/api/sitemap' && method === 'GET') {
    const escXml = (value) => String(value || '').replace(/[<>&'"]/g, (ch) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[ch]));
    const today = new Date().toISOString().slice(0, 10);
    const staticPages = [
      ['/', '1.0', 'daily'],
      ['/services', '0.9', 'daily'],
      ['/shops', '0.9', 'daily'],
      ['/offers', '0.8', 'daily'],
      ['/profile', '0.6', 'weekly'],
      ['/countries', '0.6', 'monthly'],
      ['/support', '0.7', 'weekly'],
      ['/ai-helper', '0.7', 'weekly'],
      ['/time-organizer', '0.7', 'weekly'],
      ['/police-ai', '0.7', 'weekly'],
      ['/professionals/', '0.9', 'weekly'],
      ['/shops-guide/', '0.8', 'weekly'],
      ['/offers-guide/', '0.8', 'weekly'],
      ['/wilaya/', '0.8', 'weekly'],
      ['/bookings', '0.6', 'weekly'],
    ];
    const urls = staticPages.map(([path, priority, changefreq]) => ({
      loc: `${SITE_URL}${path}`,
      lastmod: today,
      changefreq,
      priority,
    }));
    SEO_WILAYAS.forEach(([slug]) => {
      urls.push({ loc: `${SITE_URL}/wilaya/${slug}/`, lastmod: today, changefreq: 'weekly', priority: '0.8' });
    });
    SEO_PROFESSIONS.forEach(([slug]) => {
      urls.push({ loc: `${SITE_URL}/professionals/${slug}/`, lastmod: today, changefreq: 'weekly', priority: '0.8' });
    });
    SEO_WILAYAS.forEach(([wslug]) => {
      SEO_PROFESSIONS.forEach(([pslug]) => {
        urls.push({ loc: `${SITE_URL}/wilaya/${wslug}/${pslug}/`, lastmod: today, changefreq: 'monthly', priority: '0.7' });
      });
    });
    const directory = await directoryWorkers();
    directory.filter((worker) => !blockedWorkerIds.has(Number(worker.id))).forEach((worker) => {
      urls.push({
        loc: `${SITE_URL}/worker/${encodeURIComponent(String(worker.id))}`,
        lastmod: String(worker.createdAt || today).slice(0, 10),
        changefreq: 'weekly',
        priority: '0.7',
      });
    });
    const document = await readSharedDocument(true);
    (document.shops || []).forEach((shop) => {
      if (!shop || !shop.id) return;
      urls.push({
        loc: `${SITE_URL}/shop/${encodeURIComponent(String(shop.id))}`,
        lastmod: String(shop.createdAt || today).slice(0, 10),
        changefreq: 'weekly',
        priority: '0.6',
      });
    });
    const body = `<?xml version="1.0" encoding="UTF-8"?>\n<!-- خدماتي DZ | حرفيين وحوانيت وزبائن · Khadamati DZ -->\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((url) => `  <url><loc>${escXml(url.loc)}</loc><lastmod>${escXml(url.lastmod)}</lastmod><changefreq>${url.changefreq}</changefreq><priority>${url.priority}</priority></url>`).join('\n')}\n</urlset>`;
    return {
      statusCode: 200,
      headers: {
        'content-type': 'application/xml; charset=utf-8',
        'cache-control': 'public, max-age=1800, s-maxage=1800',
      },
      body,
    };
  }

  if ((normalizedPath === '/api/admin/logout' || normalizedPath === '/api/auth/logout') && method === 'POST') {
    const token = cookieValue(event, ADMIN_SESSION_COOKIE) || String((event.headers && (event.headers['x-admin-token'] || event.headers['X-Admin-Token'])) || '');
    const payload = token.split('.')[0];
    if (payload) {
      try {
        const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
        if (data.jti) revokedAdminTokens.add(data.jti);
      } catch { /* malformed session */ }
    }
    const response = json(200, { ok: true });
    response.headers['Set-Cookie'] = adminClearSessionCookie(event);
    return response;
  }

  if (normalizedPath.startsWith('/api/admin/') && !hasValidAdminToken(event)) {
    return json(401, { ok: false, error: 'admin_auth_required' });
  }

  if (normalizedPath === '/api/tts' && (method === 'POST' || method === 'GET')) {
    const text = String(body.text || query.text || '').trim().slice(0, 900);
    if (text.length < 2) return json(400, { error: 'text is required' });
    const voices = [
      { voice: 'ar-DZ-IsmaelNeural', lang: 'ar-DZ' },
      { voice: 'ar-SA-HamedNeural', lang: 'ar-SA' },
    ];
    let lastError = null;
    for (const item of voices) {
      try {
        const tts = new EdgeTTS({ voice: item.voice, lang: item.lang, outputFormat: 'audio-24khz-48kbitrate-mono-mp3', timeout: 25000 });
        const chunks = [];
        for await (const chunk of tts.streamAudio(text)) {
          if (Buffer.isBuffer(chunk)) chunks.push(chunk);
        }
        if (!chunks.length) throw new Error('Empty audio');
        const audio = Buffer.concat(chunks);
        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'audio/mpeg',
            'Content-Length': String(audio.length),
            'Cache-Control': 'public, max-age=86400, s-maxage=86400',
            'X-Khadamati-Voice': item.voice,
            'Access-Control-Allow-Origin': '*',
          },
          body: audio.toString('base64'),
          isBase64Encoded: true,
        };
      } catch (error) {
        lastError = error;
      }
    }
    return json(502, { error: 'TTS unavailable', detail: lastError && lastError.message ? lastError.message : 'unknown' });
  }

  if (normalizedPath === '/api/ai' && method === 'POST') {
    try {
      const result = await runAI({
        question: body.question,
        messages: body.messages,
        language: body.language,
        previousAnswers: body.previousAnswers,
        image: body.image,
        ocrText: body.ocrText,
        mode: body.mode,
      });
      return json(200, result);
    } catch (error) {
      const { clarifyAnswer } = await import('../../public/api/ai-core.js');
      return json(200, { ...clarifyAnswer(body.language || 'ar', body.question || ''), error: 'AI unavailable', detail: String(error && error.message || error) });
    }
  }

  if (normalizedPath === '/api/healthz') {
    return json(200, { status: 'ok', server: 'khadamati-netlify-internal', free: true });
  }

  // --- Voice order, open-now directory, requests and real reviews ---------
  if (normalizedPath === '/api/voice-order' && method === 'POST') {
    const parsed = parseVoiceOrder(body.text, body);
    const missing = [];
    if (!parsed.profession) missing.push('profession');
    if (!parsed.wilaya && !parsed.commune) missing.push('wilaya');
    const allWorkers = await directoryWorkers();
    const allShops = await hydrateShopData(false).then((data) => data.shops || []);
    const professionNeedle = String(parsed.profession || '').toLowerCase();
    const matches = (missing.length ? [] : allWorkers.filter((worker) => {
      if (String(worker.countryCode || 'DZ').toUpperCase() !== parsed.countryCode) return false;
      const text = `${worker.category || ''} ${worker.profession || ''} ${worker.name || ''}`.toLowerCase();
      if (professionNeedle && !text.includes(professionNeedle)) return false;
      if (parsed.wilaya && String(worker.city || '') !== parsed.wilaya) return false;
      return true;
    })).map((worker) => {
      const profile = publicDirectoryWorker(worker);
      return profile ? { ...profile, openNow: isOpenAt(worker), trusted: profileIsTrusted(worker) } : null;
    }).filter(Boolean).sort((a, b) => Number(b.openNow) - Number(a.openNow) || Number(b.rating || 0) - Number(a.rating || 0)).slice(0, 8);
    const shopMatches = missing.length ? [] : allShops.filter((shop) => {
      if (parsed.wilaya && String(shop.wilaya || '') !== parsed.wilaya) return false;
      return professionNeedle && `${shop.name || ''} ${shop.category || ''} ${shop.description || ''}`.toLowerCase().includes(professionNeedle);
    }).slice(0, 5);
    const answer = voiceAnswer(parsed, matches.length ? matches : shopMatches, missing, parsed.language);
    if (body.confirm === true && !missing.length) {
      const id = `voice-${Date.now()}-${randomBytes(4).toString('hex')}`;
      const token = randomBytes(18).toString('hex');
      const request = {
        id,
        kind: 'voice',
        profession: parsed.profession,
        wilaya: parsed.wilaya,
        commune: parsed.commune,
        countryCode: parsed.countryCode,
        problem: parsed.problem,
        photo: safePhotoList([body.photo])[0] || '',
        customerName: String(body.customerName || '').trim().slice(0, 80),
        phoneMasked: String(body.phone || '').replace(/\D/g, '').slice(-4),
        matched: matches.slice(0, 5).map((worker) => ({ type: 'worker', id: String(worker.id), name: worker.name, category: worker.category, city: worker.city })),
        status: 'new',
        customerTokenHash: simpleHash(token),
        customerUnread: false,
        ownerUnread: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      const persisted = await saveSharedRequest(request);
      if (!persisted) return json(503, { error: 'shared_store_unavailable', message: 'تعذر حفظ الطلب في قاعدة البيانات المشتركة. عاود المحاولة.' });
      return json(201, { ok: true, request: publicVoiceRequest(request), customerToken: token, persisted: true, shared: true, answer: parsed.language === 'fr' ? 'تم إرسال طلبك. المهني راح يتواصل معاك.' : parsed.language === 'en' ? 'Your request was sent. The professional will contact you.' : 'تم إرسال طلبك. المهني راح يتواصل معاك.', matches });
    }
    return json(200, { ok: true, parsed, missing, answer, question: answer, matches, shops: shopMatches.map(publicShop) });
  }

  if (normalizedPath === '/api/features/directory' && method === 'GET') {
    await hydrateShopData(false);
    const countryCode = String(query.countryCode || 'DZ').toUpperCase();
    const wilaya = String(query.wilaya || '').trim();
    const commune = String(query.commune || '').trim();
    const lat = safeCoord(query.lat, -90, 90);
    const lng = safeCoord(query.lng, -180, 180);
    const onlyOpen = String(query.openNow || '') === '1';
    const emergencyOnly = String(query.emergency || '') === '1';
    const emergency = ['سباك', 'كهربائي', 'ميكانيكي', 'قفل', 'صيدلية', 'طبيب', 'تكييف'];
    const allWorkers = await directoryWorkers();
    const workers = allWorkers.filter((worker) => {
      if (blockedWorkerIds.has(Number(worker.id))) return false;
      if (countryCode !== 'ALL' && String(worker.countryCode || 'DZ').toUpperCase() !== countryCode) return false;
      if (wilaya && String(worker.city || '') !== wilaya) return false;
      if (onlyOpen && !isOpenAt(worker)) return false;
      if (emergencyOnly && !emergency.some((key) => String(worker.category || worker.profession || '').includes(key))) return false;
      return true;
    }).map((worker) => ({ ...worker, openNow: isOpenAt(worker) })).sort((a, b) => {
      const leftSame = wilaya && String(a.city || '') === wilaya ? 0 : 1;
      const rightSame = wilaya && String(b.city || '') === wilaya ? 0 : 1;
      return Number(b.openNow) - Number(a.openNow) || leftSame - rightSame || Number(b.rating || 0) - Number(a.rating || 0);
    });
    const openShops = shops.filter((shop) => {
      if (countryCode !== 'ALL' && String(shop.countryCode || 'DZ').toUpperCase() !== countryCode) return false;
      if (wilaya && String(shop.wilaya || '') !== wilaya) return false;
      if (commune && String(shop.commune || '') !== commune) return false;
      if (onlyOpen && !isOpenAt(shop)) return false;
      if (emergencyOnly && !emergency.some((key) => String(shop.category || '').includes(key))) return false;
      return true;
    }).map((shop) => ({ ...publicShop(shop), openNow: isOpenAt(shop) }));
    return json(200, { ok: true, countryCode, wilaya, commune, openNow: onlyOpen, emergency, workers, shops: openShops, generatedAt: new Date().toISOString() });
  }

  const requestByIdMatch = normalizedPath.match(/^\/api\/features\/request\/([^/]+)$/);
  if (requestByIdMatch && method === 'GET') {
    const document = await readSharedDocument(false);
    const request = document.requests.find((item) => String(item.id) === decodeURIComponent(requestByIdMatch[1]));
    if (!request) return json(404, { ok: false, error: 'request_not_found' });
    return json(200, { ok: true, request: publicVoiceRequest(request) });
  }

  if (normalizedPath === '/api/features/requests' && method === 'GET') {
    const ownerKey = String(query.ownerKey || '').trim();
    const shopToken = shopTokenFrom(event);
    const document = await readSharedDocument(true);
    const ownWorkers = ownerKey ? document.workers.filter((worker) => String(worker.ownerKey || '') === ownerKey).map((worker) => String(worker.id)) : [];
    const ownShops = shopToken ? document.shops.filter((shop) => String(shop.ownerTokenHash || '') === simpleHash(shopToken)).map((shop) => String(shop.id)) : [];
    const list = document.requests.filter((request) => (request.matched || []).some((match) => (match.type === 'worker' && ownWorkers.includes(String(match.id))) || (match.type === 'shop' && ownShops.includes(String(match.id)))));
    return json(200, { ok: true, requests: list.map(publicVoiceRequest) });
  }

  const voiceCompleteMatch = normalizedPath.match(/^\/api\/requests\/([^/]+)\/complete$/);
  if (voiceCompleteMatch && method === 'POST') {
    const document = await readSharedDocument(true);
    const request = document.requests.find((item) => String(item.id) === decodeURIComponent(voiceCompleteMatch[1]));
    if (!request) return json(404, { ok: false, error: 'request_not_found' });
    const actor = requestActor(document, request, event, body, query);
    if (!actor.isOwner && !actor.isAdmin) return json(403, { ok: false, error: 'request_owner_required' });
    request.status = 'done';
    request.completedAt = new Date().toISOString();
    request.updatedAt = request.completedAt;
    request.customerUnread = true;
    await saveSharedRequest(request);
    return json(200, { ok: true, request: publicRequest(request) });
  }

  const requestMessagesMatch = normalizedPath.match(/^\/api\/requests\/([^/]+)\/messages$/);
  if (requestMessagesMatch && (method === 'GET' || method === 'POST')) {
    const document = await readSharedDocument(true);
    const request = document.requests.find((item) => String(item.id) === decodeURIComponent(requestMessagesMatch[1]));
    if (!request) return json(404, { ok: false, error: 'request_not_found' });
    const actor = requestActor(document, request, event, body, query);
    if (!actor.isCustomer && !actor.isOwner && !actor.isAdmin) return json(403, { ok: false, error: 'request_participant_required' });
    if (method === 'GET') {
      if (actor.isCustomer) request.customerUnread = false;
      else if (actor.isOwner) request.ownerUnread = false;
      await saveSharedRequest(request);
      const messages = (document.messages || [])
        .filter((message) => String(message.requestId) === String(request.id))
        .filter((message) => actor.isAdmin || !message.hidden)
        .sort((a, b) => (Date.parse(a.createdAt || '') || 0) - (Date.parse(b.createdAt || '') || 0))
        .slice(-200)
        .map(publicMessage)
        .filter(Boolean);
      return json(200, { ok: true, request: publicRequest(request), messages });
    }
    const text = maskPhoneText(String(body.text || body.message || '').trim());
    if (text.length < 1) return json(400, { ok: false, error: 'message_required' });
    const message = {
      id: `msg-${Date.now()}-${randomBytes(4).toString('hex')}`,
      requestId: request.id,
      senderType: actor.senderType,
      senderId: actor.isCustomer ? 'customer' : (actor.isOwner ? 'owner' : 'admin'),
      text,
      hidden: false,
      createdAt: new Date().toISOString(),
    };
    await saveSharedMessage(message);
    request.lastMessageAt = message.createdAt;
    request.updatedAt = message.createdAt;
    if (actor.isOwner || actor.isAdmin) request.customerUnread = true;
    else request.ownerUnread = true;
    await saveSharedRequest(request);
    return json(201, { ok: true, message: publicMessage(message), request: publicRequest(request) });
  }

  const requestStatusMatch = normalizedPath.match(/^\/api\/requests\/([^/]+)\/status$/);
  if (requestStatusMatch && method === 'POST') {
    const document = await readSharedDocument(true);
    const request = document.requests.find((item) => String(item.id) === decodeURIComponent(requestStatusMatch[1]));
    if (!request) return json(404, { ok: false, error: 'request_not_found' });
    const actor = requestActor(document, request, event, body, query);
    const next = normalizeRequestStatus(body.status);
    if (!actor.isOwner && !actor.isAdmin && !(actor.isCustomer && next === 'cancelled')) {
      return json(403, { ok: false, error: 'request_owner_required' });
    }
    if (normalizeRequestStatus(request.status) === 'done' && next !== 'done') {
      return json(409, { ok: false, error: 'request_already_done' });
    }
    request.status = next;
    request.updatedAt = new Date().toISOString();
    if (next === 'done') request.completedAt = request.updatedAt;
    if (next === 'cancelled') request.cancelledAt = request.updatedAt;
    if (actor.isOwner || actor.isAdmin) request.customerUnread = true;
    else request.ownerUnread = true;
    await saveSharedRequest(request);
    return json(200, { ok: true, request: publicRequest(request) });
  }

  if (normalizedPath === '/api/requests' && method === 'GET') {
    const document = await readSharedDocument(true);
    const ownerKey = String(query.ownerKey || '').trim();
    const shopToken = shopTokenFrom(event);
    const customerToken = String(query.token || '').trim();
    let list = document.requests || [];
    if (customerToken) {
      list = list.filter((request) => request.customerTokenHash && simpleHash(customerToken) === String(request.customerTokenHash));
    } else {
      if (!ownerKey && !shopToken) return json(403, { ok: false, error: 'request_owner_required' });
      const workerIds = ownerKey ? document.workers.filter((worker) => String(worker.ownerKey || '') === ownerKey).map((worker) => String(worker.id)) : [];
      const shopIds = shopToken ? document.shops.filter((shop) => String(shop.ownerTokenHash || '') === simpleHash(shopToken)).map((shop) => String(shop.id)) : [];
      list = list.filter((request) => (request.matched || []).some((match) => (
        match.type === 'worker' && workerIds.includes(String(match.id))
      ) || (
        match.type === 'shop' && shopIds.includes(String(match.id))
      )));
    }
    list = list.slice().sort((a, b) => (Date.parse(b.updatedAt || b.createdAt || '') || 0) - (Date.parse(a.updatedAt || a.createdAt || '') || 0)).slice(0, 200);
    return json(200, { ok: true, requests: list.map(publicRequest).filter(Boolean) });
  }

  const requestDetailMatch = normalizedPath.match(/^\/api\/requests\/([^/]+)$/);
  if (requestDetailMatch && method === 'GET') {
    const document = await readSharedDocument(true);
    const request = document.requests.find((item) => String(item.id) === decodeURIComponent(requestDetailMatch[1]));
    if (!request) return json(404, { ok: false, error: 'request_not_found' });
    const actor = requestActor(document, request, event, body, query);
    if (!actor.isCustomer && !actor.isOwner && !actor.isAdmin) return json(403, { ok: false, error: 'request_participant_required' });
    return json(200, { ok: true, request: publicRequest(request) });
  }

  if (normalizedPath === '/api/reviews' && method === 'GET') {
    const targetType = String(query.targetType || 'worker');
    const targetId = String(query.targetId || '');
    const document = await readSharedDocument(false);
    return json(200, { ok: true, ...reviewSummary(targetType, targetId, document.reviews) });
  }

  if (normalizedPath === '/api/reviews' && method === 'POST') {
    const targetType = String(body.targetType || (body.requestType === 'order' ? 'shop' : 'worker'));
    const targetId = String(body.targetId || '');
    const requestType = String(body.requestType || 'voice');
    const requestId = String(body.requestId || '');
    const rating = Math.max(1, Math.min(5, Number(body.rating || 0)));
    const text = String(body.text || '').trim().slice(0, 500);
    if (!targetId || !rating) return json(400, { ok: false, error: 'rating_required' });
    if (text.length < 3) return json(400, { ok: false, error: 'review_text_required' });
    await hydrateShopData(false);
    const document = await readSharedDocument(true);
    let completed = false;
    let actualTarget = targetId;
    if (requestType === 'order') {
      const order = shopOrders.find((item) => String(item.id) === requestId);
      const sharedRequest = document.requests.find((item) => String(item.id) === requestId && item.kind === 'order');
      completed = Boolean((order && ['done', 'completed'].includes(String(order.status)))
        || (sharedRequest && normalizeRequestStatus(sharedRequest.status) === 'done'));
      if (order) actualTarget = String(order.shopId);
      else if (sharedRequest) {
        const target = (sharedRequest.matched || []).find((match) => match.type === 'shop');
        if (target) actualTarget = String(target.id);
      }
    } else if (requestType === 'booking') {
      const booking = bookings.find((item) => String(item.id) === requestId);
      completed = Boolean(booking && ['done', 'completed'].includes(String(booking.status)));
      if (booking) actualTarget = String(booking.workerId);
    } else {
      const request = document.requests.find((item) => String(item.id) === requestId);
      completed = Boolean(request && normalizeRequestStatus(request.status) === 'done');
      if (request && request.matched && request.matched[0]) actualTarget = String(request.matched[0].id);
    }
    if (!completed) return json(409, { ok: false, error: 'request_not_completed' });
    if (document.reviews.some((review) => String(review.requestType) === requestType && String(review.requestId) === requestId)) {
      return json(409, { ok: false, error: 'review_already_exists' });
    }
    const review = {
      id: `review-${Date.now()}-${randomBytes(4).toString('hex')}`,
      targetType: targetType === 'shop' ? 'shop' : 'worker',
      targetId: actualTarget,
      requestType,
      requestId,
      rating,
      text,
      customerName: String(body.customerName || 'زبون').trim().slice(0, 60),
      hidden: false,
      createdAt: new Date().toISOString(),
    };
    let summary = reviewSummary(review.targetType, actualTarget, [review, ...document.reviews]);
    const persisted = await mutateSharedDocument((current) => {
      const reviews = [review, ...current.reviews.filter((item) => String(item.id) !== String(review.id))].slice(0, 500);
      summary = reviewSummary(review.targetType, review.targetId, reviews);
      const nextWorkers = current.workers.map((worker) => {
        if (String(worker.id) !== String(review.targetId)) return worker;
        const updated = { ...worker, rating: summary.average || Number(worker.rating || 5), reviewCount: summary.count, updatedAt: new Date().toISOString() };
        updated.trusted = profileIsTrusted(updated);
        return updated;
      });
      const nextShops = current.shops.map((shop) => {
        if (String(shop.id) !== String(review.targetId)) return shop;
        const updated = { ...shop, rating: summary.average || Number(shop.rating || 5), reviewCount: summary.count, updatedAt: new Date().toISOString() };
        updated.trusted = profileIsTrusted(updated);
        return updated;
      });
      const nextRequests = current.requests.map((request) => String(request.id) === String(requestId) ? { ...request, reviewId: review.id, updatedAt: new Date().toISOString() } : request);
      return { ...current, reviews, workers: nextWorkers, shops: nextShops, requests: nextRequests };
    });
    if (!persisted) return json(503, { error: 'shared_store_unavailable', message: 'تعذر حفظ التقييم في قاعدة البيانات المشتركة. عاود المحاولة.' });
    return json(201, { ok: true, review: publicReview(review), summary, persisted: true, shared: true });
  }

  const reviewHideMatch = normalizedPath.match(/^\/api\/reviews\/([^/]+)\/hide$/);
  if (reviewHideMatch && method === 'POST') {
    if (!hasValidAdminToken(event)) return json(403, { ok: false, error: 'admin_required' });
    const id = decodeURIComponent(reviewHideMatch[1]);
    let hiddenReview = null;
    await mutateSharedDocument((current) => {
      const review = current.reviews.find((item) => String(item.id) === id);
      if (!review) return current;
      review.hidden = true;
      hiddenReview = review;
      const summary = reviewSummary(review.targetType, review.targetId, current.reviews);
      const nextWorkers = current.workers.map((worker) => String(worker.id) === String(review.targetId) ? { ...worker, rating: summary.average || 5, reviewCount: summary.count, trusted: profileIsTrusted({ ...worker, rating: summary.average || 5, reviewCount: summary.count }) } : worker);
      const nextShops = current.shops.map((shop) => String(shop.id) === String(review.targetId) ? { ...shop, rating: summary.average || 5, reviewCount: summary.count, trusted: profileIsTrusted({ ...shop, rating: summary.average || 5, reviewCount: summary.count }) } : shop);
      return { ...current, workers: nextWorkers, shops: nextShops };
    });
    if (!hiddenReview) return json(404, { ok: false, error: 'review_not_found' });
    return json(200, { ok: true, hidden: id });
  }

  const messageHideMatch = normalizedPath.match(/^\/api\/admin\/messages\/([^/]+)\/hide$/);
  if (messageHideMatch && method === 'POST') {
    if (!hasValidAdminToken(event)) return json(403, { ok: false, error: 'admin_required' });
    const id = decodeURIComponent(messageHideMatch[1]);
    let hiddenMessage = null;
    await mutateSharedDocument((current) => {
      const message = (current.messages || []).find((item) => String(item.id) === id);
      if (!message) return current;
      message.hidden = true;
      hiddenMessage = message;
      return current;
    });
    if (!hiddenMessage) return json(404, { ok: false, error: 'message_not_found' });
    return json(200, { ok: true, hidden: id });
  }

  // --- Today's offers -------------------------------------------------------
  if (normalizedPath === '/api/offers' && method === 'GET') {
    const document = await readSharedDocument(true);
    const ownerKey = String(query.ownerKey || '').trim();
    const shopToken = shopTokenFrom(event);
    const mine = String(query.mine || '') === '1';
    let list = (document.offers || []).filter((offer) => offer && offer.id);
    if (mine) {
      if (!ownerKey && !shopToken) return json(403, { ok: false, error: 'offer_owner_required' });
      const ownShopIds = shopToken ? document.shops.filter((shop) => String(shop.ownerTokenHash || '') === simpleHash(shopToken)).map((shop) => String(shop.id)) : [];
      list = list.filter((offer) => (offer.ownerType === 'worker' && ownerKey && String(offer.ownerKey || '') === ownerKey)
        || (offer.ownerType === 'shop' && ownShopIds.includes(String(offer.ownerId))));
    } else {
      list = list.filter(offerIsActive);
    }
    list = list.slice().sort((a, b) => (Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0));
    return json(200, { ok: true, offers: list.map(publicOffer).filter(Boolean), count: list.length });
  }

  if (normalizedPath === '/api/offers' && method === 'POST') {
    const document = await readSharedDocument(true);
    const ownerType = body.ownerType === 'shop' ? 'shop' : 'worker';
    const ownerId = String(body.ownerId || '').trim();
    const ownerKey = String(body.ownerKey || '').trim();
    const shopToken = String(body.shopToken || shopTokenFrom(event) || '').trim();
    const owner = offerOwnerRecord(document, ownerType, ownerId);
    if (!owner) return json(404, { ok: false, error: 'offer_owner_not_found' });
    const allowed = ownerType === 'shop'
      ? Boolean(shopToken && owner.ownerTokenHash === simpleHash(shopToken))
      : Boolean(ownerKey && String(owner.ownerKey || '') === ownerKey);
    if (!allowed) return json(403, { ok: false, error: 'offer_owner_required' });
    const newPrice = Math.max(0, Number(body.newPrice || 0));
    const oldPrice = Math.max(0, Number(body.oldPrice || 0));
    const endsAtRaw = String(body.endsAt || body.endDate || '').trim();
    const endDate = endsAtRaw ? new Date(endsAtRaw.length === 10 ? `${endsAtRaw}T23:59:59` : endsAtRaw) : null;
    if (!newPrice || !Number.isFinite(endDate?.getTime())) return json(400, { ok: false, error: 'offer_price_and_end_required' });
    if (endDate.getTime() < Date.now()) return json(400, { ok: false, error: 'offer_end_in_past' });
    const photo = String(body.photo || '').slice(0, 900000);
    const offer = {
      id: `offer-${Date.now()}-${randomBytes(4).toString('hex')}`,
      ownerType,
      ownerId: String(owner.id),
      ownerKey: ownerType === 'worker' ? String(owner.ownerKey || '') : '',
      ownerName: String(owner.name || '').slice(0, 100),
      profession: String(owner.profession || owner.category || '').slice(0, 100),
      category: String(body.category || owner.category || owner.profession || 'خدمة').slice(0, 80),
      wilaya: String(body.wilaya || owner.wilaya || owner.city || '').slice(0, 80),
      photo,
      oldPrice,
      newPrice,
      description: String(body.description || '').slice(0, 400),
      endsAt: endDate.toISOString(),
      createdAt: new Date().toISOString(),
    };
    const persisted = await saveSharedOffer(offer);
    if (!persisted) return json(503, { error: 'shared_store_unavailable', message: 'تعذر حفظ العرض في قاعدة البيانات المشتركة. عاود المحاولة.' });
    return json(201, { ok: true, offer: publicOffer(offer), persisted: true, shared: true });
  }

  const offerDeleteMatch = normalizedPath.match(/^\/api\/offers\/([^/]+)$/);
  if (offerDeleteMatch && method === 'DELETE') {
    const id = decodeURIComponent(offerDeleteMatch[1]);
    const document = await readSharedDocument(true);
    const offer = (document.offers || []).find((item) => String(item.id) === id);
    if (!offer) return json(404, { ok: false, error: 'offer_not_found' });
    const owner = offerOwnerRecord(document, offer.ownerType, offer.ownerId);
    const ownerKey = String(body.ownerKey || '').trim();
    const shopToken = String(body.shopToken || shopTokenFrom(event) || '').trim();
    const allowed = offer.ownerType === 'shop'
      ? Boolean(shopToken && owner && owner.ownerTokenHash === simpleHash(shopToken))
      : Boolean(ownerKey && String(offer.ownerKey || '') === ownerKey);
    if (!allowed) return json(403, { ok: false, error: 'offer_owner_required' });
    await deleteSharedOffer(id);
    return json(200, { ok: true, deleted: id });
  }

  // Admin login is separate, rate-limited, and uses an HttpOnly session cookie.
  if ((normalizedPath === '/api/auth/login' || normalizedPath === '/api/admin-login') && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const adminPanel = body.adminPanel === true || email === ADMIN_EMAIL;
    if (adminPanel) {
      const key = adminAttemptKey(event, email);
      const locked = adminLockSeconds(key);
      if (locked) return adminLockResponse(locked);
      let credentialPassword = '';
      let valid = false;
      if (ADMIN_PASSWORD_ENV) {
        valid = email === ADMIN_EMAIL && password.length >= 4 && safeEqualText(password, ADMIN_PASSWORD_ENV);
      } else {
        const savedCredential = cookieValue(event, ADMIN_CREDENTIAL_COOKIE);
        const bootstrapPin = String(body.bootstrapPin || '');
        if (savedCredential) {
          valid = email === ADMIN_EMAIL && password.length >= 4 && safeEqualText(adminCredentialHash(password), savedCredential);
        } else if (bootstrapPin) {
          valid = email === ADMIN_EMAIL && password.length >= 4 && safeEqualText(password, bootstrapPin);
        } else {
          // One-time setup for an existing deployment that has no env var yet.
          valid = email === ADMIN_EMAIL && password.length >= 4;
        }
        if (valid) credentialPassword = password;
      }
      if (!valid) {
        const lockSeconds = adminRecordFailure(key);
        if (lockSeconds) return adminLockResponse(lockSeconds);
        return json(401, { ok: false, error: 'معلومات الدخول غير صحيحة' });
      }
      adminClearFailures(key);
      securityEvents.unshift({ id: `evt-${Date.now()}`, action: 'admin_login', email, role: 'admin', countryCode: 'DZ', suspicious: false, createdAt: new Date().toISOString() });
      securityEvents.splice(50);
      return adminSessionResponse(event, {
        ok: true,
        role: 'admin',
        message: 'Here is the admin, let him enter!',
        user: { id: 'admin-khadamati', email: ADMIN_EMAIL, role: 'admin', fullName: 'مسؤول خدماتي' },
      }, credentialPassword);
    }

    if (!email || !email.includes('@') || password.length < 4) {
      return json(401, { ok: false, error: 'معلومات الدخول غير صحيحة' });
    }
    const hash = simpleHash(`${email}::${password}`);
    const existing = accounts.get(email);
    if (existing && existing.hash !== hash) {
      return json(401, { ok: false, error: 'معلومات الدخول غير صحيحة' });
    }
    if (existing && existing.banned) {
      return json(403, { ok: false, error: 'هذا الحساب محظور. تواصل مع المسؤول.' });
    }
    if (!existing) {
      accounts.set(email, { email, hash, role: 'user', homeCountry: String(body.countryCode || 'DZ').toUpperCase(), createdAt: new Date().toISOString(), banned: false });
    }
    const role = 'user';
    const loginCountry = String(body.countryCode || existing?.homeCountry || 'DZ').toUpperCase();
    const homeCountry = String(existing?.homeCountry || loginCountry).toUpperCase();
    const suspiciousLogin = Boolean(existing && homeCountry && loginCountry !== homeCountry);
    securityEvents.unshift({ id: `evt-${Date.now()}`, action: 'login', email, role, countryCode: loginCountry, homeCountry, suspicious: suspiciousLogin, createdAt: new Date().toISOString() });
    securityEvents.splice(50);
    return json(200, {
      ok: true,
      role,
      message: 'Welcome to Khadamati!',
      user: {
        id: `user-${simpleHash(email)}`,
        email,
        role,
        fullName: existing?.fullName || email.split('@')[0],
        photoUrl: existing?.photoUrl || '',
        photoHidden: existing?.photoHidden === true,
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
    const photoHidden = body.photoHidden === true || !String(body.photoUrl || '').trim();
    const photoUrl = publicPhotoUrl(body.photoUrl, 'زبون', photoHidden);
    accounts.set(email, {
      email,
      hash: simpleHash(`${email}::${password}`),
      role,
      fullName,
      photoUrl,
      photoHidden,
      homeCountry: String(body.countryCode || 'DZ').toUpperCase(),
      createdAt: new Date().toISOString(),
    });
    const signupResponse = json(201, {
      ok: true,
      role,
      message: isAdmin ? 'Here is the admin, let him enter!' : 'Account created successfully',
      user: {
        id: isAdmin ? 'admin-khadamati' : `user-${simpleHash(email)}`,
        email,
        role,
        fullName: fullName || (isAdmin ? 'مسؤول خدماتي' : email.split('@')[0]),
        photoUrl,
        photoHidden,
      },
    });
    signupResponse.headers['Set-Cookie'] = [userEmailCookie(email, event), userKeyCookie(email, event)];
    return signupResponse;
  }


  // --- Shops / الحوانيت -----------------------------------------------------
  if (normalizedPath === '/api/shops' && method === 'GET') {
    await hydrateShopData(false);
    const q = String(query.q || '').trim().toLowerCase();
    const category = String(query.category || '').trim();
    const list = shops.map(publicShop).filter((shop) => {
      const products = shopProducts.filter((p) => p.shopId === shop.id);
      const matchesCategory = !category || shop.category === category || products.some((p) => p.category === category);
      const haystack = `${shop.name} ${shop.category || ''} ${shop.wilaya} ${shop.commune} ${shop.description} ${products.map((p) => `${p.name} ${p.category}`).join(' ')}`.toLowerCase();
      return matchesCategory && (!q || haystack.includes(q));
    }).sort((a, b) => (Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0));
    return json(200, { shops: list, totalCount: list.length });
  }

  if (normalizedPath === '/api/shops' && method === 'POST') {
    await hydrateShopData(false);
    const token = String(body.sellerToken || randomBytes(18).toString('hex')).trim();
    const name = String(body.name || '').trim().slice(0, 100);
    if (!name) return json(400, { ok: false, error: 'shop_name_required' });
    const requestedId = String(body.id || '').trim();
    if (requestedId && shops.some((item) => item.id === requestedId)) return json(409, { ok: false, error: 'shop_exists' });
    const photo = String(body.photo || body.logo || '').slice(0, 900000);
    const shop = {
      id: requestedId || `shop-${Date.now()}-${shopSeq++}`,
      name,
      photo,
      logo: photo,
      category: String(body.category || 'أخرى').trim().slice(0, 80),
      wilaya: String(body.wilaya || '').trim().slice(0, 80),
      commune: String(body.commune || '').trim().slice(0, 80),
      phone: String(body.phone || '').trim().slice(0, 40),
      whatsapp: String(body.whatsapp || body.phone || '').trim().slice(0, 40),
      description: String(body.description || '').trim().slice(0, 1200),
      rating: Math.max(0, Math.min(5, Number(body.rating || 5))),
      reviewCount: Math.max(0, Number(body.reviewCount || 0)),
      ownerTokenHash: simpleHash(token),
      openNow: body.openNow !== false,
      openFrom: safeClock(body.openFrom, '08:00'),
      openTo: safeClock(body.openTo, '20:00'),
      openDays: safeOpenDays(body.openDays),
      hoursNote: String(body.hoursNote || '').slice(0, 160),
      lat: safeCoord(body.lat, -90, 90),
      lng: safeCoord(body.lng, -180, 180),
      beforePhotos: safePhotoList(body.beforePhotos),
      afterPhotos: safePhotoList(body.afterPhotos),
      completedCount: 0,
      createdAt: new Date().toISOString(),
    };
    shops.unshift(shop);
    const persisted = await saveSharedShop(shop);
    if (!persisted) {
      shops = shops.filter((item) => String(item.id) !== String(shop.id));
      return json(503, { error: 'shared_store_unavailable', message: 'تعذر حفظ الحانوت في قاعدة البيانات المشتركة. عاود المحاولة.' });
    }
    return json(201, { ok: true, shop: publicShop(shop), sellerToken: token, persisted: true, shared: true });
  }

  const shopOrdersMatch = normalizedPath.match(/^\/api\/shops\/([^/]+)\/orders$/);
  if (shopOrdersMatch) await hydrateShopData(false);
  if (shopOrdersMatch && method === 'GET') {
    const shop = ownedShop(event, decodeURIComponent(shopOrdersMatch[1]));
    if (!shop) return json(403, { ok: false, error: 'shop_owner_required' });
    const document = await readSharedDocument(true);
    const sharedOrders = (document.requests || [])
      .filter((request) => request.kind === 'order' && request.order && String(request.order.id || request.id) && (request.matched || []).some((match) => match.type === 'shop' && String(match.id) === String(shop.id)))
      .map((request) => {
        const localOrder = shopOrders.find((order) => String(order.id) === String(request.order.id || request.id)) || null;
        const paymentRequired = Boolean(request.paymentRequired || (request.order && request.order.paymentRequired) || (localOrder && localOrder.paymentRequired));
        const customerVisible = request.customerVisible !== undefined
          ? Boolean(request.customerVisible)
          : (localOrder && localOrder.customerVisible !== undefined ? Boolean(localOrder.customerVisible) : !paymentRequired);
        return {
          ...(request.order || {}),
          id: String(request.order.id || request.id),
          requestId: request.id,
          status: normalizeRequestStatus(request.status),
          customerName: request.customerName || '',
          customerVisible,
          paymentRequired,
          paymentStatus: request.paymentStatus || (localOrder && localOrder.paymentStatus) || (paymentRequired ? 'unpaid' : 'not_required'),
          feeDzd: request.feeDzd ?? (localOrder && localOrder.feeDzd) ?? (paymentRequired ? platformFee.smallFeeDzd : 0),
          paymentMethod: request.paymentMethod || (localOrder && localOrder.paymentMethod) || (paymentRequired ? platformFee.paymentMethod : ''),
          createdAt: request.createdAt,
          updatedAt: request.updatedAt,
        };
      });
    const seen = new Set(sharedOrders.map((order) => String(order.id)));
    const merged = sharedOrders.concat(shopOrders.filter((order) => order.shopId === shop.id && !seen.has(String(order.id))));
    return json(200, { orders: merged.map(publicShopOrder) });
  }
  if (shopOrdersMatch && method === 'POST') {
    const shop = shops.find((item) => item.id === decodeURIComponent(shopOrdersMatch[1]));
    if (!shop) return json(404, { ok: false, error: 'shop_not_found' });
    const product = shopProducts.find((p) => p.id === String(body.productId || '') && p.shopId === shop.id);
    if (!product || product.soldOut || product.quantity < 1) return json(400, { ok: false, error: 'product_unavailable' });
    const paymentRequired = leadFeeRequired();
    const order = {
      id: String(body.id || `order-${Date.now()}-${shopSeq++}`),
      shopId: shop.id,
      productId: product.id,
      productName: product.name,
      customerName: String(body.customerName || '').trim().slice(0, 100),
      phone: String(body.phone || '').trim().slice(0, 40),
      wilaya: String(body.wilaya || '').trim().slice(0, 80),
      quantity: Math.max(1, Number(body.quantity || 1)),
      note: String(body.note || '').trim().slice(0, 600),
      status: 'new',
      paymentRequired,
      paymentStatus: paymentRequired ? 'unpaid' : 'not_required',
      customerVisible: !paymentRequired,
      feeDzd: paymentRequired ? platformFee.smallFeeDzd : 0,
      paymentMethod: platformFee.paymentMethod,
      proof: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const customerToken = randomBytes(18).toString('hex');
    const orderRequest = {
      id: `order-${Date.now()}-${randomBytes(4).toString('hex')}`,
      kind: 'order',
      profession: product.name,
      wilaya: order.wilaya,
      commune: '',
      countryCode: String(shop.countryCode || 'DZ').toUpperCase(),
      problem: order.note,
      photo: '',
      customerName: order.customerName,
      phoneMasked: order.phone.replace(/\D/g, '').slice(-4),
      order: {
        id: order.id,
        productId: product.id,
        productName: product.name,
        quantity: order.quantity,
        note: order.note,
        price: Number(product.price || 0),
        wilaya: order.wilaya,
      },
      matched: [{ type: 'shop', id: String(shop.id), name: shop.name, category: shop.category || 'حانوت', city: shop.wilaya || '' }],
      status: 'new',
      paymentRequired,
      paymentStatus: order.paymentStatus,
      customerVisible: order.customerVisible,
      feeDzd: order.feeDzd,
      paymentMethod: order.paymentMethod,
      customerTokenHash: simpleHash(customerToken),
      customerUnread: false,
      ownerUnread: true,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    };
    order.requestId = orderRequest.id;
    shopOrders.unshift(order);
    product.quantity = Math.max(0, Number(product.quantity || 0) - order.quantity);
    if (product.quantity < 1) product.soldOut = true;
    await saveSharedProduct(product);
    await saveSharedRequest(orderRequest);
    return json(201, { ok: true, order: publicShopOrder(order), requestId: orderRequest.id, customerToken, contactReleased: !paymentRequired, paymentRequired });
  }

  const shopOrderDoneMatch = normalizedPath.match(/^\/api\/shops\/([^/]+)\/orders\/([^/]+)\/complete$/);
  if (shopOrderDoneMatch && method === 'POST') {
    await hydrateShopData(false);
    const shop = ownedShop(event, decodeURIComponent(shopOrderDoneMatch[1]));
    if (!shop) return json(403, { ok: false, error: 'shop_owner_required' });
    const order = shopOrders.find((item) => String(item.id) === decodeURIComponent(shopOrderDoneMatch[2]) && item.shopId === shop.id);
    if (!order) return json(404, { ok: false, error: 'order_not_found' });
    order.status = 'done';
    order.completedAt = new Date().toISOString();
    order.updatedAt = order.completedAt;
    shop.completedCount = Math.max(0, Number(shop.completedCount || 0)) + 1;
    await saveSharedShop(shop);
    await mutateSharedDocument((current) => ({
      ...current,
      requests: (current.requests || []).map((request) => String(request.id) === String(order.requestId)
        ? { ...request, status: 'done', completedAt: order.completedAt, updatedAt: order.completedAt, customerUnread: true }
        : request),
    }));
    return json(200, { ok: true, order: publicShopOrder(order) });
  }

  const shopOrderProofMatch = normalizedPath.match(/^\/api\/shops\/([^/]+)\/orders\/([^/]+)\/proof$/);
  if (shopOrderProofMatch) await hydrateShopData(false);
  if (shopOrderProofMatch && method === 'POST') {
    const shop = ownedShop(event, decodeURIComponent(shopOrderProofMatch[1]));
    if (!shop) return json(403, { ok: false, error: 'shop_owner_required' });
    const order = shopOrders.find((item) => item.id === decodeURIComponent(shopOrderProofMatch[2]) && item.shopId === shop.id);
    if (!order) return json(404, { ok: false, error: 'order_not_found' });
    const proof = String(body.proof || '').slice(0, 900000);
    if (!proof) return json(400, { ok: false, error: 'proof_required' });
    order.paymentStatus = 'pending';
    order.proof = proof;
    order.paymentMethodUsed = String(body.paymentMethod || order.paymentMethod || '').slice(0, 120);
    order.proofAt = new Date().toISOString();
    order.updatedAt = order.proofAt;
    return json(200, { ok: true, order: publicShopOrder(order) });
  }

  const shopProductMatch = normalizedPath.match(/^\/api\/shops\/([^/]+)\/products\/([^/]+)$/);
  if (shopProductMatch) await hydrateShopData(false);
  if (shopProductMatch) {
    const shop = ownedShop(event, decodeURIComponent(shopProductMatch[1]));
    if (!shop) return json(403, { ok: false, error: 'shop_owner_required' });
    const product = shopProducts.find((p) => p.id === decodeURIComponent(shopProductMatch[2]) && p.shopId === shop.id);
    if (!product) return json(404, { ok: false, error: 'product_not_found' });
    if (method === 'PATCH') {
      Object.assign(product, shopProductPayload({ ...product, ...body }));
      await saveSharedProduct(product);
      return json(200, { ok: true, product });
    }
    if (method === 'DELETE') {
      shopProducts = shopProducts.filter((p) => p.id !== product.id);
      await deleteSharedProduct(product.id);
      return json(200, { ok: true });
    }
  }

  const shopProductsMatch = normalizedPath.match(/^\/api\/shops\/([^/]+)\/products$/);
  if (shopProductsMatch) await hydrateShopData(false);
  if (shopProductsMatch && method === 'POST') {
    const shop = ownedShop(event, decodeURIComponent(shopProductsMatch[1]));
    if (!shop) return json(403, { ok: false, error: 'shop_owner_required' });
    const data = shopProductPayload(body);
    if (!data.name || !(data.price > 0)) return json(400, { ok: false, error: 'product_name_price_required' });
    const requestedProductId = String(body.id || '').trim();
    const product = { id: requestedProductId || `product-${Date.now()}-${shopSeq++}`, shopId: shop.id, ...data, createdAt: new Date().toISOString() };
    shopProducts.unshift(product);
    const persisted = await saveSharedProduct(product);
    if (!persisted) {
      shopProducts = shopProducts.filter((item) => String(item.id) !== String(product.id));
      return json(503, { error: 'shared_store_unavailable', message: 'تعذر حفظ المنتج في قاعدة البيانات المشتركة. عاود المحاولة.' });
    }
    return json(201, { ok: true, product, persisted: true, shared: true });
  }

  const shopMatch = normalizedPath.match(/^\/api\/shops\/([^/]+)$/);
  if (shopMatch) await hydrateShopData(false);
  if (shopMatch) {
    const id = decodeURIComponent(shopMatch[1]);
    const shop = shops.find((item) => item.id === id);
    if (!shop) return json(404, { ok: false, error: 'shop_not_found' });
    if (method === 'GET') {
      return json(200, { shop: publicShop(shop), products: shopProducts.filter((p) => p.shopId === shop.id) });
    }
    if (method === 'PATCH') {
      const owned = ownedShop(event, id);
      if (!owned) return json(403, { ok: false, error: 'shop_owner_required' });
      for (const key of ['name', 'photo', 'logo', 'category', 'wilaya', 'commune', 'phone', 'whatsapp', 'description']) {
        if (body[key] !== undefined) owned[key] = String(body[key] || '').slice(0, ['photo', 'logo'].includes(key) ? 900000 : 1200);
      }
      if (body.rating !== undefined) owned.rating = Math.max(0, Math.min(5, Number(body.rating || 0)));
      if (body.openNow !== undefined) owned.openNow = body.openNow !== false && body.openNow !== '0' && body.openNow !== 'false';
      if (body.openFrom !== undefined) owned.openFrom = safeClock(body.openFrom, safeClock(owned.openFrom, '08:00'));
      if (body.openTo !== undefined) owned.openTo = safeClock(body.openTo, safeClock(owned.openTo, '20:00'));
      if (body.openDays !== undefined) owned.openDays = safeOpenDays(body.openDays);
      if (body.hoursNote !== undefined) owned.hoursNote = String(body.hoursNote || '').slice(0, 160);
      if (body.lat !== undefined) owned.lat = safeCoord(body.lat, -90, 90);
      if (body.lng !== undefined) owned.lng = safeCoord(body.lng, -180, 180);
      if (body.beforePhotos !== undefined) owned.beforePhotos = safePhotoList(body.beforePhotos);
      if (body.afterPhotos !== undefined) owned.afterPhotos = safePhotoList(body.afterPhotos);
      owned.trusted = profileIsTrusted(owned);
      await saveSharedShop(owned);
      return json(200, { ok: true, shop: publicShop(owned) });
    }
    if (method === 'DELETE') {
      const owned = ownedShop(event, id);
      if (!owned) return json(403, { ok: false, error: 'shop_owner_required' });
      shops = shops.filter((item) => item.id !== id);
      shopProducts = shopProducts.filter((item) => item.shopId !== id);
      await deleteSharedShop(id);
      return json(200, { ok: true });
    }
  }

  const workerDetailMatch = normalizedPath.match(/^\/api\/workers\/(\d+)$/);
  if (workerDetailMatch && method === 'GET') {
    const allWorkers = await directoryWorkers();
    const worker = allWorkers.find((item) => String(item.id) === workerDetailMatch[1] && !blockedWorkerIds.has(Number(item.id)));
    if (!worker) return json(404, { ok: false, error: 'worker_not_found' });
    const profile = publicWorkerProfile(worker);
    if (!profile) return json(404, { ok: false, error: 'worker_not_found' });
    return json(200, profile);
  }

  if (normalizedPath === '/api/workers' && method === 'GET') {
    const q = String(query.q || '').trim().toLowerCase();
    const city = String(query.city || '').trim();
    const category = String(query.category || '').trim();
    const countryCode = String(query.countryCode || 'DZ').toUpperCase();
    const allWorkers = await directoryWorkers(true);
    const list = allWorkers.filter((w) => {
      if (blockedWorkerIds.has(Number(w.id))) return false;
      if (countryCode !== 'ALL' && String(w.countryCode || 'DZ').toUpperCase() !== countryCode) return false;
      if (category && w.category !== category) return false;
      if (city && w.city !== city) return false;
      if (q && !`${w.name} ${w.category} ${w.profession || ''} ${w.city} ${w.description || ''}`.toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => {
      const left = Date.parse(a.createdAt || '') || 0;
      const right = Date.parse(b.createdAt || '') || 0;
      return right - left;
    }).map((w) => {
      const profile = publicWorkerProfile(w);
      return profile ? { ...profile, feePaid: Boolean(w.feePaid) } : null;
    }).filter(Boolean);
    return json(200, list);
  }

  if (normalizedPath === '/api/workers' && method === 'POST') {
    if (isAdrarOutsideAlgeria(body.city, body.countryCode)) return json(400, { error: 'أدرار متاحة داخل الجزائر فقط.' });
    const profession = String(body.category || body.profession || 'مهنة').slice(0, 100);
    const requestedEmail = String(body.ownerEmail || body.email || '').trim().toLowerCase().slice(0, 160);
    const requestedOwnerKey = String(body.ownerKey || '').trim().slice(0, 80);
    const photoHidden = body.photoHidden === true || !String(body.photoUrl || '').trim();
    const directory = await directoryWorkers(true);
    const existing = directory.find((item) => (
      (requestedOwnerKey && String(item.ownerKey || '') === requestedOwnerKey)
      || (requestedEmail && String(item.ownerEmail || '').toLowerCase() === requestedEmail)
    )) || null;
    if (existing) {
      const updated = {
        ...existing,
        name: String(body.name || existing.name || 'حرفي جديد').slice(0, 100),
        category: profession || existing.category,
        profession: profession || existing.profession,
        city: String(body.city || existing.city || 'الجزائر').slice(0, 80),
        countryCode: String(body.countryCode || existing.countryCode || 'DZ').toUpperCase().slice(0, 2),
        priceDzd: Math.max(0, Number(body.priceDzd ?? existing.priceDzd ?? 0)),
        photoUrl: publicPhotoUrl(body.photoUrl || existing.photoUrl, profession || existing.profession, photoHidden),
        photoHidden,
        whatsappPhone: String(body.whatsappPhone || body.phone || existing.whatsappPhone || '').slice(0, 40),
        description: String(body.description ?? existing.description ?? '').slice(0, 1200),
        ownerEmail: requestedEmail || existing.ownerEmail || '',
        ownerKey: existing.ownerKey || requestedOwnerKey || simpleHash(requestedEmail || `${body.name || ''}|${body.city || ''}`),
        feePaid: true,
        leadFeePaid: existing.leadFeePaid === true,
        openNow: body.openNow !== false,
        openFrom: safeClock(body.openFrom, existing.openFrom || '08:00'),
        openTo: safeClock(body.openTo, existing.openTo || '20:00'),
        openDays: body.openDays !== undefined ? safeOpenDays(body.openDays) : safeOpenDays(existing.openDays),
        hoursNote: body.hoursNote !== undefined ? String(body.hoursNote || '').slice(0, 160) : String(existing.hoursNote || '').slice(0, 160),
        lat: body.lat !== undefined ? safeCoord(body.lat, -90, 90) : existing.lat,
        lng: body.lng !== undefined ? safeCoord(body.lng, -180, 180) : existing.lng,
        beforePhotos: body.beforePhotos !== undefined ? safePhotoList(body.beforePhotos) : safePhotoList(existing.beforePhotos),
        afterPhotos: body.afterPhotos !== undefined ? safePhotoList(body.afterPhotos) : safePhotoList(existing.afterPhotos),
        updatedAt: new Date().toISOString(),
      };
      const saved = await saveSharedWorker(updated);
      if (!saved) return json(503, { error: 'shared_store_unavailable', message: 'تعذر حفظ الملف في قاعدة البيانات المشتركة. عاود المحاولة.' });
      workers = [updated, ...workers.filter((item) => String(item.id) !== String(updated.id))];
      return json(200, {
        ...publicWorkerProfile(updated), ownerKey: updated.ownerKey || '', visible: true, aiEnabled: true, feeRequired: false,
        smallFeeDzd: 0, paymentMethod: '', persisted: true, shared: true,
        message: 'راك سجلت وبان ملفك للزبائن، مرحبا بيك. الذكاء الاصطناعي يخدم معاك.',
      });
    }
    const existingIds = new Set(directory.map((item) => Number(item.id)).filter((value) => Number.isFinite(value)));
    let nextId = Date.now();
    while (existingIds.has(nextId)) nextId += 1;
    const ownerEmail = requestedEmail || `worker-${nextId}@khadamati.local`;
    const next = {
      id: nextId,
      name: String(body.name || 'حرفي جديد').slice(0, 100),
      category: profession,
      profession,
      city: String(body.city || 'الجزائر').slice(0, 80),
      countryCode: String(body.countryCode || 'DZ').toUpperCase().slice(0, 2),
      priceDzd: Math.max(0, Number(body.priceDzd || 0)),
      rating: 5,
      reviewCount: 0,
      topListing: false,
      photoUrl: publicPhotoUrl(body.photoUrl, profession, photoHidden),
      photoHidden,
      whatsappPhone: String(body.whatsappPhone || body.phone || '').slice(0, 40),
      description: String(body.description || '').slice(0, 1200),
      ownerEmail,
      ownerKey: requestedOwnerKey || simpleHash(ownerEmail),
      feePaid: true,
      leadFeePaid: false,
      openNow: body.openNow !== false,
      openFrom: safeClock(body.openFrom, '08:00'),
      openTo: safeClock(body.openTo, '20:00'),
      openDays: safeOpenDays(body.openDays),
      hoursNote: String(body.hoursNote || '').slice(0, 160),
      lat: safeCoord(body.lat, -90, 90),
      lng: safeCoord(body.lng, -180, 180),
      beforePhotos: safePhotoList(body.beforePhotos),
      afterPhotos: safePhotoList(body.afterPhotos),
      completedCount: 0,
      createdAt: new Date().toISOString(),
    };
    workers = [next, ...workers];
    const saved = await saveSharedWorker(next);
    if (!saved) {
      workers = workers.filter((item) => String(item.id) !== String(next.id));
      return json(503, { error: 'shared_store_unavailable', message: 'تعذر حفظ الملف في قاعدة البيانات المشتركة. عاود المحاولة.' });
    }
    return json(201, {
      ...next,
      visible: true,
      aiEnabled: true,
      feeRequired: false,
      smallFeeDzd: 0,
      paymentMethod: '',
      persisted: true,
      shared: true,
      message: 'راك سجلت وبان ملفك للزبائن، مرحبا بيك. الذكاء الاصطناعي يخدم معاك، وأول ما يطلبك زبون نعلموك هنا. الزبائن مجانيون 100%.',
    });
  }

  if (normalizedPath === '/api/workers/delete' && method === 'POST') {
    const email = String(body.email || cookieValue(event, USER_EMAIL_COOKIE) || '').trim().toLowerCase();
    const ownerKey = String(body.ownerKey || cookieValue(event, USER_KEY_COOKIE) || '').trim();
    const workerId = String(body.workerId || '').trim();
    const directory = await directoryWorkers();
    const worker = directory.find((item) => workerId && String(item.id) === workerId)
      || directory.find((item) => email && item.ownerKey === simpleHash(email))
      || directory.find((item) => ownerKey && item.ownerKey === ownerKey);
    if (!worker) return json(404, { ok: false, error: 'worker_not_found' });
    const emailMatches = Boolean(email && worker.ownerKey && simpleHash(email) === worker.ownerKey);
    const keyMatches = Boolean(ownerKey && worker.ownerKey && ownerKey === worker.ownerKey);
    if (!emailMatches && !keyMatches) return json(403, { ok: false, error: 'worker_owner_required' });
    workers = workers.filter((item) => String(item.id) !== String(worker.id));
    sharedStoreCache = {
      at: Date.now(),
      workers: (sharedStoreCache.workers || []).filter((item) => String(item.id) !== String(worker.id)),
    };
    const profileIndex = craftProfiles.findIndex((item) => String(item.ownerEmail || '').toLowerCase() === email);
    if (profileIndex >= 0) craftProfiles.splice(profileIndex, 1);
    await removeSharedWorker(worker.id, worker.ownerKey);
    return json(200, { ok: true, deleted: String(worker.id) });
  }

  if (normalizedPath === '/api/marketplace/summary' && method === 'GET') {
    const directory = await directoryWorkers();
    return json(200, {
      workerCount: directory.length,
      bookingCount: bookings.length,
      cities: Array.from(new Set(directory.map((w) => w.city))),
    });
  }

  if (normalizedPath === '/api/bookings' && method === 'GET') {
    return json(200, bookings);
  }

  if (normalizedPath === '/api/bookings' && method === 'POST') {
    const allWorkers = await directoryWorkers();
    const worker = allWorkers.find((w) => String(w.id) === String(body.workerId)) || null;
    if (!worker) return json(404, { ok: false, error: 'worker_not_found' });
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
    const paymentRequired = leadFeeRequired(worker);
    const lead = {
      id: `work-${Date.now()}-${workSeq++}`,
      kind: 'worker',
      bookingId: created.id,
      workerId: created.workerId,
      workerName: created.workerName,
      workerEmail: String(worker?.ownerEmail || '').toLowerCase(),
      workerOwnerKey: String(worker?.ownerKey || ''),
      profession: String(worker?.category || worker?.profession || 'مهنة'),
      city: String(worker?.city || ''),
      countryCode: String(worker?.countryCode || 'DZ'),
      customerName: created.customerName,
      phone: created.phone,
      address: created.address,
      notes: created.notes,
      paymentRequired,
      paymentStatus: paymentRequired ? 'unpaid' : 'not_required',
      customerVisible: !paymentRequired,
      feeDzd: paymentRequired ? platformFee.smallFeeDzd : 0,
      paymentMethod: platformFee.paymentMethod,
      proof: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    workLeads = [lead, ...workLeads];
    created.leadId = lead.id;
    created.contactReleased = !paymentRequired;
    created.paymentRequired = paymentRequired;
    created.feeDzd = lead.feeDzd;
    created.paymentMethod = lead.paymentMethod;
    bookings = [created, ...bookings];
    return json(201, created);
  }

  const bookingDoneMatch = normalizedPath.match(/^\/api\/bookings\/(\d+)\/complete$/);
  if (bookingDoneMatch && method === 'POST') {
    const booking = bookings.find((item) => String(item.id) === bookingDoneMatch[1]);
    if (!booking) return json(404, { ok: false, error: 'booking_not_found' });
    const ownerKey = String(body.ownerKey || '').trim();
    const worker = workers.find((item) => String(item.id) === String(booking.workerId));
    if (ownerKey && worker && String(worker.ownerKey || '') !== ownerKey) return json(403, { ok: false, error: 'booking_owner_required' });
    booking.status = 'completed';
    booking.completedAt = new Date().toISOString();
    return json(200, { ok: true, booking });
  }

  if (normalizedPath === '/api/growth/lead' && method === 'POST') {
    const allWorkers = await directoryWorkers();
    const worker = allWorkers.find((w) => String(w.id) === String(body.workerId)) || null;
    if (!worker) return json(404, { ok: false, error: 'worker_not_found' });
    const paymentRequired = leadFeeRequired(worker);
    const lead = {
      id: `work-${Date.now()}-${workSeq++}`,
      kind: 'worker',
      bookingId: Number(body.bookingId || 0) || null,
      workerId: Number(worker.id),
      workerName: String(worker.name || 'حرفي'),
      workerEmail: String(body.workerEmail || worker.ownerEmail || '').toLowerCase(),
      workerOwnerKey: String(worker.ownerKey || ''),
      profession: String(worker.category || worker.profession || 'مهنة'),
      city: String(worker.city || ''),
      countryCode: String(worker.countryCode || 'DZ').toUpperCase(),
      customerName: String(body.customerName || '').slice(0, 100),
      phone: String(body.phone || '').slice(0, 40),
      address: String(body.address || '').slice(0, 300),
      notes: String(body.notes || '').slice(0, 600),
      paymentRequired,
      paymentStatus: paymentRequired ? 'unpaid' : 'not_required',
      customerVisible: !paymentRequired,
      feeDzd: paymentRequired ? platformFee.smallFeeDzd : 0,
      paymentMethod: platformFee.paymentMethod,
      proof: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    workLeads = [lead, ...workLeads];
    return json(201, { ok: true, lead: publicWorkLead(lead), contactReleased: !paymentRequired });
  }

  if (normalizedPath === '/api/platform-fee/status' && method === 'GET') {
    // Optional small fee for a real matched customer request. Admin can switch it off.
    return json(200, {
      entryFree: true,
      registrationFree: true,
      paymentAtFirstEntry: false,
      paymentOnlyWhenWorkFound: Boolean(platformFee.smallFeeEnabled),
      feeRequiredAtRegistration: false,
      feeRequiredAtFirstEntry: false,
      feeRequiredWhenWorkFound: Boolean(platformFee.smallFeeEnabled),
      smallFeeEnabled: platformFee.smallFeeEnabled,
      smallFeeDzd: platformFee.smallFeeEnabled ? platformFee.smallFeeDzd : 0,
      paymentMethod: platformFee.paymentMethod,
      feeRequired: false,
      alreadyHiredThisCraftsman: false,
      mandatoryBeforeService: false,
      mandatoryBeforeCustomerContact: Boolean(platformFee.smallFeeEnabled),
      mandatoryAfterService: false,
      leadFeeRequired: Boolean(platformFee.smallFeeEnabled),
      updatedAt: platformFee.updatedAt,
    });
  }

  if (normalizedPath === '/api/growth/fee' && method === 'GET') {
    return json(200, {
      registrationFree: true,
      paymentAtFirstEntry: false,
      paymentOnlyWhenWorkFound: Boolean(platformFee.smallFeeEnabled),
      feeRequiredAtRegistration: false,
      feeRequiredAtFirstEntry: false,
      feeRequiredWhenWorkFound: Boolean(platformFee.smallFeeEnabled),
      leadFeeRequired: Boolean(platformFee.smallFeeEnabled),
      smallFeeDzd: platformFee.smallFeeEnabled ? platformFee.smallFeeDzd : 0,
      paymentMethod: platformFee.paymentMethod,
      smallFeeEnabled: platformFee.smallFeeEnabled,
    });
  }

  if (normalizedPath === '/api/admin/platform-fee' && method === 'PATCH') {
    platformFee = {
      smallFeeEnabled: Boolean(body.smallFeeEnabled),
      smallFeeDzd: Math.max(0, Number(body.smallFeeDzd ?? 100)),
      paymentMethod: String(body.paymentMethod || platformFee.paymentMethod || 'BaridiMob / CCP').slice(0, 160),
      updatedAt: new Date().toISOString(),
    };
    if (!platformFee.smallFeeEnabled) {
      releaseWorkerLeadsForAll('not_required');
    }
    return json(200, {
      entryFree: true,
      registrationFree: true,
      paymentAtFirstEntry: false,
      paymentOnlyWhenWorkFound: Boolean(platformFee.smallFeeEnabled),
      feeRequiredAtRegistration: false,
      feeRequiredAtFirstEntry: false,
      feeRequiredWhenWorkFound: Boolean(platformFee.smallFeeEnabled),
      smallFeeEnabled: platformFee.smallFeeEnabled,
      smallFeeDzd: platformFee.smallFeeEnabled ? platformFee.smallFeeDzd : 0,
      paymentMethod: platformFee.paymentMethod,
      feeRequired: false,
      alreadyHiredThisCraftsman: false,
      mandatoryBeforeService: false,
      mandatoryBeforeCustomerContact: Boolean(platformFee.smallFeeEnabled),
      mandatoryAfterService: false,
      leadFeeRequired: Boolean(platformFee.smallFeeEnabled),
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

  if (normalizedPath === '/api/admin/moderation' && method === 'GET') {
    const document = await readSharedDocument(true);
    const requests = new Map((document.requests || []).map((request) => [String(request.id), request]));
    const messages = (document.messages || []).slice(0, 120).map((message) => ({
      id: message.id,
      requestId: message.requestId,
      senderType: message.senderType,
      text: maskPhoneText(message.text),
      hidden: Boolean(message.hidden),
      createdAt: message.createdAt,
      requestTitle: (requests.get(String(message.requestId)) || {}).profession || '',
    }));
    const reviews = (document.reviews || []).slice(0, 120).map((review) => ({
      id: review.id,
      targetType: review.targetType,
      targetId: review.targetId,
      rating: review.rating,
      text: review.text,
      customerName: review.customerName,
      hidden: Boolean(review.hidden),
      createdAt: review.createdAt,
    }));
    return json(200, { ok: true, messages, reviews });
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
    const lastUser = String(lastUserMsg.content || lastUserMsg.text || body.message || body.question || '');
    const selected = normalizeLanguage(body.language, 'ar');
    const language = detectLanguage(lastUser, selected);
    const copy = copyFor(language);
    const city = String(body.city || '').trim();
    const category = String(body.category || '').trim();
    const budgetDzd = typeof body.budgetDzd === 'number' && body.budgetDzd > 0 ? body.budgetDzd : null;
    const minimumRating = typeof body.minimumRating === 'number' ? body.minimumRating : 0;
    const rejected = Array.isArray(body.rejectedWorkerIds) ? body.rejectedWorkerIds : [];

    if (LESSON_RE.test(lastUser) || body.mode === 'lessons' || /[0-9]\s*[xX]\s*[+\-]/.test(lastUser) || /\b\d{1,3}\s*[-–]\s*\d{1,3}\s*[-–]\s*\d{1,3}\b/.test(lastUser)) {
      const lessonResult = await runAI({
        question: lastUser,
        messages,
        language,
        previousAnswers: [],
        mode: 'lessons',
      });
      return json(200, {
        reply: lessonResult.reply,
        speech: lessonResult.speech,
        language: lessonResult.language || language,
        refused: !!lessonResult.refused,
        provider: lessonResult.provider,
        category: '',
        city: '',
        budgetDzd: null,
        minimumRating: 0,
        candidates: [],
      });
    }

    if (hasSecretRequest(lastUser)) {
      return json(200, { reply: copy.secret, language, refused: true, category: '', city: '', budgetDzd: null, minimumRating: 0, candidates: [] });
    }
    if (EXACT_REGISTER_RE.test(lastUser)) {
      return json(200, { reply: exactRegisterAnswer(language), language, refused: false, category: '', city: '', budgetDzd: null, minimumRating: 0, candidates: [] });
    }
    const background = backgroundFor(lastUser);
    if (background) {
      return json(200, { reply: backgroundReply(language, background), language, background, refused: false, category: '', city: '', budgetDzd: null, minimumRating: 0, candidates: [] });
    }
    const previousUser = [...messages].reverse().slice(1).find((m) => m && m.role === 'user') || {};
    const previous = String(previousUser.content || previousUser.text || '');
    const repeated = previous && normKey(previous) === normKey(lastUser);
    if (repeated && SERVICE_INTENT_RE.test(lastUser)) {
      return json(200, {
        reply: repeatReplyFor(lastUser, language),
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
    const appReply = answerAppQuestion(lastUser, language);
    if (appReply) {
      return json(200, {
        reply: appReply,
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
    if (SERVICE_INTENT_RE.test(lastUser)) {
      return json(200, { reply: supportFallback(language), language, refused: false, category: '', city: '', budgetDzd: null, minimumRating: 0, candidates: [] });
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

    const publicWorkers = workers.filter((w) => !blockedWorkerIds.has(w.id));
    const matched = publicWorkers.filter((w) => {
      if (rejected.includes(w.id)) return false;
      if (inferredCategory && w.category !== inferredCategory) return false;
      if (city && !w.city.includes(city)) return false;
      if (budgetDzd && w.priceDzd > budgetDzd) return false;
      if (minimumRating > 0 && w.rating < minimumRating) return false;
      return true;
    });
    const picks = matched.slice(0, 3);
    const candidates = picks.map((worker) => ({
      worker,
      reason: `${worker.category} · ${worker.city} · ⭐${worker.rating}`,
    }));

    const wantsWorkers = !!(inferredCategory || city || /(حرفي|حرفيين|مهني|سباك|سبّاك|كهربائي|تكييف|حلاق|نجار|غسيل|تصليح|توصيل|worker|craftsman|artisan|plombier|electricien|climatisation|coiffeur|menuisier|plumber|electrician|carpenter|fontanero|artesano|handwerker|artigiano|usta|profissional)/i.test(lastUser));
    const isPositive = POSITIVE_RE.test(lastUser) && !inferredCategory && !city;
    const isAppInfo = /(khadamati|خدماتي|تطبيق|app|application|what is khadamati|what does khadamati|واش هي خدماتي|ما هي خدماتي|شنو خدماتي)/i.test(lastUser) && !inferredCategory && !city;
    const reply = isPositive
      ? copy.positive
      : isAppInfo
        ? copy.appInfo
        : wantsWorkers && picks.length > 0
          ? localizeReply(language, 'found', { n: picks.length })
          : wantsWorkers
            ? copy.noWorkers
            : supportFallback(language);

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

  // --- Craftsman registration (free and immediately visible) -----------------
  if (normalizedPath === '/api/craftsman/register' && method === 'POST') {
    const email = String(body.email || body.ownerEmail || '').trim().toLowerCase();
    const profession = String(body.profession || body.otherProfession || body.category || 'مهنة أخرى').trim().slice(0, 100);
    const photoHidden = body.photoHidden === true || !String(body.photoUrl || '').trim();
    const profile = {
      id: `c-${simpleHash(email || String(Date.now()))}`,
      ownerEmail: email,
      name: String(body.name || 'مهني جديد').trim().slice(0, 100),
      phone: String(body.phone || '').trim().slice(0, 40),
      photoUrl: publicPhotoUrl(body.photoUrl, profession || 'مهنة أخرى', photoHidden),
      photoHidden,
      category: profession || 'مهنة أخرى',
      profession: profession || 'مهنة أخرى',
      city: String(body.city || 'الجزائر').trim().slice(0, 80),
      countryCode: String(body.countryCode || 'DZ').toUpperCase().slice(0, 2),
      priceDzd: Math.max(0, Number(body.priceDzd || 0)),
      description: String(body.description || '').slice(0, 1200),
    };
    if (isAdrarOutsideAlgeria(profile.city, profile.countryCode)) return json(400, { error: 'أدرار متاحة داخل الجزائر فقط.' });
    craftProfiles.push(profile);
    // Registration and visibility are always free. The optional fee applies
    // only to a real matched customer lead.
    const existingDirectory = await directoryWorkers();
    const existingIds = new Set(existingDirectory.map((item) => Number(item.id)).filter((value) => Number.isFinite(value)));
    let createdId = Date.now();
    while (existingIds.has(createdId)) createdId += 1;
    const created = {
      id: createdId,
      name: profile.name, category: profile.category, profession: profile.profession, city: profile.city,
      countryCode: profile.countryCode, priceDzd: profile.priceDzd, rating: 5, reviewCount: 0,
      topListing: false, photoUrl: profile.photoUrl, photoHidden: profile.photoHidden, whatsappPhone: profile.phone,
      description: profile.description, ownerEmail: profile.ownerEmail,
      ownerKey: simpleHash(profile.ownerEmail || String(Date.now())), feePaid: true, leadFeePaid: false,
      openNow: body.openNow !== false,
      openFrom: safeClock(body.openFrom, '08:00'),
      openTo: safeClock(body.openTo, '20:00'),
      openDays: safeOpenDays(body.openDays),
      hoursNote: String(body.hoursNote || '').slice(0, 160),
      lat: safeCoord(body.lat, -90, 90),
      lng: safeCoord(body.lng, -180, 180),
      beforePhotos: safePhotoList(body.beforePhotos),
      afterPhotos: safePhotoList(body.afterPhotos),
      completedCount: 0,
      createdAt: new Date().toISOString(),
    };
    workers = [created, ...workers];
    const createdPhone = String(created.whatsappPhone || '').replace(/\D/g, '');
    const suspect = createdPhone ? findSimilarProfiles().find((item) => item.id !== profile.id
      && String(item.ownerEmail || '').toLowerCase() !== email
      && String(item.phone || '').replace(/\D/g, '') === createdPhone
      && (item.reasons || []).some((reason) => reason === 'duplicate_phone' || reason === 'duplicate_photo')) : null;
    if (suspect) {
      blockedWorkerIds.add(created.id);
      created.blocked = true;
      created.feePaid = false;
      warnings = [{
        id: warnings.length + 1,
        kind: 'similar_profile',
        workerId: created.id,
        suspectSummary: `ملف مشابه: ${created.name} · ${created.city}`,
        reasons: suspect.reasons,
        messageDarija: 'هذا مشابه بيه، تواخو الحذر - هذا الحساب مشابه لحساب آخر، حذاري، ما تتعاملوش معاه حتى نتأكدو',
        createdAt: new Date().toISOString(),
      }, ...warnings].slice(0, 200);
      return json(201, {
        ok: true, blocked: true, worker: created, feeRequired: false, feePaid: false,
        smallFeeDzd: 0, paymentMethod: platformFee.paymentMethod,
        message: 'تم إيقاف هذا الملف مؤقتاً لأنه مشابه لملف آخر. تواصل مع المسؤول للتحقق.',
      });
    }
    const persisted = await saveSharedWorker(created);
    if (!persisted) {
      workers = workers.filter((item) => String(item.id) !== String(created.id));
      return json(503, {
        error: 'shared_store_unavailable',
        message: 'تعذر حفظ الملف في قاعدة البيانات المشتركة. عاود المحاولة بعد لحظات.',
      });
    }
    return json(201, {
      ok: true, worker: created, feePaid: true,
      feeRequired: false,
      visible: true,
      aiEnabled: true,
      smallFeeDzd: 0,
      paymentMethod: '',
      persisted: true,
      shared: true,
      message: 'راك سجلت وبان ملفك للزبائن، مرحبا بيك. الذكاء الاصطناعي يخدم معاك. الزبائن مجانيون 100%.',
    });
  }

  if (normalizedPath === '/api/craftsman/fee-status' && method === 'GET') {
    const email = String(query.email || '').toLowerCase();
    const directory = await directoryWorkers();
    const worker = directory.find((item) => email && String(item.ownerEmail || '').toLowerCase() === email) || null;
    return json(200, {
      required: false,
      smallFeeEnabled: platformFee.smallFeeEnabled,
      leadFeeRequired: Boolean(platformFee.smallFeeEnabled),
      smallFeeDzd: 0,
      paymentMethod: platformFee.paymentMethod,
      paid: true,
      workerVisible: Boolean(worker),
      aiEnabled: Boolean(worker),
    });
  }

  if (normalizedPath === '/api/craftsman/pay' && method === 'POST') {
    const payEmail = String(body.email || '').trim().toLowerCase();
    const blockedPay = workers.find((w) => w.ownerEmail === payEmail && blockedWorkerIds.has(w.id));
    if (blockedPay) return json(403, { ok: false, error: 'profile_blocked', message: 'هذا الملف موقوف مؤقتاً للتحقق الأمني.' });
    const email = String(body.email || '').toLowerCase();
    craftsmanFees.set(email, { paid: true, paidAt: new Date().toISOString() });
    workers = workers.map((w) => (w.ownerEmail === email ? { ...w, feePaid: true, leadFeePaid: true } : w));
    return json(200, { ok: true, paid: true });
  }

  // --- User security reports (fake profiles, strange logins, scams) ----------
  if (normalizedPath === '/api/security/reports' && method === 'POST') {
    const report = {
      id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      kind: String(body.kind || 'other').slice(0, 30),
      summary: String(body.summary || '').slice(0, 500),
      details: String(body.details || '').slice(0, 2000),
      action: String(body.action || 'report').slice(0, 30),
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    securityReports.unshift(report);
    securityReports.splice(200);
    return json(200, { ok: true, report });
  }
  if (normalizedPath === '/api/security/reports' && method === 'GET') {
    if (!hasValidAdminToken(event)) return json(401, { error: 'unauthorized' });
    return json(200, { reports: securityReports, totalCount: securityReports.length });
  }
  const reportResolveMatch = normalizedPath.match(/^\/api\/security\/reports\/([^/]+)\/resolve$/);
  if (reportResolveMatch && method === 'POST') {
    if (!hasValidAdminToken(event)) return json(401, { error: 'unauthorized' });
    const id = decodeURIComponent(reportResolveMatch[1]);
    const report = securityReports.find((item) => item.id === id);
    if (!report) return json(404, { error: 'not_found' });
    report.status = 'resolved';
    report.resolvedAt = new Date().toISOString();
    return json(200, { ok: true, report });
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

  if (normalizedPath === '/api/admin/shop-payments' && method === 'GET') {
    const list = shopOrders.map((order) => ({
      ...publicShopOrder(order),
      customerName: order.customerName,
      phone: order.phone,
      wilaya: order.wilaya,
      shopName: (shops.find((shop) => shop.id === order.shopId) || {}).name || '',
    }));
    return json(200, { orders: list, totalCount: list.length });
  }

  const adminShopConfirm = normalizedPath.match(/^\/api\/admin\/shop-payments\/([^/]+)\/(confirm|reject)$/);
  if (adminShopConfirm && method === 'POST') {
    const order = shopOrders.find((item) => item.id === decodeURIComponent(adminShopConfirm[1]));
    if (!order) return json(404, { ok: false, error: 'not_found' });
    if (adminShopConfirm[2] === 'confirm') {
      order.paymentStatus = 'paid';
      order.customerVisible = true;
      order.confirmedAt = new Date().toISOString();
    } else {
      order.paymentStatus = 'rejected';
      order.customerVisible = false;
    }
    order.updatedAt = new Date().toISOString();
    return json(200, { ok: true, order });
  }

  if (normalizedPath === '/api/admin/work-payments' && method === 'GET') {
    return json(200, { leads: workLeads.map((lead) => ({ ...lead })), totalCount: workLeads.length });
  }

  const adminWorkConfirm = normalizedPath.match(/^\/api\/admin\/work-payments\/([^/]+)\/(confirm|reject)$/);
  if (adminWorkConfirm && method === 'POST') {
    const lead = workLeads.find((item) => item.id === decodeURIComponent(adminWorkConfirm[1]));
    if (!lead) return json(404, { ok: false, error: 'not_found' });
    if (adminWorkConfirm[2] === 'confirm') {
      lead.paymentStatus = 'paid';
      lead.customerVisible = true;
      lead.confirmedAt = new Date().toISOString();
      const directory = await directoryWorkers();
      const paidWorker = directory.find((item) => String(item.id) === String(lead.workerId));
      if (paidWorker) {
        paidWorker.feePaid = true;
        paidWorker.leadFeePaid = true;
        paidWorker.feePaidAt = lead.confirmedAt;
        const local = workers.find((item) => String(item.id) === String(lead.workerId));
        if (local) { local.feePaid = true; local.leadFeePaid = true; local.feePaidAt = lead.confirmedAt; }
        await saveSharedWorker(paidWorker);
      }
    } else {
      lead.paymentStatus = 'rejected';
      lead.customerVisible = false;
    }
    lead.updatedAt = new Date().toISOString();
    return json(200, { ok: true, lead: { ...lead } });
  }

  if (normalizedPath === '/api/admin/workers' && method === 'GET') {
    const directory = await directoryWorkers();
    const list = directory.map((w) => ({ ...w, feePaid: Boolean(w.feePaid), feeRequired: workFeeRequired(w), blocked: blockedWorkerIds.has(Number(w.id)) }));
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
    const directory = await directoryWorkers();
    const worker = directory.find((item) => Number(item.id) === id);
    if (!worker) return json(404, { error: 'not_found' });
    const paid = Boolean(body.paid);
    worker.feePaid = paid;
    const local = workers.find((item) => Number(item.id) === id);
    if (local) local.feePaid = paid;
    if (worker.ownerEmail) craftsmanFees.set(worker.ownerEmail, { paid, paidAt: paid ? new Date().toISOString() : null });
    if (paid) releaseWorkerLeads(id, 'paid');
    await saveSharedWorker(worker);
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
    const email = String(query.email || cookieValue(event, USER_EMAIL_COOKIE) || '').trim().toLowerCase();
    const ownerKey = String(query.ownerKey || cookieValue(event, USER_KEY_COOKIE) || '').trim();
    const directory = await directoryWorkers();
    const worker = directory.find((item) => email && String(item.ownerEmail || '').toLowerCase() === email)
      || directory.find((item) => ownerKey && String(item.ownerKey || '') === ownerKey)
      || null;
    if (!worker) {
      return json(200, { paid: true, required: false, hasCraftsmanProfile: false, blockedForUnpaidFee: false, unpaidVoiceMessageDarija: '' });
    }
    return json(200, {
      paid: true,
      required: false,
      hasCraftsmanProfile: true,
      blockedForUnpaidFee: false,
      feeDzd: 0,
      paymentMethod: '',
      unpaidVoiceMessageDarija: '',
    });
  }

  if (normalizedPath === '/api/workers/my-jobs' && method === 'GET') {
    const email = String(query.email || '').toLowerCase();
    const ownerKey = String(query.ownerKey || '');
    if (!email && !ownerKey) return json(200, { jobs: [] });
    const jobs = workLeads
      .filter((lead) => lead.kind === 'worker' && (
        (email && String(lead.workerEmail || '').toLowerCase() === email) ||
        (ownerKey && String(lead.workerOwnerKey || '') === ownerKey)
      ))
      .map(publicWorkLead);
    return json(200, { jobs });
  }

  const workerProofMatch = normalizedPath.match(/^\/api\/workers\/jobs\/([^/]+)\/proof$/);
  if (workerProofMatch && method === 'POST') {
    const email = String(body.email || '').toLowerCase();
    const ownerKey = String(body.ownerKey || '');
    const lead = workLeads.find((item) => item.id === decodeURIComponent(workerProofMatch[1]));
    const ownsLead = lead && lead.kind === 'worker' && (
      (email && String(lead.workerEmail || '').toLowerCase() === email) ||
      (ownerKey && String(lead.workerOwnerKey || '') === ownerKey)
    );
    if (!ownsLead) return json(403, { ok: false, error: 'work_owner_required' });
    const proof = String(body.proof || '').slice(0, 900000);
    if (!proof) return json(400, { ok: false, error: 'proof_required' });
    lead.paymentStatus = 'pending';
    lead.proof = proof;
    lead.paymentMethodUsed = String(body.paymentMethod || lead.paymentMethod || '').slice(0, 120);
    lead.proofAt = new Date().toISOString();
    lead.updatedAt = lead.proofAt;
    return json(200, { ok: true, job: publicWorkLead(lead) });
  }

  if (normalizedPath === '/api/workers/activate-payment' && method === 'POST') {
    const email = String(body.email || cookieValue(event, USER_EMAIL_COOKIE) || '').trim().toLowerCase();
    const ownerKey = String(body.ownerKey || cookieValue(event, USER_KEY_COOKIE) || '').trim();
    const paymentRef = String(body.paymentRef || '').trim();
    const directory = await directoryWorkers();
    const worker = directory.find((item) => email && String(item.ownerEmail || '').toLowerCase() === email)
      || directory.find((item) => ownerKey && String(item.ownerKey || '') === ownerKey)
      || null;
    if (!worker) return json(404, { ok: false, error: 'worker_not_found' });
    if (paymentRef.length < 3 && leadFeeRequired(worker)) {
      return json(400, { ok: false, error: 'payment_reference_required' });
    }
    const index = workers.findIndex((item) => String(item.id) === String(worker.id));
    const paidWorker = { ...worker, feePaid: true, leadFeePaid: true, feePaidAt: new Date().toISOString() };
    if (index >= 0) workers[index] = { ...workers[index], feePaid: true, leadFeePaid: true, feePaidAt: paidWorker.feePaidAt };
    if (worker.ownerEmail) craftsmanFees.set(String(worker.ownerEmail).toLowerCase(), { paid: true, paidAt: paidWorker.feePaidAt });
    releaseWorkerLeads(worker.id, 'paid');
    await saveSharedWorker(paidWorker);
    return json(200, {
      ok: true,
      paid: true,
      worker: { ...publicWorkerProfile(paidWorker), feePaid: true, aiEnabled: true },
      voiceMessageDarija: 'تم تأكيد الدفع. معلومات الزبون ولّت ظاهرة ليك، والملف يبقى ظاهر للزبائن. مرحبا بيك.',
    });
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
    if (EXACT_REGISTER_RE.test(lastUser)) {
      return json(200, { reply: exactRegisterAnswer(language), language, background: null, refused: false });
    }
    const background = backgroundFor(lastUser);
    const appReply = answerAppQuestion(lastUser, language);
    const previousUser = [...messages].reverse().slice(1).find((m) => m && m.role === 'user') || {};
    const previous = String(previousUser.content || previousUser.text || '');
    const repeated = previous && normKey(previous) === normKey(lastUser);
    if (repeated && SERVICE_INTENT_RE.test(lastUser)) {
      return json(200, { reply: repeatReplyFor(lastUser, language), language, background: null, refused: false });
    }
    if (!appReply && background) {
      return json(200, { reply: backgroundReply(language, background), language, background, refused: false });
    }
    if (!appReply && SERVICE_INTENT_RE.test(lastUser)) {
      return json(200, { reply: supportFallback(language), language, background: null, refused: false });
    }
    if (!appReply && isOutOfScope(lastUser, 'service')) {
      return json(200, { reply: copyFor(language).scopeService, language, background: null, refused: true });
    }
    const reply = appReply || (background ? backgroundReply(language, background) : supportFallback(language));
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
    register: 'تبع هذي الخطوات: ١) اضغط «حسابي» في الشريط السفلي. ٢) إذا ما عندكش حساب، اضغط «تسجيل الدخول» ثم «إنشاء حساب». ٣) بعد الدخول اختار «التسجيل كحرفي» أو «سجّل كمهني». ٤) اكتب اسمك الكامل ورقم هاتفك. ٥) اختار الدولة والمدينة والمهنة. ٦) أكمل التسجيل، وسيظهر ملفك للعملاء. العملاء مجانيون، والتسجيل مجاني، وملفك يبان مباشرة.',
    registerAgain: 'نكمل من نفس النقطة: افتح «حسابي» في الشريط السفلي، وبعدها «التسجيل كحرفي». أكمل الاسم والهاتف والدولة والمدينة والمهنة. أي خطوة حبستك؟ قوليها ونركز عليها.',
    booking: 'لتحجز حرفياً: افتح «الحرفيين»، اختار الخدمة والمدينة، اضغط «احجز الآن»، اكتب اسمك ورقمك والعنوان والتاريخ، ثم أكد.',
    payment: 'ملفك يبان للزبائن مباشرة، وأول ما يطلبك زبون نعلموك هنا.',
    contact: 'تقدر تتواصل مع الحرفي مباشرة عبر واتساب من بطاقة الخدمة. اتفق على السعر والموعد قبل البدء.',
    time: 'افتح «نظم وقتك» من الشريط السفلي، أضف مواعيدك، وفعّل التنبيهات بالصوت. تقدر تعدل أو تحذف أي وقت.',
    app: 'خدماتي تطبيق جزائري للخدمات المحلية: تلقى حرفيين قريبين منك، تشوف التقييمات، وتحجز بسهولة. التسجيل مفتوح وملفك يبان للزبائن.',
  },
  fr: {
    register: "Pour vous inscrire comme artisan : 1) Appuyez sur «حسابي» en bas. 2) Sans compte, appuyez sur «تسجيل الدخول» puis «إنشاء حساب». 3) Choisissez «التسجيل كحرفي» / «S’inscrire comme artisan». 4) Entrez votre nom complet et votre téléphone. 5) Choisissez le pays, la ville et le métier. 6) Terminez : votre profil apparaîtra aux clients. Les clients sont gratuits. L’inscription est gratuite et le profil apparaît immédiatement, bienvenue.",
    registerAgain: "On continue : ouvrez «حسابي» en bas, puis «التسجيل كحرفي». Renseignez votre nom, téléphone, pays, ville et métier. Quelle étape vous bloque ?",
    booking: "Pour réserver : ouvrez «الحرفيين», choisissez le service et la ville, appuyez sur «احجز الآن», indiquez votre nom, téléphone, adresse et date, puis confirmez. La réservation est gratuite pour le client.",
    payment: "Les clients sont gratuits. L’inscription est gratuite et le profil apparaît immédiatement, bienvenue.",
    contact: "Contactez l’artisan directement via WhatsApp depuis sa fiche. Convenez du prix et du rendez-vous avant de commencer, et convenez des détails avant le début du service.",
    time: "Ouvrez «نظم وقتك» en bas, ajoutez vos horaires et activez les rappels vocaux. Vous pouvez modifier ou supprimer chaque horaire.",
    app: "Khadamati est une application algérienne de services locaux : trouvez des artisans proches, consultez les avis et réservez facilement. Les clients sont gratuits. L’inscription est gratuite et le profil apparaît immédiatement, bienvenue.",
  },
  en: {
    register: "To register as a craftsman: 1) Tap «حسابي» in the bottom bar. 2) If you do not have an account, tap «تسجيل الدخول» then «إنشاء حساب». 3) Choose «التسجيل كحرفي» / “Register as a craftsman”. 4) Enter your full name and phone number. 5) Choose your country, city and profession. 6) Finish registration. Customers are free. Registration is free and the profile appears immediately, welcome.",
    registerAgain: "Let us continue: open «حسابي» at the bottom, then «التسجيل كحرفي». Fill in your name, phone, country, city and profession. Which step is blocking you?",
    booking: "To book: open «الحرفيين», choose the service and city, tap «احجز الآن», enter your name, phone, address and date, then confirm. Booking is free for customers.",
    payment: "Registration and browsing are free. Craftsmen never pay to appear. A small amount is requested only after a matching customer request, before the customer name and number are revealed.",
    contact: "Contact the craftsman directly on WhatsApp from the service card. Agree the price and time before starting, and agree the details before the job starts.",
    time: "Open «نظم وقتك» from the bottom bar, add your times and turn on spoken reminders. You can edit or delete any time.",
    app: "Khadamati is an Algerian local-services app: find nearby craftsmen, check ratings and book easily. Customers are free, registration is free, and the profile appears immediately.",
  },
  es: {
    register: 'Para registrarte como profesional: 1) Toca «حسابي» abajo. 2) Sin cuenta, toca «تسجيل الدخول» y luego «إنشاء حساب». 3) Elige «التسجيل كحرفي». 4) Escribe tu nombre completo y teléfono. 5) Elige país, ciudad y profesión. 6) Termina el registro; tu perfil aparecerá a los clientes. Los clientes son gratis; el profesional se registra gratis y su perfil aparece de inmediato, bienvenido.',
    registerAgain: 'Continuamos: abre «حسابي» abajo y elige «التسجيل كحرفي». Completa nombre, teléfono, país, ciudad y profesión. ¿En qué paso necesitas ayuda?',
    booking: 'Para reservar: abre «الحرفيين», elige el servicio y la ciudad, toca «احجز الآن», escribe tu nombre, teléfono, dirección y fecha, y confirma. La reserva es gratis para el cliente.',
    payment: 'Tu perfil aparece de inmediato, bienvenido.',
    contact: 'Contacta con el profesional por WhatsApp desde su ficha. Acuerda el precio y la hora antes de empezar y acuerda los detalles antes de empezar.',
    time: 'Abre «نظم وقتك» abajo, añade tus horarios y activa los recordatorios por voz. Puedes editar o borrar cada horario.',
    app: 'Khadamati es una app argelina de servicios locales: encuentra profesionales cercanos, consulta valoraciones y reserva fácilmente. Los clientes son gratis; el profesional se registra gratis y su perfil aparece de inmediato, bienvenido.',
  },
  de: {
    register: 'So registrieren Sie sich als Handwerker: 1) Tippen Sie unten auf «حسابي». 2) Ohne Konto auf «تسجيل الدخول» und dann «إنشاء حساب» tippen. 3) «التسجيل كحرفي» wählen. 4) Vollständigen Namen und Telefonnummer eingeben. 5) Land, Stadt und Beruf wählen. 6) Registrierung abschließen; Ihr Profil erscheint bei Kunden. Kunden sind kostenlos; Handwerker registrieren sich kostenlos und erscheinen sofort, willkommen.',
    registerAgain: 'Weiter: Öffnen Sie unten «حسابي» und wählen Sie «التسجيل كحرفي». Name, Telefon, Land, Stadt und Beruf ausfüllen. Bei welchem Schritt brauchen Sie Hilfe?',
    booking: 'So buchen Sie: «الحرفيين» öffnen, Service und Stadt wählen, «احجز الآن» antippen, Name, Telefon, Adresse und Datum eingeben und bestätigen. Die Buchung ist für Kunden kostenlos.',
    payment: 'Ihr Profil erscheint sofort, willkommen.',
    contact: 'Kontaktieren Sie den Handwerker direkt per WhatsApp über seine Karte. Preis und Termin vorher vereinbaren und Details vor Beginn klären.',
    time: 'Öffnen Sie unten «نظم وقتك», fügen Sie Zeiten hinzu und aktivieren Sie Sprach-Erinnerungen. Sie können jede Zeit bearbeiten oder löschen.',
    app: 'Khadamati ist eine algerische App für lokale Dienste: Handwerker in der Nähe finden, Bewertungen lesen und einfach buchen. Kunden sind kostenlos; Handwerker registrieren sich kostenlos und erscheinen sofort, willkommen.',
  },
  it: {
    register: "Per registrarti come artigiano: 1) Tocca «حسابي» in basso. 2) Senza account tocca «تسجيل الدخول» poi «إنشاء حساب». 3) Scegli «التسجيل كحرفي». 4) Inserisci nome completo e telefono. 5) Scegli paese, città e professione. 6) Completa la registrazione; il profilo apparirà ai clienti. I clienti sono gratuiti; l’artigiano si registra gratis e il profilo appare subito, benvenuto.",
    registerAgain: 'Continuiamo: apri «حسابي» in basso e scegli «التسجيل كحرفي». Compila nome, telefono, paese, città e professione. Su quale passo vuoi aiuto?',
    booking: 'Per prenotare: apri «الحرفيين», scegli servizio e città, tocca «احجز الآن», inserisci nome, telefono, indirizzo e data, poi conferma. La prenotazione è gratuita per il cliente.',
    payment: 'Il tuo profilo appare subito, benvenuto.',
    contact: 'Contatta l’artigiano su WhatsApp dalla sua scheda. Concorda prezzo e orario prima di iniziare e concorda i dettagli prima di iniziare.',
    time: 'Apri «نظم وقتك» in basso, aggiungi gli orari e attiva i promemoria vocali. Puoi modificare o eliminare ogni orario.',
    app: 'Khadamati è un’app algerina per servizi locali: trova artigiani vicini, leggi le valutazioni e prenota facilmente. I clienti sono gratuiti; l’artigiano si registra gratis e il profilo appare subito, benvenuto.',
  },
  tr: {
    register: 'Usta olarak kaydolmak için: 1) Alttaki «حسابي» düğmesine dokunun. 2) Hesabınız yoksa «تسجيل الدخول» sonra «إنشاء حساب» seçin. 3) «التسجيل كحرفي» seçin. 4) Ad soyad ve telefon girin. 5) Ülke, şehir ve meslek seçin. 6) Kaydı tamamlayın; profiliniz müşterilere görünür. Müşteriler ücretsizdir; usta ücretsiz kaydolur ve profili hemen görünür, hoş geldiniz.',
    registerAgain: 'Devam edelim: alttaki «حسابي» bölümünü açın ve «التسجيل كحرفي» seçin. Ad, telefon, ülke, şehir ve mesleği doldurun. Hangi adımda yardım istersiniz?',
    booking: 'Rezervasyon için: «الحرفيين» bölümünü açın, hizmet ve şehir seçin, «احجز الآن» düğmesine dokunun, ad, telefon, adres ve tarih girin, onaylayın. Rezervasyon müşteri için ücretsizdir.',
    payment: 'Profiliniz hemen görünür, hoş geldiniz.',
    contact: 'Usta ile hizmet kartından WhatsApp üzerinden doğrudan iletişime geçin. Başlamadan önce fiyat ve saati anlaşın; işe başlamadan önce ayrıntıları netleştirin.',
    time: 'Alttaki «نظم وقتك» bölümünü açın, saatler ekleyin ve sesli hatırlatıcıları açın. Her saati düzenleyebilir veya silebilirsiniz.',
    app: 'Khadamati Cezayir’in yerel hizmet uygulamasıdır: yakındaki ustaları bulun, puanları görün ve kolayca rezervasyon yapın. Müşteriler ücretsizdir; usta ücretsiz kaydolur ve profili hemen görünür, hoş geldiniz.',
  },
  pt: {
    register: 'Para se registrar como profissional: 1) Toque em «حسابي» na barra inferior. 2) Sem conta, toque em «تسجيل الدخول» e depois «إنشاء حساب». 3) Escolha «التسجيل كحرفي». 4) Digite seu nome completo e telefone. 5) Escolha país, cidade e profissão. 6) Conclua o registro; seu perfil aparecerá aos clientes. Clientes são grátis; o profissional regista-se grátis e o perfil aparece imediatamente, bem-vindo.',
    registerAgain: 'Vamos continuar: abra «حسابي» embaixo e escolha «التسجيل كحرفي». Preencha nome, telefone, país, cidade e profissão. Em qual etapa precisa de ajuda?',
    booking: 'Para reservar: abra «الحرفيين», escolha o serviço e a cidade, toque em «احجز الآن», informe nome, telefone, endereço e data, e confirme. A reserva é grátis para o cliente.',
    payment: 'O seu perfil aparece imediatamente, bem-vindo.',
    contact: 'Fale com o profissional pelo WhatsApp no cartão do serviço. Combine preço e horário antes de começar e combine os detalhes antes de começar.',
    time: 'Abra «نظم وقتك» embaixo, adicione horários e ative lembretes por voz. Pode editar ou apagar cada horário.',
    app: 'Khadamati é um app argelino de serviços locais: encontre profissionais próximos, veja avaliações e reserve facilmente. Clientes são grátis; o profissional regista-se grátis e o perfil aparece imediatamente, bem-vindo.',
  },
};
APP_HELP.ar.registerCustomer = '١) اضغط «حسابي» في الشريط السفلي. ٢) إذا ما عندكش حساب، اضغط «تسجيل الدخول» ثم «إنشاء حساب». ٣) اكتب اسمك الكامل، بريدك الإلكتروني، وكلمة مرور. ٤) التسجيل كزبون مجاني، ومرحبا بيك. ٥) بعد الدخول تقدر تحجز حرفي من «الحرفيين» أو «العملاء».';
APP_HELP.fr.registerCustomer = 'Pour vous inscrire comme client : 1) Appuyez sur «حسابي» en bas. 2) Sans compte, appuyez sur «تسجيل الدخول» puis «إنشاء حساب». 3) Entrez votre nom complet, votre e-mail et un mot de passe. 4) L’inscription client est gratuite, bienvenue. 5) Après connexion, réservez un artisan depuis «الحرفيين» ou «العملاء».';
APP_HELP.en.registerCustomer = 'To register as a customer: 1) Tap «حسابي» in the bottom bar. 2) If you do not have an account, tap «تسجيل الدخول» then «إنشاء حساب». 3) Enter your full name, email and password. 4) Customer registration is free; welcome. 5) After signing in, book a craftsman from «الحرفيين» or «العملاء».';
APP_HELP.es.registerCustomer = 'Para registrarte como cliente: 1) Toca «حسابي» abajo. 2) Sin cuenta, toca «تسجيل الدخول» y luego «إنشاء حساب». 3) Escribe tu nombre completo, correo y contraseña. 4) El registro de cliente es gratis, bienvenido. 5) Después de entrar, reserva un profesional desde «الحرفيين» o «العملاء».';
APP_HELP.de.registerCustomer = 'So registrieren Sie sich als Kunde: 1) Tippen Sie unten auf «حسابي». 2) Ohne Konto auf «تسجيل الدخول» und dann «إنشاء حساب». 3) Namen, E-Mail und Passwort eingeben. 4) Die Kundenregistrierung ist kostenlos, willkommen. 5) Nach dem Login einen Handwerker über «الحرفيين» oder «العملاء» buchen.';
APP_HELP.it.registerCustomer = 'Per registrarti come cliente: 1) Tocca «حسابي» in basso. 2) Senza account tocca «تسجيل الدخول» poi «إنشاء حساب». 3) Inserisci nome completo, email e password. 4) La registrazione cliente è gratuita, benvenuto. 5) Dopo l’accesso prenota un artigiano da «الحرفيين» o «العملاء».';
APP_HELP.tr.registerCustomer = 'Müşteri olarak kaydolmak için: 1) Alttaki «حسابي» düğmesine dokunun. 2) Hesabınız yoksa «تسجيل الدخول» sonra «إنشاء حساب» düğmesine dokunun. 3) Ad soyad, e-posta ve şifre girin. 4) Müşteri kaydı ücretsizdir, hoş geldiniz. 5) Girişten sonra «الحرفيين» veya «العملاء» üzerinden usta seçin.';
APP_HELP.pt.registerCustomer = 'Para se registrar como cliente: 1) Toque em «حسابي» na barra inferior. 2) Sem conta, toque em «تسجيل الدخول» e depois «إنشاء حساب». 3) Digite nome completo, e-mail e senha. 4) O registro de cliente é grátis, bem-vindo. 5) Após entrar, reserve um profissional em «الحرفيين» ou «العملاء».';

// Exact in-app answers: the labels below match the real buttons and fields.
Object.assign(APP_HELP.ar, {
  register: 'باش تسجّل كحرفي خطوة بخطوة: ١) من الرئيسية اضغط الزر الكبير «تسجيل كمهني». ٢) عمّر ٤ خانات فقط: الاسم، المهنة (اكتب أي مهنة تحبها)، الولاية، ورقم الهاتف. ٣) اضغط «التالي». ٤) اختار صورة تقدر تخفيها، ولا اضغط «تخطى الصورة». ٥) اضغط «سجلني». ٦) ملفك يبان للزبائن فوراً، والذكاء الاصطناعي يخدم معاك. ٧) ما كاينش دفع عند التسجيل، ورقم هاتفك ما يبانش للناس. ٨) تقدر تكمل الوصف والسعر من «حسابي» أو «ملفي المهني». أول ما يلقى لك زبون حقيقي مطابق نعلموك هنا. الزبون مجاني ١٠٠٪.',
  registerAgain: 'نكمل من نفس النقطة: افتح «حسابي» ← «ملفي المهني»، وكمّل الاسم، نوع الخدمة، المدينة، السعر، ورقم واتساب، ثم «تسجيل خدمتي». أي خطوة حبستك؟ قوليها ونركز عليها.',
  booking: 'باش تحجز: ١) إذا ما عندكش حساب، اضغط «حسابي» ← «تسجيل الدخول» أو «إنشاء حساب» (مجاني للزبائن). ٢) افتح «الحرفيين» من الشريط السفلي أو استعمل البحث. ٣) اختار الخدمة والمدينة، واضغط على بطاقة الحرفي ثم «احجز الآن». ٤) اكتب اسمك، رقم هاتفك، العنوان، التاريخ والوقت، وملاحظات إذا حبيت. ٥) اضغط «تأكيد الحجز»، ويوصلك رقم متابعة. الحجز مجاني للزبون ١٠٠٪.',
  account: 'افتح «حسابي» من الشريط السفلي: فيه تسجيل الدخول، إنشاء حساب، ملفي المهني (للحرفي)، حجوزاتي، تغيير الخلفية، واللغة. أي واحد تحب نعاونك فيه؟',
  payment: 'التسجيل والظهور والذكاء الاصطناعي مجانيون، وما كاينش دفع عند التسجيل. إذا لقينا لك زبون حقيقي مطابق، نعلموك: «لقينا لك زبون، خلص مبلغ صغير باش نبعثولك اسمو ورقمو». اسم الزبون ورقمه وتفاصيل الطلب يبقاو مخفيين حتى تأكيد الدفع أو تأكيد المسؤول. المسؤول يقدر يوقف الدفع كامل.',
  voice: 'باش توقف الصوت: اضغط «⏹ أوقف الصوت» في «حسابي» أو داخل مساعد خدماتي. باش تسمع الترحيب مرة أخرى: «🔊 إعادة الترحيب». الترحيب يتكلم مرة واحدة على أول ضغطة، وما يتعاودش وحده.',
  background: 'باش تبدّل الخلفية: قول «بدل الخلفية» أو اضغط «🎨 بدل الخلفية» في الرئيسية، واختار: الجزائر، الصحراء، البحر، الجبال، الليل، زخرفة إسلامية، تدرج عصري، ودول أخرى. التبديل التلقائي كل 5 ثواني، وتقدر توقّفه وتشغّله، وترجع للأصلية. الاختيار يتسجّل على جهازك.',
  cancel: 'باش تلغي الحجز: افتح القائمة (☰) ثم «حجوزاتي»، اختار الحجز، واضغط «إلغاء الحجز». تقدر تعاود تحجز في أي وقت.',
  language: 'تقدر تبدّل اللغة من زر الدولة في الأعلى: العربية، الفرنسية، الإنجليزية، الإسبانية، الألمانية، الإيطالية، التركية، البرتغالية. العربية هي الأولى.',
});
Object.assign(APP_HELP.fr, {
  register: "Pour vous inscrire comme artisan : 1) Appuyez sur «حسابي» en bas, ou sur «سجّل كمهني» à l’accueil / services. 2) Sans compte, appuyez sur «تسجيل الدخول» puis «إنشاء حساب», et entrez votre nom complet, e-mail et mot de passe. 3) Choisissez «Compte artisan» / «التسجيل كحرفي», puis descendez à «ملفي المهني». 4) Entrez le nom complet et le téléphone, choisissez le pays (Algérie ou autre) et la ville/zone (Adrar uniquement en Algérie). 5) Choisissez le métier/service (plombier, électricien, climatisation, coiffeur...), le prix de départ en dinars et le numéro WhatsApp. 6) Écrivez une description, ajoutez une photo si le bouton est disponible (facultatif). 7) Acceptez les conditions et appuyez sur «تسجيل خدمتي». Les clients sont gratuits à 100 %. L’inscription est gratuite et le profil apparaît immédiatement, bienvenue.",
  registerAgain: "On continue : ouvrez «حسابي» ← «ملفي المهني», complétez le nom, le service, la ville, le prix et WhatsApp, puis «تسجيل خدمتي». Quelle étape vous bloque ?",
  booking: "Pour réserver : si vous n’êtes pas connecté, appuyez sur «حسابي» ← «تسجيل الدخول» ou «إنشاء حساب» (gratuit pour les clients). Ensuite ouvrez «الحرفيين» en bas, choisissez le service et la ville, appuyez sur «احجز الآن» sur la fiche de l’artisan, entrez votre nom, téléphone, adresse, date et heure, puis «تأكيد الحجز». La réservation est gratuite pour le client.",
  account: "Ouvrez «حسابي» en bas : connexion, création de compte, profil professionnel (artisan), réservations, changement de fond et langue. Lequel voulez-vous ?",
  payment: "L’inscription et la recherche sont gratuites. L’artisan ne paie pas pour apparaître. Un petit montant n’est demandé qu’après une demande client correspondante, avant de révéler le nom et le numéro du client.",
  voice: "Pour arrêter la voix : appuyez sur «⏹ أوقف الصوت» dans «حسابي» ou dans l’assistant. Pour réécouter l’accueil : «🔊 إعادة الترحيب». L’accueil parle une seule fois au premier appui et ne se répète pas tout seul.",
  background: "Pour changer le fond : dites «بدل الخلفية» ou appuyez sur «🎨 بدل الخلفية» à l’accueil, puis choisissez : Algérie, désert, mer, montagnes, nuit, géométrie islamique, dégradé moderne, autres pays. Le changement automatique est toutes les 5 secondes ; vous pouvez l’arrêter, le relancer et revenir à l’original. Le choix est enregistré sur votre appareil.",
  cancel: "Pour annuler : ouvrez le menu (☰) puis «حجوزاتي», choisissez la réservation et appuyez sur «إلغاء الحجز». Vous pouvez réserver à nouveau à tout moment.",
  language: "Changez la langue depuis le bouton pays en haut : arabe, français, anglais, espagnol, allemand, italien, turc, portugais. L’arabe est la première langue.",
});
Object.assign(APP_HELP.en, {
  register: "To register as a craftsman: 1) Tap «حسابي» in the bottom bar, or «سجّل كمهني» on Home / Services. 2) If you have no account, tap «تسجيل الدخول» then «إنشاء حساب», and enter your full name, email and password. 3) Choose «Craftsman account» / «التسجيل كحرفي», then scroll to «ملفي المهني». 4) Enter your full name and phone, choose the country (Algeria or another) and the city/area (Adrar inside Algeria only). 5) Choose the profession/service (plumber, electrician, air conditioning, barber...), the starting price in dinars and your WhatsApp number. 6) Write a short description, add a photo if the button is available (optional). 7) Accept the terms and tap «تسجيل خدمتي». Customers are 100% free. Registration is free and the profile appears immediately. ",
  registerAgain: "Let us continue: open «حسابي» ← «ملفي المهني», complete the name, service, city, price and WhatsApp, then «تسجيل خدمتي». Which step is blocking you?",
  booking: "To book: if you are not signed in, tap «حسابي» ← «تسجيل الدخول» or «إنشاء حساب» (free for customers). Then open «الحرفيين» in the bottom bar, choose the service and city, tap «احجز الآن» on the craftsman card, enter your full name, phone, address, date and time, then tap «تأكيد الحجز». Booking is free for the customer.",
  account: "Open «حسابي» in the bottom bar: sign in, create account, professional profile (craftsman), bookings, background and language. Which one do you want?",
  payment: "Registration and browsing are free. Craftsmen never pay to appear. A small amount is requested only after a matching customer request, before the customer name and number are revealed.",
  voice: "To stop the voice: tap «⏹ أوقف الصوت» in «حسابي» or inside the assistant. To hear the greeting again: «🔊 إعادة الترحيب». The greeting speaks once on the first tap and never repeats by itself.",
  background: "To change the background: say «بدل الخلفية» or tap «🎨 بدل الخلفية» on Home, then choose: Algeria, desert, sea, mountains, night, Islamic geometry, modern gradient, other countries. It changes automatically every 5 seconds; you can stop it, start it again, and restore the original. Your choice is saved on your device.",
  cancel: "To cancel: open the menu (☰) then «حجوزاتي», choose the booking and tap «إلغاء الحجز». You can book again any time.",
  language: "Change the language from the country button at the top: Arabic, French, English, Spanish, German, Italian, Turkish, Portuguese. Arabic is first.",
});
Object.assign(APP_HELP.es, {
  register: 'Para registrarte como profesional: 1) Toca «حسابي» abajo o «سجّل كمهني» en Inicio/Servicios. 2) Sin cuenta, toca «تسجيل الدخول» y luego «إنشاء حساب», e introduce tu nombre completo, correo y contraseña. 3) Elige «Cuenta de profesional» / «التسجيل كحرفي» y baja a «ملفي المهني». 4) Escribe el nombre y el teléfono, elige el país (Argelia u otro), la ciudad o zona (Adrar solo en Argelia), el servicio (fontanero, electricista, aire acondicionado, barbero...), el precio inicial en dinares y tu WhatsApp. 5) Escribe tu descripción, añade una foto si el botón está disponible (opcional), acepta las condiciones y toca «تسجيل خدمتي». 6) El registro es gratis y el perfil aparece inmediatamente. Los clientes son 100 % gratis, bienvenido.',
  registerAgain: 'Continuamos: abre «حسابي» ← «ملفي المهني», completa nombre, servicio, ciudad, precio y WhatsApp, y toca «تسجيل خدمتي». ¿Qué campo necesitas?',
  booking: 'Para reservar: si no has iniciado sesión, toca «حسابي» ← «تسجيل الدخول» o «إنشاء حساب» (gratis para clientes). Luego abre «الحرفيين» abajo, elige el servicio y la ciudad, toca «احجز الآن» en la ficha, escribe nombre, teléfono, dirección, fecha y hora, y toca «تأكيد الحجز». La reserva es gratis para el cliente.',
  payment: 'Tu perfil aparece de inmediato, bienvenido.',
  voice: 'Para parar la voz: toca «⏹ أوقف الصوت» en «حسابي» o dentro del asistente. Para repetir el saludo: «🔊 إعادة الترحيب». El saludo habla una vez en el primer toque y no se repite solo.',
  background: 'Para cambiar el fondo: di «بدل الخلفية» o toca «🎨 بدل الخلفية» en Inicio y elige: Argelia, desierto, mar, montañas, noche, geometría islámica, degradado moderno, otros países. Cambia solo cada 5 segundos; puedes pararlo, reanudarlo y volver al original. La elección se guarda en tu dispositivo.',
  cancel: 'Para cancelar: abre el menú (☰) y «حجوزاتي», elige la reserva y toca «إلغاء الحجز». Puedes reservar de nuevo cuando quieras.',
  language: 'Cambia el idioma desde el botón de país arriba: árabe, francés, inglés, español, alemán, italiano, turco, portugués. El árabe es el primero.',
});
Object.assign(APP_HELP.de, {
  register: 'So registrieren Sie sich als Handwerker: 1) Tippen Sie unten auf «حسابي» oder auf «سجّل كمهني» auf Start/Services. 2) Ohne Konto auf «تسجيل الدخول» und dann «إنشاء حساب» tippen und Name, E-Mail und Passwort eingeben. 3) «Handwerkerkonto» / «التسجيل كحرفي» wählen und zu «ملفي المهني» scrollen. 4) Namen und Telefon eingeben, Land (Algerien oder anderes), Stadt/Gebiet (Adrar nur in Algerien), Serviceart (Klempner, Elektriker, Klimaanlage, Friseur...), Startpreis in Dinar und WhatsApp-Nummer wählen. 5) Beschreibung schreiben, Foto hinzufügen, falls verfügbar (optional), Bedingungen akzeptieren, dann «تسجيل خدمتي» tippen. 6) Die Registrierung ist kostenlos und das Profil erscheint sofort. Kunden sind 100 % kostenlos, willkommen.',
  registerAgain: 'Weiter: «حسابي» ← «ملفي المهني» öffnen, Name, Service, Stadt, Preis und WhatsApp ausfüllen, dann «تسجيل خدمتي». Bei welchem Feld brauchen Sie Hilfe?',
  booking: 'So buchen Sie: Wenn Sie nicht angemeldet sind, tippen Sie auf «حسابي» ← «تسجيل الدخول» oder «إنشاء حساب» (für Kunden kostenlos). Dann «الحرفيين» unten öffnen, Service und Stadt wählen, «احجز الآن» auf der Karte tippen, Name, Telefon, Adresse, Datum und Uhrzeit eingeben, dann «تأكيد الحجز». Die Buchung ist für Kunden kostenlos.',
  payment: 'Ihr Profil erscheint sofort, willkommen.',
  voice: 'Stimme stoppen: «⏹ أوقف الصوت» in «حسابي» oder im Assistenten tippen. Begrüßung erneut: «🔊 إعادة الترحيب». Die Begrüßung spricht einmal beim ersten Tippen und wiederholt sich nicht von selbst.',
  background: 'Hintergrund ändern: «بدل الخلفية» sagen oder «🎨 بدل الخلفية» auf Start tippen und wählen: Algerien, Wüste, Meer, Berge, Nacht, islamische Geometrie, moderner Verlauf, andere Länder. Der Wechsel erfolgt automatisch alle 5 Sekunden; Sie können ihn stoppen, neu starten und das Original wiederherstellen. Die Auswahl wird auf Ihrem Gerät gespeichert.',
  cancel: 'Zum Stornieren: Menü (☰) und «حجوزاتي» öffnen, Buchung wählen und «إلغاء الحجز» tippen. Sie können jederzeit neu buchen.',
  language: 'Sprache über die Länder-Schaltfläche oben ändern: Arabisch, Französisch, Englisch, Spanisch, Deutsch, Italienisch, Türkisch, Portugiesisch. Arabisch ist die erste Sprache.',
});
Object.assign(APP_HELP.it, {
  register: "Per registrarti come artigiano: 1) Tocca «حسابي» in basso o «سجّل كمهني» in Home/Servizi. 2) Senza account tocca «تسجيل الدخول» poi «إنشاء حساب», e inserisci nome completo, email e password. 3) Scegli «Account artigiano» / «التسجيل كحرفي» e scorri fino a «ملفي المهني». 4) Inserisci nome e telefono, scegli il paese (Algeria o altro), città o zona (Adrar solo in Algeria), tipo di servizio (idraulico, elettricista, climatizzazione, barbiere...), prezzo iniziale in dinari e numero WhatsApp. 5) Scrivi la descrizione, aggiungi una foto se disponibile (facoltativo), accetta i termini e tocca «تسجيل خدمتي». 6) La registrazione è gratuita e il profilo appare subito. I clienti sono gratuiti al 100%, benvenuto.",
  registerAgain: 'Continuiamo: apri «حسابي» ← «ملفي المهني», completa nome, servizio, città, prezzo e WhatsApp, poi «تسجيل خدمتي». Quale campo ti serve?',
  booking: 'Per prenotare: se non hai effettuato l’accesso, tocca «حسابي» ← «تسجيل الدخول» o «إنشاء حساب» (gratis per i clienti). Poi apri «الحرفيين» in basso, scegli servizio e città, tocca «احجز الآن» sulla scheda, inserisci nome, telefono, indirizzo, data e ora, poi «تأكيد الحجز». La prenotazione è gratuita per il cliente.',
  payment: 'Il tuo profilo appare subito, benvenuto.',
  voice: 'Per fermare la voce: tocca «⏹ أوقف الصوت» in «حسابي» o nell’assistente. Per ripetere il saluto: «🔊 إعادة الترحيب». Il saluto parla una volta al primo tocco e non si ripete da solo.',
  background: 'Per cambiare sfondo: di’ «بدل الخلفية» o tocca «🎨 بدل الخلفية» in Home e scegli: Algeria, deserto, mare, montagne, notte, geometria islamica, gradiente moderno, altri paesi. Cambia da solo ogni 5 secondi; puoi fermarlo, riavviarlo e tornare all’originale. La scelta è salvata sul dispositivo.',
  cancel: 'Per annullare: apri il menu (☰) e «حجوزاتي», scegli la prenotazione e tocca «إلغاء الحجز». Puoi prenotare di nuovo quando vuoi.',
  language: 'Cambia lingua dal pulsante paese in alto: arabo, francese, inglese, spagnolo, tedesco, italiano, turco, portoghese. L’arabo è la prima lingua.',
});
Object.assign(APP_HELP.tr, {
  register: 'Usta olarak kaydolmak için: 1) Alttaki «حسابي» veya Ana Sayfa/Hizmetler’deki «سجّل كمهني» düğmesine dokunun. 2) Hesabınız yoksa «تسجيل الدخول» sonra «إنشاء حساب» seçin; ad soyad, e-posta ve şifre girin. 3) «Usta hesabı» / «التسجيل كحرفي» seçin ve «ملفي المهني» bölümüne inin. 4) Ad soyad ve telefon girin; ülke (Cezayir veya başka), şehir/bölge (Adrar yalnızca Cezayir’de), hizmet türü (tesisatçı, elektrikçi, klima, berber...), başlangıç fiyatı dinar ve WhatsApp numarası seçin. 5) Açıklamanızı yazın, varsa fotoğraf ekleyin (isteğe bağlı), koşulları kabul edin ve «تسجيل خدمتي» düğmesine dokunun. 6) Kayıt ücretsizdir ve profil hemen görünür. Küçük tutar yalnızca gerçek bir iş bulunduğunda, müşteri bilgileri verilmeden önce alınır. Müşteriler %100 ücretsizdir.',
  registerAgain: 'Devam: «حسابي» ← «ملفي المهني» açın; ad, hizmet, şehir, fiyat ve WhatsApp’ı doldurun, sonra «تسجيل خدمتي». Hangi alanda yardım istersiniz?',
  booking: 'Rezervasyon için: giriş yapmadıysanız «حسابي» ← «تسجيل الدخول» veya «إنشاء حساب» düğmesine dokunun (müşteriler için ücretsiz). Sonra alttaki «الحرفيين» bölümünü açın, hizmet ve şehir seçin, karttaki «احجز الآن» düğmesine dokunun; ad, telefon, adres, tarih ve saat girin, sonra «تأكيد الحجز». Rezervasyon müşteri için ücretsizdir.',
  payment: 'Profiliniz hemen görünür, hoş geldiniz.',
  voice: 'Sesi durdurmak için: «حسابي» veya asistan içinde «⏹ أوقف الصوت» düğmesine dokunun. Karşılamayı tekrar duymak için: «🔊 إعادة الترحيب». Karşılama ilk dokunuşta bir kez konuşur ve kendi kendine tekrarlamaz.',
  background: 'Arka planı değiştirmek için: «بدل الخلفية» deyin veya Ana Sayfa’da «🎨 بدل الخلفية» düğmesine dokunun; Cezayir, çöl, deniz, dağlar, gece, İslami geometri, modern gradyan, diğer ülkeler arasından seçin. Her 5 saniyede otomatik değişir; durdurabilir, yeniden başlatabilir ve orijinale dönebilirsiniz. Seçim cihazınızda saklanır.',
  cancel: 'İptal için: menü (☰) ve «حجوزاتي» bölümünü açın, rezervasyonu seçin ve «إلغاء الحجز» düğmesine dokunun. İstediğiniz zaman yeniden rezervasyon yapabilirsiniz.',
  language: 'Dili üstteki ülke düğmesinden değiştirin: Arapça, Fransızca, İngilizce, İspanyolca, Almanca, İtalyanca, Türkçe, Portekizce. Arapça ilk sıradadır.',
});
Object.assign(APP_HELP.pt, {
  register: 'Para se registrar como profissional: 1) Toque em «حسابي» embaixo ou em «سجّل كمهني» no Início/Serviços. 2) Sem conta, toque em «تسجيل الدخول» e depois «إنشاء حساب», e informe nome completo, e-mail e senha. 3) Escolha «Conta de profissional» / «التسجيل كحرفي» e desça até «ملفي المهني». 4) Informe o nome e o telefone, escolha o país (Argélia ou outro), a cidade ou zona (Adrar apenas na Argélia), o tipo de serviço (encanador, eletricista, ar-condicionado, barbeiro...), o preço inicial em dinar e o WhatsApp. 5) Escreva a descrição, adicione uma foto se disponível (opcional), aceite os termos e toque em «تسجيل خدمتي». 6) O registo é grátis e o perfil aparece imediatamente. Os clientes são 100% grátis, bem-vindo.',
  registerAgain: 'Vamos continuar: abra «حسابي» ← «ملفي المهني», complete nome, serviço, cidade, preço e WhatsApp, e toque em «تسجيل خدمتي». Em qual campo precisa de ajuda?',
  booking: 'Para reservar: se não tiver sessão iniciada, toque em «حسابي» ← «تسجيل الدخول» ou «إنشاء حساب» (grátis para clientes). Depois abra «الحرفيين» embaixo, escolha o serviço e a cidade, toque em «احجز الآن» no cartão, informe nome, telefone, endereço, data e hora, e toque em «تأكيد الحجز». A reserva é grátis para o cliente.',
  payment: 'O seu perfil aparece imediatamente, bem-vindo.',
  voice: 'Para parar a voz: toque em «⏹ أوقف الصوت» em «حسابي» ou no assistente. Para repetir a saudação: «🔊 إعادة الترحيب». A saudação fala uma vez no primeiro toque e não se repete sozinha.',
  background: 'Para mudar o fundo: diga «بدل الخلفية» ou toque em «🎨 بدل الخلفية» no Início e escolha: Argélia, deserto, mar, montanhas, noite, geometria islâmica, gradiente moderno, outros países. Muda sozinho a cada 5 segundos; pode parar, reiniciar e voltar ao original. A escolha fica salva no seu dispositivo.',
  cancel: 'Para cancelar: abra o menu (☰) e «حجوزاتي», escolha a reserva e toque em «إلغاء الحجز». Pode reservar de novo quando quiser.',
  language: 'Mude o idioma no botão de país no topo: árabe, francês, inglês, espanhol, alemão, italiano, turco, português. O árabe é o primeiro.',
});


const REGISTER_RE = /(تسجيل|نسجل|نسجّل|سجّل|سجل|سجلني|إنشاء\s*حساب|انشاء\s*حساب|حساب\s*جديد|افتح\s*حساب|أفتح\s*حساب|نفتح\s*حساب|عمل\s*حساب|register|sign\s*up|signup|join|inscription|inscrire|s['’]?inscrire|registr|registro|registrar|registrarse|inscrição|inscricao|cadastr|anmeld|konto|iscriv|kayıt|kayit|kaydol|devenir|werden|werde|diventare|tornar|olmak|hacerse|ser\s+profesional|creer\s*un\s*compte|créer\s*un\s*compte|create\s*account|open\s*account|ouvrir\s*un\s*compte|abrir\s*conta|abrir\s*cuenta|hesap\s*aç|hesap\s*ac)/i;
const WORKER_RE = /(حرفي|حرفيين|مهني|صانع|مزود\s*خدمة|عامل|artisan|artesano|artesana|worker|craftsman|handyman|prestataire|profissional|profesional|handwerker|artigiano|usta|provider|professional)/i;
const CUSTOMER_RE = /(زبون|عميل|عملاء|client|customer|cliente|kunde|cliente|müşteri|musteri)/i;
const BOOKING_RE = /(حجز|احجز|أحجز|booking|book|réserver|reserver|reserva|prenot|buchen|rezerv)/i;
const PAYMENT_RE = /(دفع|يدفع|تدفع|نخلص|خلص|خلّص|يخلص|فلوس|سعر|ثمن|payment|pay|prix|tarif|pago|precio|zahlung|preis|pagamento|preço|ödeme|fiyat)/i;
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

const SHOP_HELP = {
  ar: {
    open: "باش تفتح حانوت في خدماتي: ١) اضغط «الحوانيت» في الشريط السفلي أو البطاقة الكبيرة في الرئيسية. ٢) اضغط «حانوتي» ثم «افتح حانوتك». ٣) اكتب اسم الحانوت، حمّل الشعار، اختار الولاية والبلدية، واكتب الهاتف والواتساب والوصف. ٤) اضغط «فتح حانوتي». ٥) من لوحة «حانوتي» اضغط «+ إضافة سلعة». التسجيل مجاني، وملف حانوتك يبان مباشرة.",
    product: "باش تزيد سلعة: ١) افتح «الحوانيت» ← «حانوتي». ٢) اضغط «+ إضافة سلعة». ٣) حمّل صورة السلعة. ٤) اكتب الاسم والسعر بالدينار، والسعر القديم اختياري. ٥) اكتب الوصف، اختار الفئة، وحدد الكمية. ٦) اضغط «حفظ السلعة». من بعد تقدر تبدل السعر، تعدل، تحذف، ولا تخليها «كملت».",
    browse: "«الحوانيت» هي سوق خدماتي: تلقى حوانيت الجزائر، تبحث على حانوت أو سلعة، تشوف واجهة الحانوت والمنتجات، وتطلب بالاسم والهاتف والولاية والكمية. تقدر تتصل ولا تراسل واتساب مباشرة.",
  },
  fr: {
    open: "Pour ouvrir une boutique : 1) Touchez «الحوانيت» en bas ou la grande carte sur l’accueil. 2) Touchez «حانوتي» puis «افتح حانوتك». 3) Entrez le nom, ajoutez le logo, choisissez la wilaya et la commune, puis le téléphone, WhatsApp et la description. 4) Touchez «فتح حانوتي». 5) Depuis «حانوتي», touchez «+ إضافة سلعة». L’ouverture est gratuite.",
    product: "Pour ajouter un produit : 1) Ouvrez «الحوانيت» ← «حانوتي». 2) Touchez «+ إضافة سلعة». 3) Ajoutez la photo. 4) Entrez le nom, le prix en DZD et l’ancien prix (facultatif). 5) Écrivez la description, choisissez la catégorie et la quantité. 6) Touchez «حفظ السلعة». Vous pourrez ensuite modifier, changer le prix, supprimer ou marquer «كملت».",
    browse: "«الحوانيت» est le marché de Khadamati : trouvez les boutiques d’Algérie, cherchez une boutique ou un produit, ouvrez la vitrine, puis commandez avec nom, téléphone, wilaya et quantité. Appelez ou écrivez sur WhatsApp directement.",
  },
  en: {
    open: "To open a shop: 1) Tap «الحوانيت» in the bottom bar or the big card on Home. 2) Tap «حانوتي» then «افتح حانوتك». 3) Enter the shop name, upload the logo, choose the wilaya and commune, then phone, WhatsApp and description. 4) Tap «فتح حانوتي». 5) From «حانوتي» tap «+ إضافة سلعة». Opening a shop is free.",
    product: "To add a product: 1) Open «الحوانيت» ← «حانوتي». 2) Tap «+ إضافة سلعة». 3) Upload the product photo. 4) Enter the name, price in DZD and optional old price. 5) Write the description, choose the category and quantity. 6) Tap «حفظ السلعة». You can then edit, change the price, delete or mark it «كملت».",
    browse: "«الحوانيت» is the Khadamati market: find Algerian shops, search a shop or product, open the shop window, then order with name, phone, wilaya and quantity. Call or message WhatsApp directly.",
  },
  es: {
    open: "Para abrir una tienda: 1) Toca «الحوانيت» abajo o la tarjeta grande de Inicio. 2) Toca «حانوتي» y luego «افتح حانوتك». 3) Escribe el nombre, sube el logo, elige la wilaya y la comuna, y añade teléfono, WhatsApp y descripción. 4) Toca «فتح حانوتي». 5) Desde «حانوتي» toca «+ إضافة سلعة». Abrir la tienda es gratis.",
    product: "Para añadir un producto: 1) Abre «الحوانيت» ← «حانوتي». 2) Toca «+ إضافة سلعة». 3) Sube la foto. 4) Escribe el nombre, el precio en DZD y el precio antiguo opcional. 5) Escribe la descripción, elige la categoría y la cantidad. 6) Toca «حفظ السلعة». Luego puedes editar, cambiar el precio, borrar o marcar «كملت».",
    browse: "«الحوانيت» es el mercado de Khadamati: encuentra tiendas de Argelia, busca una tienda o un producto, abre el escaparate y pide con nombre, teléfono, wilaya y cantidad. Llama o escribe por WhatsApp.",
  },
  de: {
    open: "So öffnen Sie einen Laden: 1) Tippen Sie unten auf «الحوانيت» oder auf die große Karte auf Start. 2) Tippen Sie auf «حانوتي» und dann auf «افتح حانوتك». 3) Namen eingeben, Logo hochladen, Wilaya und Gemeinde wählen, Telefon, WhatsApp und Beschreibung eintragen. 4) «فتح حانوتي» tippen. 5) In «حانوتي» auf «+ إضافة سلعة» tippen. Das Öffnen ist kostenlos.",
    product: "So fügen Sie ein Produkt hinzu: 1) «الحوانيت» ← «حانوتي» öffnen. 2) «+ إضافة سلعة» tippen. 3) Foto hochladen. 4) Name, Preis in DZD und optional alten Preis eingeben. 5) Beschreibung, Kategorie und Menge eintragen. 6) «حفظ السلعة» tippen. Danach können Sie bearbeiten, den Preis ändern, löschen oder «كملت» markieren.",
    browse: "«الحوانيت» ist der Khadamati-Markt: Finden Sie Läden in Algerien, suchen Sie einen Laden oder ein Produkt, öffnen Sie das Schaufenster und bestellen Sie mit Name, Telefon, Wilaya und Menge. Rufen Sie an oder schreiben Sie per WhatsApp.",
  },
  it: {
    open: "Per aprire un negozio: 1) Tocca «الحوانيت» in basso o la card grande in Home. 2) Tocca «حانوتي» poi «افتح حانوتك». 3) Inserisci il nome, carica il logo, scegli wilaya e comune, poi telefono, WhatsApp e descrizione. 4) Tocca «فتح حانوتي». 5) Da «حانوتي» tocca «+ إضافة سلعة». L’apertura è gratuita.",
    product: "Per aggiungere un prodotto: 1) Apri «الحوانيت» ← «حانوتي». 2) Tocca «+ إضافة سلعة». 3) Carica la foto. 4) Inserisci nome, prezzo in DZD e vecchio prezzo facoltativo. 5) Scrivi la descrizione, scegli la categoria e la quantità. 6) Tocca «حفظ السلعة». Poi puoi modificare, cambiare prezzo, eliminare o segnare «كملت».",
    browse: "«الحوانيت» è il mercato Khadamati: trova negozi algerini, cerca un negozio o un prodotto, apri la vetrina e ordina con nome, telefono, wilaya e quantità. Chiama o scrivi su WhatsApp.",
  },
  tr: {
    open: "Dükkan açmak için: 1) Alttaki «الحوانيت» veya ana sayfadaki büyük karta dokunun. 2) «حانوتي» sonra «افتح حانوتك» dokunun. 3) Dükkan adını yazın, logoyu yükleyin, vilayet ve belediyeyi seçin; telefon, WhatsApp ve açıklama girin. 4) «فتح حانوتي» dokunun. 5) «حانوتي» içinde «+ إضافة سلعة» dokunun. Açmak ücretsizdir.",
    product: "Ürün eklemek için: 1) «الحوانيت» ← «حانوتي» açın. 2) «+ إضافة سلعة» dokunun. 3) Ürün fotoğrafını yükleyin. 4) Ad, DZD fiyat ve isteğe bağlı eski fiyat girin. 5) Açıklama yazın, kategori ve miktarı seçin. 6) «حفظ السلعة» dokunun. Sonra düzenleyebilir, fiyatı değiştirebilir, silebilir veya «كملت» işaretleyebilirsiniz.",
    browse: "«الحوانيت» Khadamati pazarıdır: Cezayir dükkanlarını bulun, dükkan veya ürün arayın, vitrini açın; ad, telefon, vilayet ve miktarla sipariş verin. Doğrudan arayın veya WhatsApp’tan yazın.",
  },
  pt: {
    open: "Para abrir uma loja: 1) Toque em «الحوانيت» embaixo ou no cartão grande do Início. 2) Toque em «حانوتي» e depois «افتح حانوتك». 3) Escreva o nome, carregue o logotipo, escolha a wilaya e a comuna, e informe telefone, WhatsApp e descrição. 4) Toque em «فتح حانوتي». 5) Em «حانوتي» toque em «+ إضافة سلعة». Abrir a loja é grátis.",
    product: "Para adicionar um produto: 1) Abra «الحوانيت» ← «حانوتي». 2) Toque em «+ إضافة سلعة». 3) Carregue a foto. 4) Escreva o nome, o preço em DZD e o preço antigo opcional. 5) Escreva a descrição, escolha a categoria e a quantidade. 6) Toque em «حفظ السلعة». Depois pode editar, mudar o preço, apagar ou marcar «كملت».",
    browse: "«الحوانيت» é o mercado Khadamati: encontre lojas da Argélia, pesquise uma loja ou produto, abra a vitrine e encomende com nome, telefone, wilaya e quantidade. Ligue ou envie WhatsApp.",
  },
};
const PERSONAL_HELP = {
  ar: {
    intro: "نسمعك، ونفهم أن الموضوع يهمّك. نهدّيو شوية ونحلّوه خطوة بخطوة.",
    work: "الضغط في العمل يبان كبير كي نحبّو نحلّوه كامل مرة واحدة.",
    money: "الفلوس والالتزامات تربك، لكن كل مشكل عندو أول خطوة صغيرة.",
    family: "العلاقات تحتاج هدوء وسماع، ماشي لوم.",
    study: "الدراسة تحتاج تقسيم صغير ومراجعة بلا ضغط.",
    health: "صحتك أهم حاجة؛ إذا كان الألم أو الخطر كبير، شوف طبيب مختص بسرعة.",
    general: "كل مشكل ينقسم لأجزاء صغيرة.",
    steps: "١) احكِ لي بالضبط واش صار ومنين بدا. ٢) اختار أصغر جزء تقدر تتحكم فيه اليوم. ٣) دير خطوة واحدة صغيرة بلا ما تحمّل روحك. ٤) بعدها شوف واش تبدّل وكمّل من هناك.",
    close: "راك ما راكش وحدك، وكل خطوة صغيرة تحسب.",
    repeat: "نكمّلو من وين وقفنا. نبداو بالجزء اللي يقدر يتغيّر اليوم.",
  },
  fr: {
    intro: "Je t’écoute et je comprends que ce sujet compte pour toi. Avançons étape par étape.",
    work: "La pression au travail paraît énorme quand on veut tout résoudre d’un coup.",
    money: "L’argent et les obligations pèsent, mais chaque problème a un premier petit pas.",
    family: "Les relations ont besoin de calme et d’écoute, pas de reproches.",
    study: "Les études demandent de petits blocs et une révision sans pression.",
    health: "Ta santé passe avant tout ; si la douleur est importante, consulte vite un médecin.",
    general: "Chaque problème se découpe en petites parties.",
    steps: "1) Dis-moi ce qui s’est passé et où ça a commencé. 2) Choisis la plus petite partie que tu peux maîtriser aujourd’hui. 3) Fais un seul petit pas. 4) Regarde ce qui change et continue.",
    close: "Tu n’es pas seul, et chaque petit pas compte.",
    repeat: "On reprend où on s’est arrêté. Commençons par la partie qui peut changer aujourd’hui.",
  },
  en: {
    intro: "I hear you, and I understand this matters to you. Let us slow down and solve it step by step.",
    work: "Work pressure feels huge when we try to solve everything at once.",
    money: "Money and obligations are stressful, but every problem has a first small step.",
    family: "Relationships need calm and listening, not blame.",
    study: "Study needs small blocks and review without pressure.",
    health: "Your health comes first; if the pain or danger is serious, see a doctor quickly.",
    general: "Every problem can be split into smaller parts.",
    steps: "1) Tell me exactly what happened and where it started. 2) Pick the smallest part you can control today. 3) Take one small step without overloading yourself. 4) See what changed and continue.",
    close: "You are not alone, and every small step counts.",
    repeat: "Let us continue where we stopped. Start with the part that can change today.",
  },
  es: {
    intro: "Te escucho y entiendo que esto es importante para ti. Vamos a resolverlo paso a paso.",
    work: "La presión del trabajo parece enorme cuando queremos resolverlo todo de una vez.",
    money: "El dinero y las obligaciones agobian, pero cada problema tiene un primer paso pequeño.",
    family: "Las relaciones necesitan calma y escucha, no culpa.",
    study: "El estudio necesita bloques pequeños y repaso sin presión.",
    health: "Tu salud es lo primero; si el dolor es grave, consulta pronto a un médico.",
    general: "Cada problema se divide en partes pequeñas.",
    steps: "1) Cuéntame qué pasó y dónde empezó. 2) Elige la parte más pequeña que puedas controlar hoy. 3) Da un paso pequeño. 4) Mira qué cambió y continúa.",
    close: "No estás solo, y cada pequeño paso cuenta.",
    repeat: "Seguimos donde lo dejamos. Empecemos por la parte que puede cambiar hoy.",
  },
  de: {
    intro: "Ich höre dir zu und verstehe, dass dir das wichtig ist. Wir gehen Schritt für Schritt vor.",
    work: "Arbeitsdruck wirkt riesig, wenn wir alles auf einmal lösen wollen.",
    money: "Geld und Verpflichtungen belasten, aber jedes Problem hat einen ersten kleinen Schritt.",
    family: "Beziehungen brauchen Ruhe und Zuhören, keine Schuldzuweisungen.",
    study: "Lernen braucht kleine Abschnitte und Wiederholung ohne Druck.",
    health: "Deine Gesundheit steht an erster Stelle; bei starken Schmerzen suche schnell einen Arzt auf.",
    general: "Jedes Problem lässt sich in kleine Teile zerlegen.",
    steps: "1) Erzähl mir, was passiert ist und wo es begann. 2) Wähle den kleinsten Teil, den du heute kontrollieren kannst. 3) Mache einen kleinen Schritt. 4) Schau, was sich verändert hat, und mache weiter.",
    close: "Du bist nicht allein, und jeder kleine Schritt zählt.",
    repeat: "Wir machen dort weiter, wo wir aufgehört haben. Beginne mit dem Teil, der sich heute ändern kann.",
  },
  it: {
    intro: "Ti ascolto e capisco che questa cosa è importante per te. Risolviamola passo dopo passo.",
    work: "La pressione sul lavoro sembra enorme quando vogliamo risolvere tutto insieme.",
    money: "I soldi e gli impegni pesano, ma ogni problema ha un primo piccolo passo.",
    family: "Le relazioni hanno bisogno di calma e ascolto, non di colpe.",
    study: "Lo studio richiede piccoli blocchi e ripasso senza pressione.",
    health: "La salute viene prima; se il dolore è grave, consulta subito un medico.",
    general: "Ogni problema si divide in piccole parti.",
    steps: "1) Raccontami cosa è successo e da dove è iniziato. 2) Scegli la parte più piccola che puoi controllare oggi. 3) Fai un piccolo passo. 4) Guarda cosa è cambiato e continua.",
    close: "Non sei solo, e ogni piccolo passo conta.",
    repeat: "Riprendiamo da dove ci siamo fermati. Iniziamo dalla parte che può cambiare oggi.",
  },
  tr: {
    intro: "Seni dinliyorum ve bunun senin için önemli olduğunu anlıyorum. Adım adım çözelim.",
    work: "Her şeyi bir anda çözmeye çalışınca iş baskısı çok büyük görünür.",
    money: "Para ve yükümlülükler zorlar, ama her sorunun küçük bir ilk adımı vardır.",
    family: "İlişkiler sakinlik ve dinleme ister, suçlama değil.",
    study: "Ders çalışmak küçük bölümler ve baskısız tekrar ister.",
    health: "Sağlığın her şeyden önce gelir; ağrı ciddiyse hemen bir doktora görün.",
    general: "Her sorun küçük parçalara ayrılabilir.",
    steps: "1) Ne olduğunu ve nerede başladığını anlat. 2) Bugün kontrol edebileceğin en küçük parçayı seç. 3) Küçük bir adım at. 4) Ne değiştiğine bak ve devam et.",
    close: "Yalnız değilsin ve her küçük adım önemlidir.",
    repeat: "Kaldığımız yerden devam edelim. Bugün değişebilecek parçayla başla.",
  },
  pt: {
    intro: "Estou a ouvir-te e entendo que isto é importante para ti. Vamos resolver passo a passo.",
    work: "A pressão no trabalho parece enorme quando queremos resolver tudo de uma vez.",
    money: "O dinheiro e as obrigações pesam, mas cada problema tem um primeiro pequeno passo.",
    family: "As relações precisam de calma e escuta, não de culpa.",
    study: "O estudo precisa de pequenos blocos e revisão sem pressão.",
    health: "A tua saúde vem primeiro; se a dor for grave, consulta rapidamente um médico.",
    general: "Cada problema divide-se em partes pequenas.",
    steps: "1) Diz-me o que aconteceu e onde começou. 2) Escolhe a parte mais pequena que podes controlar hoje. 3) Dá um pequeno passo. 4) Vê o que mudou e continua.",
    close: "Não estás sozinho, e cada pequeno passo conta.",
    repeat: "Continuamos de onde parámos. Começa pela parte que pode mudar hoje.",
  },
};
const PERSONAL_APP_RE = /(خدماتي|تطبيق|حسابي|تسجيل|حجز|حرفي|حرفيين|مهني|مهنة|سباك|سباكة|كهرباء|كهربائي|تكييف|نجار|دهان|ميكانيك|حلاق|غسيل|تصليح|تسرب|عطل|خدمة|خدمات|حانوت|حوانيت|سلعة|منتج|درس|دروس|تمرين|معادلة|موقع|رابط|زر|صفحة|khadamati|app|account|register|booking|book|worker|shop|product|lesson|page|button|plombier|électricien|electricien|menuisier|peintre|mécanicien|mecanicien|coiffeur|climatisation|artisan|profissional|profesional|handwerker|artigiano|usta|fontanero|electricista|carpintero|encanador|eletricista|plumber|electrician|carpenter|painter|mechanic|barber|repair|leak|service|services)/i;
const PERSONAL_RE = /(مشكل|مشكلة|حزين|قلق|ضغط|تعب|مانقدرش|ما نقدرش|محتار|خايف|وحيد|زعلان|نفسي|عمل|خدمة|فلوس|دراسة|عائلة|صحة|problem|sad|anxious|stress|tired|can't|confused|lonely|work|job|money|family|study|health)/i;
function positiveProblemReply(question, lang, repeated) {
  const c = PERSONAL_HELP[normalizeLanguage(lang, 'ar')] || PERSONAL_HELP.en;
  const q = String(question || '').toLowerCase();
  let topic = c.general;
  if (/(عمل|خدمة|وظيفة|job|work|travail|trabajo|arbeit|lavoro|iş|trabalho)/i.test(q)) topic = c.work;
  else if (/(فلوس|مال|راتب|money|argent|dinero|geld|soldi|para|dinheiro)/i.test(q)) topic = c.money;
  else if (/(عائلة|زوج|زوجة|صاحب|أصدقاء|family|relation|famille|familia|famiglia|aile|família)/i.test(q)) topic = c.family;
  else if (/(دراسة|امتحان|study|exam|étude|estudio|studium|studio|ders|estudo)/i.test(q)) topic = c.study;
  else if (/(صحة|مرض|ألم|health|pain|santé|salud|gesundheit|salute|sağlık|saúde)/i.test(q)) topic = c.health;
  return (repeated ? c.repeat : c.intro) + ' ' + topic + ' ' + c.steps + ' ' + c.close;
}
const SHOP_INTENT_RE = /(حانوت|حوانيت|متجر|تاجر|تجار|سلعة|سلع|منتج|منتجات|بيع|shop|store|boutique|product|vendeur|tienda|negozio|mağaza|magaza|loja)/i;
const SHOP_PRODUCT_RE = /(سلعة|سلع|منتج|منتجات|product|article|produit|producto|prodotto|ürün|urun|produto)/i;
function shopHelpFor(lang, question) {
  const c = SHOP_HELP[normalizeLanguage(lang, 'ar')] || SHOP_HELP.en;
  return SHOP_PRODUCT_RE.test(String(question || '')) ? c.product : c.open;
}

const REPEAT_HELP = {
  ar: {
    registerCustomerAgain: "التسجيل كزبون مجاني: «حسابي» ← «إنشاء حساب» ← الاسم والبريد وكلمة المرور. واش تحب نعاونك في أي خانة؟",
    bookingAgain: "نكمل الحجز: «الحرفيين» ← الخدمة والمدينة ← «احجز الآن» ← الاسم والهاتف والعنوان والتاريخ والوقت ← «تأكيد الحجز». وين وقفت؟",
    priceAgain: "السعر يختلف حسب الخدمة والمدينة. قولي الخدمة والمدينة ونعطيك السعر بالضبط.",
    countryAgain: "اختار الدولة من الزر فوق (علم الدولة/العملة)، وتتبدّل العملة واللغة. أي دولة تحب؟",
    workerAgain: "قولي الخدمة والمدينة ونعطيك أقرب حرفي متاح. وين تحب؟",
    problemAgain: "نكمل المشكل: قولي وين وصلت وواش حبسك، ونقسمه خطوة صغيرة واحدة.",
    accountAgain: "افتح «حسابي» من الشريط السفلي: فيه تسجيل الدخول، إنشاء حساب، ملفي المهني، وحجوزاتي. أي واحد تحب؟",
    fallbackAgain: "نكمل من وين وقفت. قولي الخطوة اللي حبستك بالضبط ونعاونك فيها.",
  },
  fr: {
    registerCustomerAgain: "Inscription client gratuite : «حسابي» ← «إنشاء حساب» ← nom, e-mail et mot de passe. Quelle étape vous bloque ?",
    bookingAgain: "On continue la réservation : «الحرفيين» ← service et ville ← «احجز الآن» ← nom, téléphone, adresse, date et heure ← «تأكيد الحجز». Où êtes-vous bloqué ?",
    priceAgain: "Le prix dépend du service et de la ville. Donnez-moi le service et la ville, je vous donne le prix exact.",
    countryAgain: "Choisissez le pays via le bouton en haut (drapeau/devise) ; la devise et la langue changent. Quel pays ?",
    workerAgain: "Donnez-moi le service et la ville, je vous montre l’artisan disponible le plus proche.",
    problemAgain: "On continue : dites-moi où vous êtes bloqué et je découpe le problème en une petite étape.",
    accountAgain: "Ouvrez «حسابي» en bas : connexion, création de compte, profil pro et réservations. Lequel voulez-vous ?",
    fallbackAgain: "On reprend où vous êtes bloqué. Dites-moi l’étape exacte.",
  },
  en: {
    registerCustomerAgain: "Customer registration is free: «حسابي» ← «إنشاء حساب» ← name, email and password. Which step is blocking you?",
    bookingAgain: "Let us continue the booking: «الحرفيين» ← service and city ← «احجز الآن» ← name, phone, address, date and time ← «تأكيد الحجز». Where are you stuck?",
    priceAgain: "The price depends on the service and city. Tell me the service and city and I will give you the exact price.",
    countryAgain: "Choose the country from the button at the top (flag/currency); currency and language change. Which country?",
    workerAgain: "Tell me the service and city and I will show you the nearest available craftsman.",
    problemAgain: "Let us continue: tell me where you are stuck and we will split it into one small step.",
    accountAgain: "Open «حسابي» in the bottom bar: sign in, create account, professional profile and bookings. Which one?",
    fallbackAgain: "Let us resume where you stopped. Tell me the exact step that is blocking you.",
  },
  es: {
    registerCustomerAgain: "El registro de cliente es gratis: «حسابي» ← «إنشاء حساب» ← nombre, correo y contraseña. ¿Qué campo te bloquea?",
    bookingAgain: "Seguimos con la reserva: «الحرفيين» ← servicio y ciudad ← «احجز الآن» ← nombre, teléfono, dirección, fecha y hora ← «تأكيد الحجز». ¿Dónde te quedaste?",
    priceAgain: "El precio depende del servicio y la ciudad. Dime el servicio y la ciudad y te doy el precio exacto.",
    countryAgain: "Elige el país en el botón de arriba (bandera/moneda); cambian moneda e idioma. ¿Qué país?",
    workerAgain: "Dime el servicio y la ciudad y te muestro el profesional disponible más cercano.",
    problemAgain: "Seguimos: dime dónde te quedaste y lo dividimos en un paso pequeño.",
    accountAgain: "Abre «حسابي» abajo: acceso, crear cuenta, perfil profesional y reservas. ¿Cuál quieres?",
    fallbackAgain: "Retomamos donde te quedaste. Dime el paso exacto que te bloquea.",
  },
  de: {
    registerCustomerAgain: "Die Kundenregistrierung ist kostenlos: «حسابي» ← «إنشاء حساب» ← Name, E-Mail und Passwort. Welches Feld blockiert Sie?",
    bookingAgain: "Weiter mit der Buchung: «الحرفيين» ← Service und Stadt ← «احجز الآن» ← Name, Telefon, Adresse, Datum und Uhrzeit ← «تأكيد الحجز». Wo hängen Sie?",
    priceAgain: "Der Preis hängt von Service und Stadt ab. Nennen Sie Service und Stadt, dann nenne ich den genauen Preis.",
    countryAgain: "Wählen Sie das Land über den Button oben (Flagge/Währung); Währung und Sprache ändern sich. Welches Land?",
    workerAgain: "Nennen Sie Service und Stadt, dann zeige ich den nächsten verfügbaren Handwerker.",
    problemAgain: "Weiter: Sagen Sie, wo Sie hängen, und wir teilen es in einen kleinen Schritt.",
    accountAgain: "Öffnen Sie unten «حسابي»: Anmeldung, Konto erstellen, Berufsprofil und Buchungen. Was davon?",
    fallbackAgain: "Wir machen dort weiter, wo Sie aufgehört haben. Nennen Sie den genauen Schritt.",
  },
  it: {
    registerCustomerAgain: "La registrazione cliente è gratuita: «حسابي» ← «إنشاء حساب» ← nome, email e password. Quale campo ti blocca?",
    bookingAgain: "Continuiamo la prenotazione: «الحرفيين» ← servizio e città ← «احجز الآن» ← nome, telefono, indirizzo, data e ora ← «تأكيد الحجز». Dove ti sei fermato?",
    priceAgain: "Il prezzo dipende dal servizio e dalla città. Dimmi servizio e città e ti do il prezzo esatto.",
    countryAgain: "Scegli il paese dal pulsante in alto (bandiera/valuta); valuta e lingua cambiano. Quale paese?",
    workerAgain: "Dimmi servizio e città e ti mostro l’artigiano disponibile più vicino.",
    problemAgain: "Continuiamo: dimmi dove ti sei fermato e lo dividiamo in un piccolo passo.",
    accountAgain: "Apri «حسابي» in basso: accesso, crea account, profilo professionale e prenotazioni. Quale?",
    fallbackAgain: "Riprendiamo da dove ti sei fermato. Dimmi il passo esatto che ti blocca.",
  },
  tr: {
    registerCustomerAgain: "Müşteri kaydı ücretsizdir: «حسابي» ← «إنشاء حساب» ← ad, e-posta ve şifre. Hangi alan sizi durduruyor?",
    bookingAgain: "Rezervasyona devam: «الحرفيين» ← hizmet ve şehir ← «احجز الآن» ← ad, telefon, adres, tarih ve saat ← «تأكيد الحجز». Nerede kaldınız?",
    priceAgain: "Fiyat hizmete ve şehre göre değişir. Hizmeti ve şehri söyleyin, tam fiyatı vereyim.",
    countryAgain: "Ülkeyi üstteki düğmeden seçin (bayrak/para birimi); para birimi ve dil değişir. Hangi ülke?",
    workerAgain: "Hizmeti ve şehri söyleyin, en yakın uygun ustayı göstereyim.",
    problemAgain: "Devam: nerede kaldığınızı söyleyin, küçük bir adıma bölelim.",
    accountAgain: "Alttaki «حسابي» bölümünü açın: giriş, hesap oluştur, mesleki profil ve rezervasyonlar. Hangisi?",
    fallbackAgain: "Kaldığınız yerden devam edelim. Sizi durduran adımı söyleyin.",
  },
  pt: {
    registerCustomerAgain: "O registro de cliente é grátis: «حسابي» ← «إنشاء حساب» ← nome, e-mail e senha. Qual campo está a bloquear?",
    bookingAgain: "Continuamos a reserva: «الحرفيين» ← serviço e cidade ← «احجز الآن» ← nome, telefone, endereço, data e hora ← «تأكيد الحجز». Onde parou?",
    priceAgain: "O preço depende do serviço e da cidade. Diga o serviço e a cidade e dou o preço exato.",
    countryAgain: "Escolha o país no botão de cima (bandeira/moeda); a moeda e o idioma mudam. Qual país?",
    workerAgain: "Diga o serviço e a cidade e mostro o profissional disponível mais próximo.",
    problemAgain: "Continuamos: diga onde parou e dividimos num passo pequeno.",
    accountAgain: "Abra «حسابي» em baixo: entrada, criar conta, perfil profissional e reservas. Qual?",
    fallbackAgain: "Retomamos onde parou. Diga o passo exato que o bloqueia.",
  },
};

function repeatReplyFor(question, lang) {
  const q = String(question || '');
  const code = normalizeLanguage(lang, 'ar');
  const r = REPEAT_HELP[code] || REPEAT_HELP.en;
  if (REGISTER_RE.test(q) && WORKER_RE.test(q)) return appHelpFor(lang).registerAgain;
  if (REGISTER_RE.test(q) && CUSTOMER_RE.test(q)) return r.registerCustomerAgain;
  if (REGISTER_RE.test(q)) return r.registerCustomerAgain;
  if (BOOKING_RE.test(q)) return r.bookingAgain;
  if (SUPPORT_PRICE_RE.test(q)) return r.priceAgain;
  if (COUNTRY_RE.test(q) || mentionsCountry(q)) return r.countryAgain;
  if (SUPPORT_WORKER_RE.test(q)) return r.workerAgain;
  if (SUPPORT_PROBLEM_RE.test(q)) return r.problemAgain;
  if (/(حسابي|account|profile|profil|perfil|konto|conta)/i.test(q)) return r.accountAgain;
  return r.fallbackAgain;
}
const SUPPORT_FALLBACK = {
  ar: 'أنا مساعد خدماتي. اسألني عن التسجيل، الحجز، أو أي خدمة في السوق المحلي أو العالمي، ونعاونك خطوة بخطوة.',
  fr: 'Je suis l’assistant Khadamati. Posez-moi une question sur l’inscription, la réservation ou un service local ou international.',
  en: 'I am the Khadamati assistant. Ask me about registration, booking, or any local or global service, and I will guide you step by step.',
  es: 'Soy el asistente Khadamati. Pregúntame por el registro, la reserva o cualquier servicio local o global.',
  de: 'Ich bin der Khadamati-Assistent. Fragen Sie mich zu Registrierung, Buchung oder einem lokalen oder globalen Service.',
  it: 'Sono l’assistente Khadamati. Chiedimi di registrazione, prenotazione o qualsiasi servizio locale o globale.',
  tr: 'Ben Khadamati asistanıyım. Kayıt, rezervasyon veya yerel ya da global hizmetler hakkında sorabilirsiniz.',
  pt: 'Sou o assistente Khadamati. Pergunte sobre registro, reserva ou qualquer serviço local ou global.',
};
function supportFallback(lang) { return SUPPORT_FALLBACK[normalizeLanguage(lang, 'ar')] || SUPPORT_FALLBACK.en; }

const SUPPORT_EXTRA = {
  ar: {
    country: `خدماتي يدعم ${COUNTRIES.length} دولة و${new Set(COUNTRIES.map((c) => c.currency)).size} عملة. اضغط زر الدولة فوق (علم الدولة / العملة) واختار دولتك، وتتبدّل العملة واللغة تلقائياً. تقدر تبدّل للعربية أو الفرنسية أو الإنجليزية من نفس القائمة.`,
    workerIntro: "هاذو الحرفيين المتوفرين حالياً:",
    priceIntro: "السعر يحدده كل حرفي في ملفه، ويختلف حسب الخدمة والمدينة. الحجز مجاني للزبون، والسعر النهائي تتفق عليه مع الحرفي قبل الخدمة.",
    problem: "إذا عندك مشكل مع حرفي: ١) افتح ملف الحرفي وتواصل معه من التطبيق ووضّح المشكل. ٢) إذا ما وصلتش لحل، افتح «نظام الحماية / Police AI» وقدّم بلاغاً باسم الحرفي ووصف المشكل. ٣) ما تدفعش أي مبلغ خارج التطبيق، وما تشاركش كلمة المرور ولا رمز التحقق. ٤) فريق المسؤول يراجع البلاغ ويتخذ الإجراء.",
    lesson: "اكتب التمرين أو السؤال كامل بالأرقام، وأنا نحلّه معاك خطوة بخطوة هنا مباشرة: المعطيات، القاعدة، الحساب، والنتيجة النهائية. إذا كانت صورة، استعمل زر الكاميرا في صفحة الذكاء الاصطناعي.",
  },
  fr: {
    country: `Khadamati prend en charge ${COUNTRIES.length} pays et ${new Set(COUNTRIES.map((c) => c.currency)).size} devises. Appuyez sur le bouton pays en haut (drapeau / devise), choisissez votre pays : la devise et la langue se mettent à jour.`,
    workerIntro: "Voici les artisans disponibles :",
    priceIntro: "Les prix démarrent à {min} DA, selon le service et la ville. La réservation est gratuite pour le client ; vous payez l’artisan après accord.",
    problem: "Si vous avez un problème avec un artisan : 1) ouvrez sa fiche et contactez-le dans l’app en expliquant le problème. 2) Sans solution, ouvrez «نظام الحماية / Police AI» et envoyez un signalement avec son nom et les détails. 3) Ne payez jamais hors de l’app et ne partagez ni mot de passe ni code de vérification. 4) L’équipe admin examine le signalement et agit.",
    lesson: "Les leçons, exercices et problèmes scolaires sont pour « l’assistant devoirs » 📚 : ouvrez sa carte sur l’accueil ou la page IA, écrivez l’exercice avec des chiffres et il le résout pas à pas.",
  },
  en: {
    country: `Khadamati supports ${COUNTRIES.length} countries and ${new Set(COUNTRIES.map((c) => c.currency)).size} currencies. Tap the country button at the top (flag / currency), choose your country, and the currency and language update automatically.`,
    workerIntro: "Here are the available craftsmen:",
    priceIntro: "Prices start from {min} DZD and vary by service and city. Booking is free for the customer; you pay the craftsman directly after you agree.",
    problem: "If you have a problem with a craftsman: 1) open the profile and contact him in the app, explaining the problem. 2) If that does not solve it, open «نظام الحماية / Police AI» and file a report with his name and details. 3) Never pay outside the app and never share a password or verification code. 4) The admin team reviews the report and acts.",
    lesson: "Lessons, exercises and school problems belong to the “Lessons assistant” 📚: open its card on home or the AI page, write the exercise with numbers, and it solves it step by step.",
  },
  es: {
    country: `Khadamati admite ${COUNTRIES.length} países y ${new Set(COUNTRIES.map((c) => c.currency)).size} monedas. Toca el botón de país arriba, elige tu país y se actualizan la moneda y el idioma.`,
    workerIntro: "Estos son los profesionales disponibles:",
    priceIntro: "Los precios empiezan en {min} DZD y varían según el servicio y la ciudad. La reserva es gratis para el cliente; el precio final se acuerda con el profesional.",
    problem: "Si tienes un problema con un profesional: 1) abre su ficha y contáctalo en la app explicando el problema. 2) Si no se resuelve, abre «نظام الحماية / Police AI» y envía un reporte con su nombre y detalles. 3) No pagues fuera de la app ni compartas contraseña o código de verificación. 4) El equipo admin revisa el reporte y actúa.",
    lesson: "Las lecciones y ejercicios son para el «asistente de deberes» 📚: abre su tarjeta y escribe el ejercicio con números.",
  },
  de: {
    country: `Khadamati unterstützt ${COUNTRIES.length} Länder und ${new Set(COUNTRIES.map((c) => c.currency)).size} Währungen. Tippen Sie oben auf die Länder-Schaltfläche und wählen Sie Ihr Land; Währung und Sprache werden aktualisiert.`,
    workerIntro: "Diese Handwerker sind verfügbar:",
    priceIntro: "Die Preise beginnen bei {min} DZD und hängen von Service und Stadt ab. Die Buchung ist für Kunden kostenlos; Sie zahlen den Handwerker nach der Einigung.",
    problem: "Wenn Sie ein Problem mit einem Handwerker haben: 1) Öffnen Sie sein Profil und kontaktieren Sie ihn in der App mit einer Erklärung. 2) Wenn das nicht hilft, öffnen Sie «نظام الحماية / Police AI» und senden Sie eine Meldung mit Name und Details. 3) Zahlen Sie nie außerhalb der App und teilen Sie nie Passwort oder Bestätigungscode. 4) Das Admin-Team prüft die Meldung und handelt.",
    lesson: "Lektionen und Übungen gehören zum «Hausaufgaben-Assistenten» 📚: Öffnen Sie seine Karte und schreiben Sie die Übung mit Zahlen.",
  },
  it: {
    country: `Khadamati supporta ${COUNTRIES.length} paesi e ${new Set(COUNTRIES.map((c) => c.currency)).size} valute. Tocca il pulsante paese in alto, scegli il paese e valuta e lingua si aggiornano.`,
    workerIntro: "Questi sono gli artigiani disponibili:",
    priceIntro: "I prezzi partono da {min} DZD e variano per servizio e città. La prenotazione è gratuita per il cliente; paghi l’artigiano dopo l’accordo.",
    problem: "Se hai un problema con un artigiano: 1) apri la sua scheda e contattalo nell’app spiegando il problema. 2) Se non si risolve, apri «نظام الحماية / Police AI» e invia una segnalazione con nome e dettagli. 3) Non pagare fuori dall’app e non condividere password o codice di verifica. 4) Il team admin esamina la segnalazione e agisce.",
    lesson: "Lezioni ed esercizi sono per l’«assistente compiti» 📚: apri la sua scheda e scrivi l’esercizio con i numeri.",
  },
  tr: {
    country: `Khadamati ${COUNTRIES.length} ülkeyi ve ${new Set(COUNTRIES.map((c) => c.currency)).size} para birimini destekler. Üstteki ülke düğmesine dokunun, ülkenizi seçin; para birimi ve dil güncellenir.`,
    workerIntro: "Şu anda uygun ustalar:",
    priceIntro: "Fiyatlar {min} DZD’den başlar; hizmete ve şehre göre değişir. Müşteri için rezervasyon ücretsizdir; ustaya anlaştıktan sonra ödersiniz.",
    problem: "Bir ustayla sorun yaşarsanız: 1) profilini açın ve sorunu açıklayarak uygulama içinden iletişime geçin. 2) Çözülmezse «نظام الحماية / Police AI» bölümünü açın ve adıyla ayrıntıları içeren bir bildirim gönderin. 3) Uygulama dışında asla ödeme yapmayın; şifre veya doğrulama kodu paylaşmayın. 4) Yönetici ekibi bildirimi inceler ve gerekeni yapar.",
    lesson: "Dersler ve alıştırmalar «ders asistanı» 📚 içindir: kartını açın ve alıştırmayı sayılarla yazın.",
  },
  pt: {
    country: `Khadamati suporta ${COUNTRIES.length} países e ${new Set(COUNTRIES.map((c) => c.currency)).size} moedas. Toque no botão de país no topo, escolha seu país e a moeda e o idioma são atualizados.`,
    workerIntro: "Estes são os profissionais disponíveis:",
    priceIntro: "Os preços começam em {min} DZD e variam por serviço e cidade. A reserva é grátis para o cliente; o preço final combina-se com o profissional.",
    problem: "Se tiver um problema com um profissional: 1) abra a ficha e contacte-o no app explicando o problema. 2) Se não resolver, abra «نظام الحماية / Police AI» e envie um relatório com o nome e os detalhes. 3) Nunca pague fora do app nem partilhe palavra-passe ou código de verificação. 4) A equipa admin analisa o relatório e age.",
    lesson: "Lições e exercícios são do «assistente de estudos» 📚: abra o cartão e escreva o exercício com números.",
  },
};
const COUNTRY_RE = /(دولة|دول|بلد|بلدان|country|countries|pays|país|pais|paese|land|ülke|ulke)/i;
const COUNTRY_ALIASES = [
  ['DZ', 'الجزائر|algeria|algérie|algerie'],
  ['FR', 'فرنسا|france|francia|frankreich'],
  ['MA', 'المغرب|maroc|morocco|marruecos|marokko'],
  ['TN', 'تونس|tunisie|tunisia'],
  ['EG', 'مصر|egypte|égypte|egypt|egipto|ägypten'],
  ['SA', 'السعودية|arabie saoudite|saudi arabia'],
  ['AE', 'الإمارات|الامارات|emirats|émirats|uae|emirates'],
  ['QA', 'قطر|qatar'],
  ['TR', 'تركيا|turquie|turkey|türkiye'],
  ['US', 'أمريكا|امريكا|usa|united states|etats-unis|états-unis'],
  ['CA', 'كندا|canada'],
  ['BE', 'بلجيكا|belgique|belgium|bélgica'],
  ['ES', 'إسبانيا|espagne|spain|españa|spanien'],
  ['DE', 'ألمانيا|allemagne|germany|alemania|deutschland'],
  ['IT', 'إيطاليا|italie|italy|italia|italien'],
  ['PT', 'البرتغال|portugal'],
  ['GB', 'بريطانيا|المملكة المتحدة|united kingdom|angleterre|uk'],
  ['NL', 'هولندا|pays-bas|netherlands|países bajos'],
  ['CH', 'سويسرا|suisse|switzerland|suiza|schweiz'],
  ['SE', 'السويد|suede|suède|sweden|suecia'],
  ['NO', 'النرويج|norvege|norvège|norway|noruega'],
  ['DK', 'الدنمارك|danemark|denmark|dinamarca'],
  ['FI', 'فنلندا|finlande|finland|finlandia'],
  ['AT', 'النمسا|autriche|austria|österreich'],
  ['GR', 'اليونان|grece|grèce|greece|grecia'],
  ['PL', 'بولندا|pologne|poland|polonia'],
  ['RO', 'رومانيا|roumanie|romania|rumania'],
  ['RU', 'روسيا|russie|russia|rusia'],
  ['UA', 'أوكرانيا|ukraine|ucrania'],
  ['CN', 'الصين|chine|china'],
  ['JP', 'اليابان|japon|japan|japón'],
  ['IN', 'الهند|inde|india'],
  ['PK', 'باكستان|pakistan'],
  ['ID', 'إندونيسيا|indonesie|indonésie|indonesia'],
  ['MY', 'ماليزيا|malaisie|malaysia'],
  ['SN', 'السنغال|senegal|sénégal'],
  ['ML', 'مالي|mali'],
  ['NG', 'نيجيريا|nigeria|nigéria'],
  ['ZA', 'جنوب أفريقيا|afrique du sud|south africa'],
  ['BR', 'البرازيل|bresil|brésil|brazil|brasil'],
  ['AR', 'الأرجنتين|argentine|argentina'],
  ['MX', 'المكسيك|mexique|mexico|méxico'],
  ['CO', 'كولومبيا|colombie|colombia'],
  ['AU', 'أستراليا|australie|australia'],
  ['NZ', 'نيوزيلندا|nouvelle-zelande|nouvelle-zélande|new zealand'],
];
const COUNTRY_ALIAS_RE = new RegExp(
  COUNTRY_ALIASES.map(([, names]) => `(?:${names})`).join('|')
  + '|\\b(?:' + WORLD_COUNTRIES.map((c) => String(c.name || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).filter((name) => name.length >= 4).join('|') + ')\\b',
  'i',
);
function mentionsCountry(text) { return COUNTRY_ALIAS_RE.test(String(text || '')); }
const SUPPORT_GREETING_RE = /^(السلام عليكم|سلام|مرحبا|أهلا|اهلا|صباح الخير|مساء الخير|واش راك|واش راكي|كيف حالك|كيفاش راك|لاباس|لباس|hello|hi|hey|bonjour|salut|hola|hallo|ciao|merhaba|olá|ola|how are you|ça va|comment vas-tu)[\s!.,؟?]*$/i;
const SUPPORT_GREETING = {
  ar: "واش راك؟ راني مليح، شكراً! 😊 أنا مساعد خدماتي: نعاونك في التسجيل كحرفي، الحجز، الأسعار، الدول، وأي مشكل إيجابي. واش تحب نساعدك؟",
  fr: "Ça va bien, merci ! 😊 Je suis l’assistant Khadamati : inscription artisan, réservation, prix, pays et problèmes positifs. Comment puis-je vous aider ?",
  en: "I’m doing well, thank you! 😊 I’m the Khadamati assistant: registration, booking, prices, countries and positive problems. How can I help?",
  es: "¡Estoy bien, gracias! 😊 Soy el asistente Khadamati: registro, reservas, precios, países y problemas positivos. ¿Cómo puedo ayudarte?",
  de: "Mir geht es gut, danke! 😊 Ich bin der Khadamati-Assistent: Registrierung, Buchung, Preise, Länder und positive Probleme. Wie kann ich helfen?",
  it: "Sto bene, grazie! 😊 Sono l’assistente Khadamati: registrazione, prenotazioni, prezzi, paesi e problemi positivi. Come posso aiutarti?",
  tr: "İyiyim, teşekkürler! 😊 Ben Khadamati asistanıyım: kayıt, rezervasyon, fiyatlar, ülkeler ve olumlu problemler. Nasıl yardımcı olabilirim?",
  pt: "Estou bem, obrigado! 😊 Sou o assistente Khadamati: registro, reservas, preços, países e problemas positivos. Como posso ajudar?",
};
function supportGreetingReply(lang) { return SUPPORT_GREETING[normalizeLanguage(lang, 'ar')] || SUPPORT_GREETING.en; }
const SUPPORT_PRICE_RE = /(بكم|بقداش|بشحال|شحال|سعر|أسعار|اسعار|الثمن|تمن|prix|combien|price|how much|cost|precio|preço|preco|preis|fiyat|tarif)/i;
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
  ar: "تقدر تحجز معاه مباشرة من هنا.",
  fr: "Vous pouvez réserver directement avec lui ici.",
  en: "You can book directly with him here.",
  es: "Puedes reservar directamente con él aquí.",
  de: "Sie können direkt bei ihm buchen.",
  it: "Puoi prenotare direttamente con lui qui.",
  tr: "Buradan doğrudan onunla rezervasyon yapabilirsiniz.",
  pt: "Pode reservar diretamente com ele aqui.",
};
function isPublicWorker(w) {
  return !blockedWorkerIds.has(w.id);
}
function supportWorkerReply(question, lang) {
  const cat = supportCategory(question);
  const city = supportCity(question);
  const pool = workers.filter((w) => isPublicWorker(w)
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
  const code = normalizeLanguage(lang, 'ar');
  const labels = SUPPORT_CAT_LABELS[code] || {};
  const visible = workers.filter(isPublicWorker);
  const pool = visible.filter((w) => !cat || w.category === cat);
  const extra = SUPPORT_EXTRA[code] || SUPPORT_EXTRA.en;
  const base = pool.length ? pool : visible;
  const min = base.length ? Math.min(...base.map((w) => Number(w.priceDzd) || 0)) : 1800;
  const lines = [extra.priceIntro.replace('{min}', String(min))];
  if (cat) lines.unshift(`${labels[cat] || cat}:`);
  if (!pool.length && cat) {
    const note = {
      ar: `ما عندناش حالياً حرفي ${labels[cat] || cat} مسجّل، بصح نقدرو نوجهوك لحرفي آخر قريب منك.`,
      fr: `Aucun artisan « ${labels[cat] || cat} » n’est inscrit pour le moment, mais nous pouvons vous orienter vers un autre artisan proche.`,
      en: `No “${labels[cat] || cat}” craftsman is registered right now, but we can point you to another nearby craftsman.`,
      es: `Ahora no hay un profesional de «${labels[cat] || cat}» registrado, pero podemos orientarte a otro cercano.`,
      de: `Derzeit ist kein Handwerker für „${labels[cat] || cat}“ registriert, aber wir können auf einen anderen in der Nähe verweisen.`,
      it: `Al momento non c’è un artigiano «${labels[cat] || cat}» registrato, ma possiamo indirizzarti a un altro vicino.`,
      tr: `Şu anda «${labels[cat] || cat}» ustası kayıtlı değil, ama yakındaki başka bir ustaya yönlendirebiliriz.`,
      pt: `No momento não há um profissional de «${labels[cat] || cat}» registrado, mas podemos indicar outro próximo.`,
    };
    lines.push(note[code] || note.en);
  }
  return lines.join(' ');
}
const EXACT_REGISTER_RE = /(نسجل|نسجّل|تسجيل|سجّل|سجل|إنشاء حساب|انشاء حساب|حساب جديد|نولي حريف|نولي حرفي|ولّي حريف|نصبح حريف|حريف جديد|register|signup|sign up|inscription|inscrire|kayıt|kayit|registr|devenir artisan|compte artisan|hacerme artesano|registrarme como artesano|handwerker werden|werde ich handwerker|werde handwerker|als handwerker|diventare artigiano|divento artigiano|iscrivermi|tornar-me profissional|usta olmak|usta olurum|kaydol)/i;
const REGISTRATION_STEPS = {
  ar: 'باش تسجّل كحرفي خطوة بخطوة: ١) من الرئيسية اضغط الزر الكبير «تسجيل كمهني». ٢) عمّر ٤ خانات فقط: الاسم، المهنة (اكتب أي مهنة تحبها)، الولاية، ورقم الهاتف. ٣) اضغط «التالي». ٤) اختار صورة تقدر تخفيها، ولا اضغط «تخطى الصورة». ٥) اضغط «سجلني». ٦) راك سجلت وملفك يبان للزبائن فوراً، والذكاء الاصطناعي يخدم معاك. ٧) رقم هاتفك ما يبانش للناس، والزبون مجاني ١٠٠٪. تقدر تكمل الوصف والسعر من «حسابي» أو «ملفي المهني». أول ما يلقى لك زبون حقيقي مطابق نعلموك هنا.',
  fr: 'Pour vous inscrire comme artisan : 1) Depuis l’accueil, appuyez sur «تسجيل كمهني». 2) Remplissez 4 champs : nom, métier, wilaya et téléphone. 3) Appuyez sur «التالي». 4) Ajoutez une photo ou appuyez sur «تخطى الصورة». 5) Appuyez sur «سجلني». 6) Votre profil apparaît immédiatement aux clients et l’IA fonctionne avec vous. 7) Votre téléphone reste privé. Les clients sont 100 % gratuits. Complétez ensuite votre description et votre prix depuis «حسابي».',
  en: 'To register as a craftsman: 1) From Home, tap «تسجيل كمهني». 2) Fill only 4 fields: name, profession, wilaya and phone. 3) Tap «التالي». 4) Add a photo or tap «تخطى الصورة». 5) Tap «سجلني». 6) Your profile appears to customers immediately and AI works with you. 7) Your phone stays private. Customers are 100% free. Complete your description and price later from «حسابي».',
  es: 'Para registrarte como profesional: 1) Desde Inicio, toca «تسجيل كمهني». 2) Rellena solo 4 campos: nombre, profesión, wilaya y teléfono. 3) Toca «التالي». 4) Añade una foto o toca «تخطى الصورة». 5) Toca «سجلني». 6) Tu perfil aparece de inmediato a los clientes y la IA funciona contigo. 7) Tu teléfono queda privado. Los clientes son 100 % gratis. Completa después tu descripción y precio desde «حسابي».',
  de: 'So registrieren Sie sich als Handwerker: 1) Tippen Sie auf Start auf «تسجيل كمهني». 2) Füllen Sie nur 4 Felder aus: Name, Beruf, Wilaya und Telefon. 3) «التالي» tippen. 4) Foto hinzufügen oder «تخطى الصورة» tippen. 5) «سجلني» tippen. 6) Ihr Profil erscheint sofort bei Kunden und die KI arbeitet mit Ihnen. 7) Ihre Telefonnummer bleibt privat. Kunden sind 100 % kostenlos. Ergänzen Sie danach Beschreibung und Preis über «حسابي».',
  it: 'Per registrarti come artigiano: 1) Dalla Home tocca «تسجيل كمهني». 2) Compila solo 4 campi: nome, professione, wilaya e telefono. 3) Tocca «التالي». 4) Aggiungi una foto o tocca «تخطى الصورة». 5) Tocca «سجلني». 6) Il profilo appare subito ai clienti e l’IA funziona con te. 7) Il telefono resta privato. I clienti sono 100% gratuiti. Completa poi descrizione e prezzo da «حسابي».',
  tr: 'Usta olarak kaydolmak için: 1) Ana Sayfa’dan «تسجيل كمهني» düğmesine dokunun. 2) Yalnızca 4 alanı doldurun: ad, meslek, vilayet ve telefon. 3) «التالي» düğmesine dokunun. 4) Fotoğraf ekleyin veya «تخطى الصورة» düğmesine dokunun. 5) «سجلني» düğmesine dokunun. 6) Profiliniz müşterilere hemen görünür ve yapay zekâ sizinle çalışır. 7) Telefonunuz gizli kalır. Müşteriler %100 ücretsizdir. Açıklama ve fiyatı daha sonra «حسابي» bölümünden tamamlayın.',
  pt: 'Para se registrar como profissional: 1) No Início, toque em «تسجيل كمهني». 2) Preencha apenas 4 campos: nome, profissão, wilaya e telefone. 3) Toque em «التالي». 4) Adicione uma foto ou toque em «تخطى الصورة». 5) Toque em «سجلني». 6) O seu perfil aparece imediatamente aos clientes e a IA funciona consigo. 7) O seu telefone fica privado. Os clientes são 100% grátis. Complete depois a descrição e o preço em «حسابي».',
};
const EXACT_FREE_REGISTRATION = {
  ar: 'التسجيل والظهور والذكاء الاصطناعي مجانيون، وما كاينش دفع عند التسجيل. إذا لقينا لك زبون حقيقي مطابق، نعلموك: «لقينا لك زبون، خلص مبلغ صغير باش نبعثولك اسمو ورقمو». اسم الزبون ورقمه وتفاصيل الطلب يبقاو مخفيين حتى تأكيد الدفع أو تأكيد المسؤول. المسؤول يقدر يوقف الدفع كامل.',
  fr: 'L’inscription, la visibilité et l’IA sont gratuites. Aucun paiement à l’inscription. Si un vrai client correspondant est trouvé, nous vous prévenons : «لقينا لك زبون، خلص مبلغ صغير باش نبعثولك اسمو ورقمو». Le nom, le numéro et les détails du client restent masqués jusqu’au paiement ou à la confirmation de l’admin. L’admin peut désactiver le paiement.',
  en: 'Registration, visibility and AI are free. There is no payment at registration. When a real matching customer request is found, we privately tell you: «لقينا لك زبون، خلص مبلغ صغير باش نبعثولك اسمو ورقمو». The customer name, number and request details stay locked until payment or admin confirmation. The admin can turn the payment off completely.',
  es: 'El registro, la visibilidad y la IA son gratis. No hay pago al registrarse. Cuando encontremos una solicitud real de un cliente compatible, te avisamos: «لقينا لك زبون، خلص مبلغ صغير باش نبعثولك اسمو ورقمو». El nombre, teléfono y detalles del cliente quedan ocultos hasta el pago o la confirmación del admin. El admin puede desactivar el pago.',
  de: 'Registrierung, Sichtbarkeit und KI sind kostenlos. Bei der Registrierung gibt es keine Zahlung. Wenn eine echte passende Kundenanfrage gefunden wird, informieren wir Sie: «لقينا لك زبون، خلص مبلغ صغير باش نبعثولك اسمو ورقمو». Name, Telefon und Details des Kunden bleiben bis zur Zahlung oder Admin-Bestätigung verborgen. Der Admin kann die Zahlung ganz abschalten.',
  it: 'Registrazione, visibilità e IA sono gratuite. Nessun pagamento alla registrazione. Quando troviamo una richiesta reale di un cliente compatibile, ti avvisiamo: «لقينا لك زبون، خلص مبلغ صغير باش نبعثولك اسمو ورقمو». Nome, telefono e dettagli del cliente restano nascosti fino al pagamento o alla conferma dell’admin. L’admin può disattivare il pagamento.',
  tr: 'Kayıt, görünürlük ve yapay zekâ ücretsizdir. Kayıtta ödeme yoktur. Gerçek ve uygun bir müşteri talebi bulunduğunda size özel olarak bildiririz: «لقينا لك زبون، خلص مبلغ صغير باش نبعثولك اسمو ورقمو». Müşteri adı, telefonu ve talep ayrıntıları ödeme veya yönetici onayına kadar gizli kalır. Yönetici ödemeyi tamamen kapatabilir.',
  pt: 'Registo, visibilidade e IA são grátis. Não há pagamento no registo. Quando encontrarmos um pedido real de um cliente compatível, avisamos: «لقينا لك زبون، خلص مبلغ صغير باش نبعثولك اسمو ورقمو». O nome, telefone e detalhes do cliente ficam ocultos até ao pagamento ou confirmação do admin. O admin pode desativar o pagamento.',
};

// Final copy: registration is free; payment applies only to a real matched customer request.
Object.assign(APP_HELP.ar, {
  register: REGISTRATION_STEPS.ar,
  payment: EXACT_FREE_REGISTRATION.ar,
  app: 'خدماتي تطبيق جزائري وعالمي للخدمات: حرفيون، حوانيت، حجز، ونظم وقت. التسجيل والظهور مجانيان، والزبائن مجانيون ١٠٠٪. ملف الحرفي يبان للزبائن فوراً، والذكاء الاصطناعي يخدم معاه. أول ما يلقى طلب زبون حقيقي مطابق نعلموه هنا.',
});
Object.assign(APP_HELP.fr, {
  register: REGISTRATION_STEPS.fr,
  payment: EXACT_FREE_REGISTRATION.fr,
  app: 'Khadamati est une application algérienne et mondiale de services : artisans, boutiques, réservation et organisation du temps. Les clients sont 100 % gratuits. L’inscription est gratuite ; l’artisan paie un petit montant une seule fois au premier accès si l’admin active le paiement. Avant paiement le profil reste masqué et l’IA désactivée ; après paiement il apparaît et l’IA s’active. Aucun paiement récurrent.',
});
Object.assign(APP_HELP.en, {
  register: REGISTRATION_STEPS.en,
  payment: EXACT_FREE_REGISTRATION.en,
  app: 'Khadamati is an Algerian and global services app: craftsmen, shops, booking and time organization. Registration and visibility are free, and customers are 100% free. The craftsman profile appears immediately and AI works with him. When a real matching customer request arrives, we notify him here.',
});
Object.assign(APP_HELP.es, {
  register: REGISTRATION_STEPS.es,
  payment: EXACT_FREE_REGISTRATION.es,
  app: 'Khadamati es una app argelina y mundial de servicios: profesionales, tiendas, reservas y organización del tiempo. Los clientes son 100 % gratis. El registro es gratis; el profesional paga un importe pequeño una sola vez al primer acceso si el admin activa el pago. Antes del pago el perfil queda oculto y la IA desactivada; después aparece y la IA funciona. Sin pagos recurrentes.',
});
Object.assign(APP_HELP.de, {
  register: REGISTRATION_STEPS.de,
  payment: EXACT_FREE_REGISTRATION.de,
  app: 'Khadamati ist eine algerische und globale Service-App: Handwerker, Läden, Buchung und Zeitplanung. Kunden sind 100 % kostenlos. Die Registrierung ist kostenlos; der Handwerker zahlt beim ersten Zugang einmalig einen kleinen Betrag, wenn der Admin die Zahlung aktiviert. Vorher bleibt das Profil verborgen und die KI aus; danach erscheint es und die KI arbeitet. Keine wiederkehrende Zahlung.',
});
Object.assign(APP_HELP.it, {
  register: REGISTRATION_STEPS.it,
  payment: EXACT_FREE_REGISTRATION.it,
  app: 'Khadamati è un’app algerina e globale di servizi: artigiani, negozi, prenotazioni e organizzazione del tempo. I clienti sono 100% gratuiti. La registrazione è gratuita; l’artigiano paga un piccolo importo una sola volta al primo accesso se l’admin attiva il pagamento. Prima del pagamento il profilo resta nascosto e l’IA è disattivata; dopo appare e l’IA funziona. Nessun pagamento ricorrente.',
});
Object.assign(APP_HELP.tr, {
  register: REGISTRATION_STEPS.tr,
  payment: EXACT_FREE_REGISTRATION.tr,
  app: 'Khadamati Cezayir ve dünya genelinde hizmet uygulamasıdır: ustalar, dükkânlar, rezervasyon ve zaman düzenleme. Müşteriler %100 ücretsizdir. Kayıt ücretsizdir; yönetici ödemeyi açarsa usta yalnızca ilk girişte bir kez küçük bir tutar öder. Ödemeden önce profil gizli ve yapay zekâ kapalıdır; ödemeden sonra profil görünür ve yapay zekâ çalışır. Tekrarlayan ödeme yoktur.',
});
Object.assign(APP_HELP.pt, {
  register: REGISTRATION_STEPS.pt,
  payment: EXACT_FREE_REGISTRATION.pt,
  app: 'Khadamati é um app argelino e global de serviços: profissionais, lojas, reservas e organização do tempo. Os clientes são 100% grátis. O registo é grátis; o profissional paga um valor pequeno uma única vez no primeiro acesso se o admin ativar o pagamento. Antes do pagamento o perfil fica oculto e a IA desativada; depois aparece e a IA funciona. Sem pagamentos recorrentes.',
});


// App description: free registration and immediate visibility; no entry payment.
Object.assign(APP_HELP.ar, { app: 'خدماتي تطبيق جزائري وعالمي للخدمات: حرفيون، حوانيت، حجز، ونظم وقت. التسجيل والظهور مجانيان، والزبائن مجانيون ١٠٠٪. ملف الحرفي يبان للزبائن فوراً، والذكاء الاصطناعي يخدم معاه. أول ما يلقى طلب زبون حقيقي مطابق نعلموه هنا.' });
Object.assign(APP_HELP.fr, { app: 'Khadamati est une application algérienne et mondiale de services : artisans, boutiques, réservation et organisation du temps. L’inscription et la visibilité sont gratuites, et les clients sont 100 % gratuits. Le profil de l’artisan apparaît immédiatement et l’IA fonctionne avec lui. Dès qu’une vraie demande client correspond, nous le prévenons ici.' });
Object.assign(APP_HELP.en, { app: 'Khadamati is an Algerian and global services app: craftsmen, shops, booking and time organization. Registration and visibility are free, and customers are 100% free. The craftsman profile appears immediately and AI works with him. When a real matching customer request arrives, we notify him here.' });
Object.assign(APP_HELP.es, { app: 'Khadamati es una app argelina y mundial de servicios: profesionales, tiendas, reservas y organización del tiempo. El registro y la visibilidad son gratis, y los clientes son 100 % gratis. El perfil del profesional aparece de inmediato y la IA funciona con él. Cuando llega una solicitud real de cliente compatible, le avisamos aquí.' });
Object.assign(APP_HELP.de, { app: 'Khadamati ist eine algerische und globale Service-App: Handwerker, Läden, Buchung und Zeitplanung. Registrierung und Sichtbarkeit sind kostenlos, Kunden sind 100 % kostenlos. Das Handwerkerprofil erscheint sofort und die KI arbeitet mit ihm. Sobald eine echte passende Kundenanfrage kommt, benachrichtigen wir ihn hier.' });
Object.assign(APP_HELP.it, { app: 'Khadamati è un’app algerina e globale di servizi: artigiani, negozi, prenotazioni e organizzazione del tempo. Registrazione e visibilità sono gratuite e i clienti sono 100% gratuiti. Il profilo dell’artigiano appare subito e l’IA funziona con lui. Quando arriva una richiesta reale di un cliente compatibile, lo avvisiamo qui.' });
Object.assign(APP_HELP.tr, { app: 'Khadamati Cezayir ve dünya genelinde hizmet uygulamasıdır: ustalar, dükkânlar, rezervasyon ve zaman düzenleme. Kayıt ve görünürlük ücretsizdir, müşteriler %100 ücretsizdir. Usta profili hemen görünür ve yapay zekâ onunla çalışır. Gerçek ve uygun bir müşteri talebi geldiğinde burada bildiririz.' });
Object.assign(APP_HELP.pt, { app: 'Khadamati é um app argelino e global de serviços: profissionais, lojas, reservas e organização do tempo. Registo e visibilidade são grátis, e os clientes são 100% grátis. O perfil do profissional aparece imediatamente e a IA funciona com ele. Quando chega um pedido real de cliente compatível, avisamos aqui.' });

function exactRegisterAnswer(language) {
  const key = String(language || 'ar').slice(0, 2);
  const steps = REGISTRATION_STEPS[key] || REGISTRATION_STEPS.en;
  return steps;
}
function answerAppQuestion(question, lang) {
  if (EXACT_REGISTER_RE.test(String(question || ''))) return exactRegisterAnswer(lang);

  const q = String(question || '');
  if (!q.trim()) return null;
  const help = appHelpFor(lang);
  const extra = SUPPORT_EXTRA[normalizeLanguage(lang, 'ar')] || SUPPORT_EXTRA.en;
  if (SUPPORT_GREETING_RE.test(q)) return supportGreetingReply(lang);
  const background = backgroundFor(q);
  if (background) return backgroundReply(lang, background);
  if (/(خلفية|خلفيات|background|fond|fondo|sfondo|hintergrund|fundo)/i.test(q)
    && /(أوقف|اوقف|وقف|كتم|stop|arrêter|arreter|parar|ferma|stoppen|durdur|mute)/i.test(q)) return help.background;
  if (SHOP_INTENT_RE.test(q)) return shopHelpFor(lang, q);
  if (SUPPORT_PRICE_RE.test(q) && /(تسجيل|سجّل|سجل|inscription|register|registration|inscri|kayıt|kayit)/i.test(q)) return help.payment;
  if (REGISTER_RE.test(q) && WORKER_RE.test(q)) return help.register;
  if (REGISTER_RE.test(q) && CUSTOMER_RE.test(q)) return help.registerCustomer || help.register;
  if (/(إلغاء|الغاء|نلغي|cancel|annuler|cancelar|annulla|stornieren|iptal)/i.test(q) && BOOKING_RE.test(q)) return help.cancel;
  if (BOOKING_RE.test(q)) return help.booking;
  if (SUPPORT_PRICE_RE.test(q)) return supportPriceReply(q, lang);
  if (PAYMENT_RE.test(q)) return help.payment;
  if (COUNTRY_RE.test(q) || mentionsCountry(q)) return extra.country;
  if (/(حسابي|account|profile|profil|perfil|konto|conta)/i.test(q)) return help.account || help.app;
  if (/(لغة|لغات|language|langue|idioma|lingua|sprache|dil)/i.test(q)
    && /(بدل|بدّل|غير|غيّر|change|changer|cambiar|wechsel|değiştir|degistir|trocar)/i.test(q)) return help.language;
  if (PERSONAL_RE.test(q) && !PERSONAL_APP_RE.test(q)) return positiveProblemReply(q, lang, false);
  if (SUPPORT_PROBLEM_RE.test(q)) return extra.problem;
  if (SUPPORT_LESSON_RE.test(q)) return extra.lesson;
  if (/(صوت|voice|voix|voz|voce|stimme|ses)/i.test(q)
    && /(أوقف|اوقف|وقف|كتم|stop|arrêter|arreter|parar|ferma|stoppen|durdur|mute|silenciar)/i.test(q)) return help.voice;
  if (CONTACT_RE.test(q)) return help.contact;
  if (TIME_RE.test(q)) return help.time;
  if (/(khadamati|خدماتي|تطبيق|app|application|what is khadamati|what does khadamati|واش هي خدماتي|ما هي خدماتي|شنو خدماتي)/i.test(q)) return help.app;
  if (/(نزيد|أزيد|اضيف|أضيف|زيد|add|ajouter|añadir|anadir|hinzufügen|hinzufugen|aggiungere|ekle)/i.test(q)
    && /(خدمة|خدمتي|ملف|بروفيل|service|profile|profil|perfil|dienst|servizio|hizmet)/i.test(q)) return help.register;
  if (SUPPORT_WORKER_RE.test(q)) return supportWorkerReply(q, lang);
  return null;
}
function backgroundFor(question) {
  const q = String(question || '');
  const wantsChange = /(بدل|بدّل|غير|غيّر|رجع|رجّع|change|changer|cambiar|cambia|wechsel|değiştir|degistir|trocar|restore|reset|original|أصلية|الاصلية|الأصلية)/i.test(q);
  const mentionsBackground = /(خلفية|خلفيات|background|fond|fondo|sfondo|hintergrund|fundo)/i.test(q);
  if (!wantsChange || !mentionsBackground) return null;
  const map = [
    ['original', /(الأصلية|الاصلية|original|origine|originale|ursprünglich|ursprunglich|orijinal)/i],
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
