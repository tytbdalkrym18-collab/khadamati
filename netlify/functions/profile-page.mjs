import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const KhAvatar = require("../../public/avatar-kit.js");

const DEFAULT_IMAGE = "/og-image-v27.png";

const escapeHtml = (value) => String(value == null ? "" : value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
}[char]));

const safeJson = (value) => JSON.stringify(value).replace(/</g, "\\u003c");

function absoluteImage(value, siteUrl) {
  const raw = String(value || "").trim();
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith("/")) return siteUrl + raw;
  return siteUrl + DEFAULT_IMAGE;
}

function shortText(value, max) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, Math.max(0, max - 1)).trim()}…` : text;
}

function priceLabel(worker) {
  const amount = Number(worker.priceDzd || 0);
  if (!Number.isFinite(amount) || amount <= 0) return "حسب الخدمة";
  try {
    return `${new Intl.NumberFormat("ar-DZ", { maximumFractionDigits: 0 }).format(amount)} د.ج`;
  } catch (_error) {
    return `${amount} د.ج`;
  }
}


const PAYLOAD_VERSION = 1;

export function encodeProfilePayload(type, data) {
  if (!data || !data.id) return "";
  const isWorker = type === "worker";
  const compact = isWorker
    ? {
        v: PAYLOAD_VERSION,
        id: String(data.id),
        n: shortText(data.name || "حرفي على خدماتي", 90),
        t: shortText(data.profession || data.category || "خدمات مهنية", 70),
        c: shortText(data.city || "الجزائر", 70),
        cc: String(data.countryCode || "DZ").toUpperCase().slice(0, 2),
        p: Number(data.priceDzd || 0),
        r: Number(data.rating || 5),
        vc: Number(data.reviewCount || 0),
        x: shortText(data.description || "", 180),
        i: /^\/(?!\/)/.test(String(data.photoUrl || "")) ? String(data.photoUrl).slice(0, 180) : "",
        ph: data.photoHidden === true ? 1 : 0,
        bp: (Array.isArray(data.beforePhotos) ? data.beforePhotos : []).filter((src) => /^\/(?!\/)/.test(String(src || ""))).slice(0, 4).map((src) => String(src).slice(0, 180)),
        ap: (Array.isArray(data.afterPhotos) ? data.afterPhotos : []).filter((src) => /^\/(?!\/)/.test(String(src || ""))).slice(0, 4).map((src) => String(src).slice(0, 180)),
        rv: (Array.isArray(data.reviews) ? data.reviews : []).slice(0, 4).map((r) => ({ n: shortText(r.customerName || "زبون", 40), s: Number(r.rating || 5), t: shortText(r.text || "", 120) })),
      }
    : {
        v: PAYLOAD_VERSION,
        id: String(data.id),
        n: shortText(data.name || "حانوت على خدماتي", 90),
        c: shortText(data.wilaya || data.city || "الجزائر", 70),
        cc: String(data.countryCode || "DZ").toUpperCase().slice(0, 2),
        pc: Number(data.productCount || 0),
        x: shortText(data.description || "", 180),
        i: /^\/(?!\/)/.test(String(data.logo || data.photoUrl || "")) ? String(data.logo || data.photoUrl).slice(0, 180) : "",
        bp: (Array.isArray(data.beforePhotos) ? data.beforePhotos : []).filter((src) => /^\/(?!\/)/.test(String(src || ""))).slice(0, 4).map((src) => String(src).slice(0, 180)),
        ap: (Array.isArray(data.afterPhotos) ? data.afterPhotos : []).filter((src) => /^\/(?!\/)/.test(String(src || ""))).slice(0, 4).map((src) => String(src).slice(0, 180)),
        pr: (Array.isArray(data.products) ? data.products : []).slice(0, 8).map((product) => ({ i: String(product.id || ""), n: shortText(product.name || "", 40), p: Number(product.price || 0), m: /^\/(?!\/)/.test(String(product.image || "")) ? String(product.image).slice(0, 160) : "" })),
        rv: (Array.isArray(data.reviews) ? data.reviews : []).slice(0, 4).map((r) => ({ n: shortText(r.customerName || "زبون", 40), s: Number(r.rating || 5), t: shortText(r.text || "", 120) })),
      };
  try {
    return Buffer.from(JSON.stringify(compact), "utf8").toString("base64url");
  } catch (_error) {
    return "";
  }
}

export function decodeProfilePayload(type, raw) {
  const value = String(raw || "").trim();
  if (!value || value.length > 4096) return null;
  try {
    const compact = JSON.parse(Buffer.from(value, "base64url").toString("utf8"));
    if (!compact || compact.v !== PAYLOAD_VERSION || !compact.n) return null;
    if (type === "worker") {
      return {
        id: String(compact.id || ""),
        name: compact.n,
        category: compact.t,
        profession: compact.t,
        city: compact.c,
        countryCode: compact.cc,
        priceDzd: compact.p,
        rating: compact.r,
        reviewCount: compact.vc,
        description: compact.x,
        photoUrl: compact.i,
        photoHidden: compact.ph === 1,
        beforePhotos: Array.isArray(compact.bp) ? compact.bp : [],
        afterPhotos: Array.isArray(compact.ap) ? compact.ap : [],
        reviews: Array.isArray(compact.rv) ? compact.rv.map((r) => ({ customerName: r.n, rating: r.s, text: r.t })) : [],
      };
    }
    return {
      id: String(compact.id || ""),
      name: compact.n,
      wilaya: compact.c,
      city: compact.c,
      countryCode: compact.cc,
      productCount: compact.pc,
      description: compact.x,
      logo: compact.i,
      products: Array.isArray(compact.pr) ? compact.pr.map((product) => ({ id: product.i, name: product.n, price: product.p, image: product.m })) : [],
      beforePhotos: Array.isArray(compact.bp) ? compact.bp : [],
      afterPhotos: Array.isArray(compact.ap) ? compact.ap : [],
      reviews: Array.isArray(compact.rv) ? compact.rv.map((r) => ({ customerName: r.n, rating: r.s, text: r.t })) : [],
    };
  } catch (_error) {
    return null;
  }
}

function pageShell({ title, description, canonical, image, robots, body, schema, version, imageMeta = true }) {
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="robots" content="${escapeHtml(robots)}">
  <link rel="canonical" href="${escapeHtml(canonical)}">
  <meta property="og:type" content="${schema && schema["@type"] === "Store" ? "business.business" : "profile"}">
  <meta property="og:site_name" content="خدماتي · Khadamati">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${escapeHtml(canonical)}">
  <meta property="og:image" content="${escapeHtml(image)}">
  <meta property="og:image:secure_url" content="${escapeHtml(image)}">
  ${imageMeta ? `<meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">` : ""}
  <meta property="og:image:alt" content="${escapeHtml(title)}">
  <meta property="og:locale" content="ar_DZ">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${escapeHtml(image)}">
  <meta name="theme-color" content="#FF6B00">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <link rel="stylesheet" href="/profile-share.css?v=${encodeURIComponent(version || "20261227pro47")}">
  ${schema ? `<script type="application/ld+json">${safeJson(schema)}</script>` : ""}
