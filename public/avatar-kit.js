/* Profession avatars: a private, beautiful default picture for people who do
   not want to show their face. The same generator runs in the browser and in
   the serverless API so every public card shows the same avatar. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.KhAvatar = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var ICONS = {
    wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-2.5 2.5-2.5Z"/>',
    bolt: '<path d="M13 2 4.5 13.5H11l-1 8.5L19.5 10H13l0-8Z"/>',
    cross: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3Z"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5V5.5Z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20"/><path d="M8 7h8M8 11h6"/>',
    car: '<path d="M5 16h14l-1.5-5.5a2 2 0 0 0-2-1.5h-7a2 2 0 0 0-2 1.5L5 16Z"/><path d="M4 16h16v3H4z"/><circle cx="7.5" cy="19" r="1.5"/><circle cx="16.5" cy="19" r="1.5"/>',
    scissors: '<circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M8 7.5 20 18M8 16.5 20 6"/>',
    needle: '<path d="M20 4 8 16l-1.5 4.5L11 19 23 7l-3-3Z"/><path d="m6 18 2-2"/><path d="M15 7l2 2"/>',
    code: '<path d="m8 7-5 5 5 5M16 7l5 5-5 5M13 5l-2 14"/>',
    leaf: '<path d="M20 4C12 4 5 8 5 15c0 3 2 5 5 5 7 0 10-7 10-16Z"/><path d="M4 21c2-5 5-8 10-11"/>',
    hammer: '<path d="m14 3 7 7-3 3-7-7 3-3Z"/><path d="m11 10-8 8 3 3 8-8"/><path d="m4 4 3 3"/>',
    gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/>',
    snow: '<path d="M12 2v20M3.5 7l17 10M20.5 7l-17 10"/><path d="m9 4 3 3 3-3M9 20l3-3 3 3M4 10l4 1-1 4M20 10l-4 1 1 4"/>',
    roller: '<path d="M4 4h12v6H4z"/><path d="M16 7h4v4h-8"/><path d="M12 11v4h-2v6h4v-6h-2"/>',
    bricks: '<path d="M3 6h18v5H3zM3 13h8v5H3zM13 13h8v5h-8z"/>',
    chef: '<path d="M6 12a4 4 0 1 1 1.2-7.8A4.5 4.5 0 0 1 16 4a4 4 0 0 1 2 7.9V20H6v-8Z"/><path d="M6 16h12"/>',
    camera: '<path d="M4 7h4l2-2h4l2 2h4v12H4z"/><circle cx="12" cy="13" r="3.5"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    calculator: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M8 6h8M8 11h2M12 11h2M16 11h.1M8 15h2M12 15h2M16 15h.1M8 19h2M12 19h2M16 19h.1"/>',
    store: '<path d="M3 9 5 3h14l2 6"/><path d="M4 9h16v12H4z"/><path d="M9 21v-6h6v6"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'
  };

  var RULES = [
    [/سباك|plomb|plumb|canal|pipe|fuite/i, "wrench", "#0EA5E9", "#0369A1"],
    [/كهرب|électr|electr|electric/i, "bolt", "#F59E0B", "#B45309"],
    [/طبيب|دكتور|ممرض|صيدل|medical|doctor|santé|health|clinic/i, "cross", "#F43F5E", "#BE123C"],
    [/أستاذ|معلم|مدرّس|teacher|professeur|tutor|درس|تعليم/i, "book", "#6366F1", "#4338CA"],
    [/سائق|driver|chauffeur|توصيل|livr|نقل/i, "car", "#475569", "#1E293B"],
    [/حلاق|barber|coiffeur|coiff|تجميل/i, "scissors", "#EC4899", "#BE185D"],
    [/خياط|coutur|tailor|sew|نسيج/i, "needle", "#D946EF", "#A21CAF"],
    [/مبرمج|program|dev|web|software|مطور/i, "code", "#8B5CF6", "#6D28D9"],
    [/فلاح|agricult|farm|زراع|فلاحة/i, "leaf", "#22C55E", "#15803D"],
    [/نجار|menuisi|carpent|wood|خشب/i, "hammer", "#D97706", "#92400E"],
    [/ميكانيك|mécanic|mechanic|auto|سيارة|محرك/i, "gear", "#64748B", "#334155"],
    [/تكييف|clim|froid|frigo|hvac|تبريد/i, "snow", "#06B6D4", "#0E7490"],
    [/نقاش|peintre|paint|دهان/i, "roller", "#F97316", "#C2410C"],
    [/بناء|maçon|mason|brick|construction|بناية/i, "bricks", "#B45309", "#78350F"],
    [/طباخ|cuisin|chef|طعام|مطعم|حلويات|خباز/i, "chef", "#EA580C", "#9A3412"],
    [/مصور|photo|camera|تصوير/i, "camera", "#7C3AED", "#5B21B6"],
    [/مترجم|traduct|translat|لغة/i, "globe", "#14B8A6", "#0F766E"],
    [/محاسب|comptab|account|finance|مالي/i, "calculator", "#10B981", "#047857"],
    [/حانوت|تاجر|shop|store|commerce|بيع|سلعة/i, "store", "#F97316", "#C2410C"],
    [/زبون|client|customer|مشتري/i, "user", "#0F172A", "#334155"]
  ];

  function pick(profession) {
    var text = String(profession || "");
    for (var i = 0; i < RULES.length; i += 1) {
      if (RULES[i][0].test(text)) {
        return { icon: RULES[i][1], from: RULES[i][2], to: RULES[i][3] };
      }
    }
    return { icon: "user", from: "#FF7A18", to: "#C2410C" };
  }

  function svg(profession) {
    var chosen = pick(profession);
    var body = ICONS[chosen.icon] || ICONS.user;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="' + chosen.from + '"/><stop offset="1" stop-color="' + chosen.to + '"/>' +
      '</linearGradient></defs>' +
      '<rect width="240" height="240" rx="54" fill="url(#g)"/>' +
      '<circle cx="192" cy="46" r="66" fill="#fff" fill-opacity=".14"/>' +
      '<circle cx="38" cy="206" r="78" fill="#000" fill-opacity=".10"/>' +
      '<g fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" transform="translate(48 48) scale(6)">' + body + '</g>' +
      '</svg>';
  }

  function dataUri(profession) {
    return "data:image/svg+xml," + encodeURIComponent(svg(profession));
  }

  function iconName(profession) {
    return pick(profession).icon;
  }

  function isDefaultAvatar(value) {
    return /^data:image\/svg\+xml/i.test(String(value || ""));
  }

  function initials(name) {
    var text = String(name || "").trim();
    if (!text) return "خ";
    var parts = text.split(/\s+/).filter(Boolean);
    return (parts[0].charAt(0) + (parts.length > 1 ? parts[parts.length - 1].charAt(0) : "")).slice(0, 2);
  }

  return {
    dataUri: dataUri,
    professionAvatar: dataUri,
    iconName: iconName,
    isDefaultAvatar: isDefaultAvatar,
    initials: initials
  };
});