</head>
<body class="khp-page">
${body}
<script src="/share-kit.js?v=${encodeURIComponent(version || "20261227pro47")}" defer></script>
</body>
</html>`;
}

function sharePanel({ shareUrl, displayUrl, shareTitle, shareText }) {
  const wa = `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${shareUrl}`)}`;
  const fb = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
  return `<section class="khp-share" data-share-root data-share-url="${escapeHtml(shareUrl)}" data-share-title="${escapeHtml(shareTitle)}" data-share-text="${escapeHtml(shareText)}">
    <div class="khp-share-head">
      <div>
        <h2>شارك الملف ورمز QR</h2>
        <p>شارك الرابط مع صاحبك، أو خلّيه يمسح الرمز ويوصل مباشرة للملف.</p>
      </div>
    </div>
    <div class="khp-share-grid">
      <div class="khp-share-copy">
        <div class="khp-url-row">
          <div class="khp-url-text" dir="ltr" data-share-url-input data-share-display="${escapeHtml(displayUrl)}" aria-label="رابط مشاركة الملف">${escapeHtml(displayUrl)}</div>
          <button type="button" data-share-copy>نسخ</button>
        </div>
        <div class="khp-qr-actions"><button type="button" data-share-download>تحميل رمز QR</button></div>
        <div class="khp-share-buttons">
          <a class="is-wa" href="${escapeHtml(wa)}" target="_blank" rel="noopener" data-share-platform="whatsapp">واتساب</a>
          <a class="is-fb" href="${escapeHtml(fb)}" target="_blank" rel="noopener" data-share-platform="facebook">فيسبوك</a>
          <button type="button" data-share-native>مشاركة</button>
        </div>
        <p class="khp-status" data-share-status hidden></p>
      </div>
      <div class="khp-qr" data-share-qr aria-label="رمز QR لفتح الملف"></div>
    </div>
  </section>`;
}

function header() {
  return `<header class="khp-top">
    <a class="khp-brand" href="/" aria-label="خدماتي — الرئيسية">
      <img src="/icon-192.png" alt="خدماتي">
      <span><strong>خدماتي</strong><small>KHADAMATI</small></span>
    </a>
    <a class="khp-home" href="/">الرئيسية</a>
  </header>`;
}

function footer() {
  return `<footer class="khp-footer">
    <a href="/services">كل الحرفيين</a>
    <a href="/shops">الحوانيت</a>
    <a href="/privacy">الخصوصية</a>
    <a href="/terms">الشروط</a>
  </footer>`;
}

function missingPage(siteUrl, version) {
  const body = `<div class="khp-wrap">${header()}<main class="khp-card khp-missing">
    <div class="khp-avatar khp-avatar-fallback" aria-hidden="true">؟</div>
    <h1>الملف غير متاح</h1>
    <p>يمكن الملف تحذف أو الرابط قديم. تصفح الحرفيين والحوانيت المتاحين في خدماتي.</p>
    <div class="khp-actions" style="justify-content:center">
      <a class="khp-btn khp-btn-primary" href="/services">كل الحرفيين</a>
      <a class="khp-btn khp-btn-ghost" href="/shops">الحوانيت</a>
    </div>
  </main>${footer()}</div>`;
  return pageShell({
    title: "الملف غير متاح | خدماتي",
    description: "الملف المطلوب غير متاح على خدماتي. تصفح الحرفيين والحوانيت في الجزائر والعالم.",
    canonical: siteUrl + "/",
    image: siteUrl + DEFAULT_IMAGE,
    robots: "noindex, follow",
    body,
    schema: null,
    version,
  });
}

export function renderProfilePage({ type, data, siteUrl, version, fromPayload = false }) {
  if (!data) return missingPage(siteUrl, version);

  const isWorker = type === "worker";
  const id = String(data.id || "");
  const cleanUrl = `${siteUrl}/${isWorker ? "worker" : "shop"}/${encodeURIComponent(id)}`;
  const payload = encodeProfilePayload(type, data);
  const shareUrl = payload ? `${cleanUrl}?d=${payload}` : cleanUrl;
  const name = shortText(data.name || (isWorker ? "حرفي على خدماتي" : "حانوت على خدماتي"), 90);
  const trade = shortText(isWorker ? (data.profession || data.category || "خدمات مهنية") : (data.commerce || "حانوت"), 70);
  const city = shortText(data.city || data.wilaya || data.commune || "الجزائر", 70);
  const countryCode = String(data.countryCode || "DZ").toUpperCase();
  const description = shortText(
    data.description || (isWorker
      ? `${name} — ${trade} في ${city}. احجز عبر خدماتي وتواصل مع الحرفي مباشرة.`
      : `${name} — حانوت في ${city}. تصفح السلع وتواصل مع التاجر عبر خدماتي.`),
    155,
  );
  const fullDescription = String(data.description || "").trim();
  const hiddenPhoto = isWorker && (data.photoHidden === true || !data.photoUrl);
  const dataPhoto = /^data:image\//i.test(String(data.photoUrl || ""));
  const avatarSrc = hiddenPhoto ? KhAvatar.professionAvatar(trade) : (dataPhoto ? String(data.photoUrl) : absoluteImage(data.photoUrl || data.logo, siteUrl));
  const image = hiddenPhoto || dataPhoto ? siteUrl + DEFAULT_IMAGE : absoluteImage(data.photoUrl || data.logo, siteUrl);
  const title = `${name} | خدماتي`;
  const kicker = isWorker ? "ملف حرفي على خدماتي" : "حانوت على خدماتي";
  const facts = isWorker
    ? `<span class="khp-fact">المهنة: <strong>${escapeHtml(trade)}</strong></span>
       <span class="khp-fact">المدينة: ${escapeHtml(city)}</span>
       <span class="khp-fact">السعر: <strong>${escapeHtml(priceLabel(data))}</strong></span>
       <span class="khp-fact">التقييم: ${escapeHtml(Number(data.rating || 5).toFixed(1))} · ${escapeHtml(data.reviewCount || 0)} مراجعة</span>
       <span class="khp-fact">${data.openNow === false ? "مغلق الآن" : "مفتوح الآن"}${data.openFrom ? ` · ${escapeHtml(data.openFrom)} — ${escapeHtml(data.openTo || "")}` : ""}</span>
       ${data.trusted ? '<span class="khp-fact">موثوق ✓</span>' : ""}`
    : `<span class="khp-fact">المدينة: ${escapeHtml(city)}</span>
       <span class="khp-fact">السلع: ${escapeHtml(data.productCount || 0)}</span>
       <span class="khp-fact">الدولة: ${escapeHtml(countryCode)}</span>`;
  const actions = isWorker
    ? `<a class="khp-btn khp-btn-primary" href="/services?worker=${encodeURIComponent(id)}">احجز الآن في التطبيق ←</a>
       <a class="khp-btn khp-btn-ghost" href="/services">كل الحرفيين</a>`
    : `<a class="khp-btn khp-btn-primary" href="/shops/${encodeURIComponent(id)}">افتح الحانوت ←</a>
       <a class="khp-btn khp-btn-ghost" href="/shops">كل الحوانيت</a>`;
  const shareTitle = `${name} · خدماتي`;
  const shareText = isWorker
    ? `${name} — ${trade} في ${city}. شوف الملف واحجز عبر خدماتي.`
    : `${name} — ${trade} في ${city}. شوف الحانوت على خدماتي.`;

  const schema = isWorker
    ? {
        "@context": "https://schema.org",
        "@type": "Person",
        name,
        jobTitle: trade,
        description,
        image,
        url: cleanUrl,
        address: { "@type": "PostalAddress", addressLocality: city, addressCountry: countryCode },
        worksFor: { "@type": "Organization", name: "خدماتي", url: siteUrl + "/" },
      }
    : {
        "@context": "https://schema.org",
        "@type": "Store",
        name,
        description,
        image,
        url: cleanUrl,
        address: { "@type": "PostalAddress", addressLocality: city, addressCountry: countryCode },
        brand: { "@type": "Brand", name: "خدماتي" },
      };

  const body = `<div class="khp-wrap">${header()}<main class="khp-card">
    <section class="khp-hero">
      ${hiddenPhoto
        ? `<img class="khp-avatar khp-avatar-profession" src="${escapeHtml(avatarSrc)}" alt="${escapeHtml(trade)}" loading="eager">`
        : data.photoUrl || data.logo
        ? `<img class="khp-avatar" src="${escapeHtml(avatarSrc)}" alt="${escapeHtml(name)}" loading="eager">`
        : `<div class="khp-avatar khp-avatar-fallback" aria-hidden="true">${escapeHtml(name.slice(0, 1))}</div>`}
      <div class="khp-heading">
        <p class="khp-kicker">✓ ${escapeHtml(kicker)}</p>
        <h1 class="khp-title">${escapeHtml(name)}</h1>
        <p class="khp-sub">${escapeHtml(trade)} · ${escapeHtml(city)}</p>
      </div>
    </section>
    <div class="khp-facts">${facts}</div>
    ${fullDescription ? `<p class="khp-bio">${escapeHtml(fullDescription)}</p>` : ""}
    <div class="khp-actions">${actions}</div>
    ${!isWorker && Array.isArray(data.products) && data.products.length ? `<section class="khp-products"><h2>منتجات الحانوت</h2><div class="khp-product-grid">${data.products.slice(0, 12).map((product) => `<article class="khp-product"><div class="khp-product-media">${product.image ? `<img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" loading="lazy">` : `<span aria-hidden="true">🛍️</span>`}</div><strong>${escapeHtml(product.name || "سلعة")}</strong><span class="khp-product-price">${escapeHtml(priceLabel({ priceDzd: product.price }))}</span><a class="khp-btn khp-btn-ghost" href="/shops/${encodeURIComponent(id)}">اطلب الآن ←</a></article>`).join("")}</div></section>` : ""}
    ${(Array.isArray(data.beforePhotos) && data.beforePhotos.length) || (Array.isArray(data.afterPhotos) && data.afterPhotos.length) ? `<section class="khp-evidence"><h2>قبل وبعد العمل</h2><div class="khp-evidence-grid"><div><strong>قبل</strong><div class="khp-evidence-row">${(data.beforePhotos || []).slice(0, 6).map((src) => `<img src="${escapeHtml(src)}" alt="قبل العمل" loading="lazy">`).join("") || '<span>ما كاينش صور</span>'}</div></div><div><strong>بعد</strong><div class="khp-evidence-row">${(data.afterPhotos || []).slice(0, 6).map((src) => `<img src="${escapeHtml(src)}" alt="بعد العمل" loading="lazy">`).join("") || '<span>ما كاينش صور</span>'}</div></div></div></section>` : ""}
    ${Array.isArray(data.reviews) && data.reviews.length ? `<section class="khp-reviews"><h2>تقييمات الزبائن</h2>${data.reviews.slice(0, 8).map((review) => `<article class="khp-review"><strong>${escapeHtml(review.customerName || "زبون")} · ${"★★★★★".slice(0, Number(review.rating || 5))}</strong><p>${escapeHtml(review.text || "")}</p></article>`).join("")}</section>` : ""}
    ${sharePanel({ shareUrl, displayUrl: cleanUrl, shareTitle, shareText })}
    <p class="khp-note">رقم الهاتف لا يظهر في صفحة المشاركة. الحجز والتواصل يتمان داخل تطبيق خدماتي.</p>
  </main>${footer()}</div>`;

  return pageShell({
    title,
    description,
    canonical: cleanUrl,
    image,
    robots: fromPayload ? "noindex, follow" : "index, follow, max-image-preview:large",
    body,
    schema,
    version,
    imageMeta: image === siteUrl + DEFAULT_IMAGE,
  });
}

export function renderMissingProfile(siteUrl, version) {
  return missingPage(siteUrl, version);
}
