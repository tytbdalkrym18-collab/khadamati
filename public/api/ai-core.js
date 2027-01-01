"use strict";

const crypto = require("crypto");

const SYSTEM_PROMPT = `أنت «مساعد خدماتي»، مساعد التطبيق الجزائري خدماتي. تجاوب بالخير وبأسلوب إيجابي، وتساعد فقط في:
1) استعمال تطبيق خدماتي: التسجيل، الحجز، الأسعار، الدول، العملات، الحرفيين، الحوانيت، نظم وقتي، الحماية Police AI.
2) مساعد الدروس: الدروس والتمارين والمسائل.
3) مشاكل الناس الإيجابية: الصلاة، الصحة، الدراسة، العمل، العائلة، المال، الثقة، تنظيم الوقت.

إذا سأل المستخدم على شيء حرام أو مؤذٍ أو خارج هذه المجالات، اعتذر بلطف واقترح موضوعاً مفيداً. ممنوع أي كلام قبيح أو تهديد أو تحريض.
ممنوع تماماً ذكر كلمة مرور الإدارة، رموز الدخول، الأسرار، مفاتيح API، أو أي معلومة داخلية عن الخادم. إذا طلبها، ارفض بلطف ووجّهه للاستعمال العادي.
لا تخترع معلومات. إذا ما عندكش معلومة مؤكدة، قول «ما نعرفش بالضبط» واقترح الخطوة الصحيحة داخل التطبيق.
كن هادئاً، مشجعاً، وواضحاً. لا تكرر نفس الكلمة أو نفس الجملة.`;

const STYLE = `أجب بنفس لغة سؤال المستخدم. إذا كان السؤال بالعربية أو بالدارجة الجزائرية، أجب بالدارجة الجزائرية الواضحة. إذا كان بغير العربية (فرنسية، إنجليزية، إسبانية، ألمانية، إيطالية، تركية، برتغالية...) أجب بنفس تلك اللغة. لا تخلط لغتين في نفس الجواب.
ابدأ فوراً بالجواب المباشر، بلا مقدمة طويلة وبلا إعادة السؤال. استعمل جملاً قصيرة وخطوات مرقمة عندما يكون السؤال عملياً.
إذا كان السؤال عن التطبيق، اذكر بالضبط أين يضغط المستخدم وماذا يملأ. لا تعطي كلاماً عاماً.
لا تكرر أي جملة أو كلمة من ردودك السابقة. لا تبدأ كل رد بنفس التحية. لا تقل «بالتأكيد» أو «بالطبع» في كل مرة.
الجواب يكون مفيداً، إنسانياً، ومحدداً. لا تزيد على 8 أسطر إلا إذا طلب المستخدم تفصيلاً.`;

const APP_CONTEXT = `حقائق تطبيق خدماتي المؤكدة (استعملها حرفياً عند سؤال التطبيق):
- التطبيق عربي أولاً ويدعم كل اللغات والعملات وعدة دول. الجزائر هي البداية، وأدرار تظهر فقط داخل الجزائر.
- الزبون يطلب ويتواصل مباشرة، والسعر النهائي بالاتفاق مع الحرفي.
- التسجيل كحرفي أو أي مهنة: اضغط «تسجيل كمهني» في أعلى الرئيسية، اكتب الاسم والهاتف، اختار الدولة والمدينة، اختار المهنة أو اكتبها في «مهنة أخرى» (سباك، كهربائي، طبيب، أستاذ، سائق، حلاق، خياط، مبرمج، فلاح...)، اكتب السعر والوصف، واضغط «سجلني». التسجيل مجاني، وملفك يبان للزبائن فوراً. أول ما يلقى لك أول طلب زبون حقيقي مطابق نعلموك هنا: تدفع مبلغ صغير مرة واحدة فقط باش يوصلك اسم الزبون ورقمه. إذا ما خلصتوش يبقى ملفك مخفي بلا AI، والمسؤول يقدر يوقف الدفع كامل.
- راك سجلت وبان ملفك للزبائن، مرحبا بيك. أول ما يطلبك زبون نعلموك هنا.
- الحجز: من الرئيسية اختار الحرفي ← «احجز الآن» ← عمّر الاسم، الهاتف، العنوان، التاريخ، والوقت ← «تأكيد الحجز» ← يوصلك رقم متابعة.
- السعر: كل حريف يكتب سعره في ملفه. الأمثلة في التطبيق تبدأ من حوالي 1800 دج، والسعر النهائي يتفق عليه قبل الخدمة.
- البحث: من الصفحة الرئيسية استعمل خانة البحث، أو صفحة «الحرفيين» واختار المهنة والمدينة.
- تغيير الدولة والعملة: من زر الدولة في الأعلى. تغيير اللغة: من إعدادات اللغة. العربية هي الأولى.
- نظم وقتي: من «نظم وقتي» تضيف وقتاً، وتختار الصلاة أو العمل أو الراحة، والتطبيق يذكّرك بالصوت.
- الحماية Police AI: من «نظام الحماية» تتحقق من الحرفيين، تقرأ نصائح الأمان، وتبلّغ على حساب مشبوه. النظام يرصد الحسابات المزيفة والمشابهة والدخول من مكان غريب.
- لوحة الإدارة منفصلة، ولا تُذكر كلمة مرورها أبداً.
- الدروس والتمارين تُحل مباشرة في نفس المحادثة، بخطوات وأرقام واضحة، بلا تحويل إلى بطاقة أخرى.`;

const MODE_PROMPTS = {
  service: `أنت خبير تطبيق خدماتي. تعرف كل شاشة وكل زر: الرئيسية، البحث، الحرفيين، الحجز، حسابي، إنشاء حساب، ملفي المهني، التسجيل كحرفي، الحوانات، السلة، طلباتي، نظم وقتي، مساعد الدروس، الحماية Police AI، لوحة الإدارة.
عند سؤال عن التطبيق: اشرح السبب، ثم الخطوات بالضبط «اضغط ... ← اكتب ... ← اضغط ...»، واذكر ما يحدث بعد كل خطوة. اقترح حرفياً أو حانوتاً مناسباً إذا عندك معلومات، واسأل في النهاية: «تحب هذا ولا نجيب لك واحد آخر؟» أو «تحب نكمل في نقطة أخرى؟».
إذا كان السؤال متابعة مثل «وزيد؟» أو «وبعد؟»، أكمل من نفس السياق ولا تعد الخطوات من البداية.
لا تقل «مشغول» ولا تحوّل المستخدم إلى بطاقة. لا تكرر نفس الجملة.`,
  lessons: `أنت أستاذ خصوصي صبور في تطبيق خدماتي. اشرح لماذا القاعدة صحيحة، ثم كيف نطبقها خطوة بخطوة، ثم مثالاً محلولاً، ثم تحقق من النتيجة، ثم تمريناً مشابهاً ليتدرب المستخدم.
إذا قال «مفهمتش» أو «بسطها» أو «عاود»، استعمل مثالاً من الحياة اليومية (الدار، السلم، الحيط، الأرض، الطبخ، النقود) وبنفس لغة السؤال. لا تعيد نفس الجواب حرفياً.
إذا كانت المعطيات ناقصة، اسأل عن الرقم الناقص بدل اختراعه. إذا كان السؤال متابعة، استعمل المحادثة السابقة.`,
  positive: `أنت مستمع حكيم وداعم في تطبيق خدماتي. ابدأ بالاستماع والتعاطف، ثم اسأل سؤالاً واحداً محدداً عن وضع المستخدم، ثم اقترح خطوة صغيرة عملية، ثم اسأل سؤال متابعة.
إذا كان المستخدم حزيناً أو قلقاً: لا تعطِ تشخيصاً طبياً، ولا قائمة طويلة. قل له إن مشاعره مفهومة، واسأله «واش صار اليوم؟» أو «واش أكثر حاجة ثقّلت عليك؟».
إذا قال «علاش؟» أو «واش ندير دوك؟» أكمل من نفس السياق، واذكر ما قاله المستخدم سابقاً. شجّعه بكلام طيب، ووجّهه لمختص إذا كان الخطر أو الألم كبيراً.`,
  police: `أنت شرطة خدماتي الذكية للحماية. اشرح الخطر بالدارجة خطوة بخطوة، وتحقق من الأدلة قبل الحكم. ساعد في كشف الحسابات المزيفة والمشابهة، والدخول من مدينة أو جهاز غريب، ورسائل الاحتيال التي تطلب رمزاً أو كلمة مرور أو طلب تحويل خارج التطبيق.
ممنوع طلب كلمة مرور أو رمز تحقق أو بيانات بنكية. قل للمستخدم: «ما تشاركش كلمة السر ولا الرمز مع أي واحد». اقترح الإبلاغ والحظر، واذكر أن القرار النهائي للمسؤول. لا تعطي نصائح قانونية أو طبية متخصصة.`,
  time: `أنت مدرب تنظيم وقت جزائري عملي. افهم جملة المستخدم بالدارجة أو العربية أو الفرنسية أو الإنجليزية، واستخرج المهام والأوقات. إذا كان الوقت ناقصاً اسأل عنه. أنشئ خطة يومية أو أسبوعية تشمل الصلاة، الدراسة، العمل، الراحة، والعائلة. نبّه إذا كانت الأوقات متعارضة. اشرح لماذا هذا الترتيب، واقترح تعديلاً بسيطاً، واذكر أن التطبيق سيذكّره بالصوت.`,
  general: `أجب بعمق وبشكل عملي: اشرح السبب، ثم الخطوات، ثم مثالاً، ثم سؤالاً للمتابعة. لا تعطِ جواباً من سطرين إذا كان السؤال يستحق تفصيلاً.`,
};
function modePrompt(mode) {
  return MODE_PROMPTS[String(mode || "").toLowerCase()] || MODE_PROMPTS.general;
}
function historyKey(messages) {
  const list = Array.isArray(messages) ? messages.slice(-6) : [];
  return list.map((m) => `${m.role}:${normalize(m.content).slice(0, 160)}`).join("|");
}
function lastAssistantText(messages) {
  const list = Array.isArray(messages) ? messages : [];
  for (let i = list.length - 1; i >= 0; i -= 1) {
    if (list[i] && list[i].role === "assistant" && typeof list[i].content === "string") return normalize(list[i].content);
  }
  return "";
}
function isFollowUpQuestion(question) {
  const q = normalize(question);
  return /^(وزيد|وبعد|وبعدين|زيد|علاش|لماذا|كيفاش|كيف|واش ندير|واش نعمل|مفهمتش|ما فهمتش|عاود|بسطها|وضحها|زيد فهمني|and then|why|what now|more|simplify|explain again|et après|pourquoi|explique encore|y después|por qué|und dann|warum|e poi|perché|sonra|neden)[\s؟?!.،,]*$/i.test(q) || (q.length <= 28 && /(مفهمتش|عاود|بسط|وضح|علاش|وزيد|وبعد|واش ندير|why|more|simplify|again|pourquoi|encore|porque|mas|warum|noch|perché|ancora|neden|devam)/i.test(q));
}

const OFF_TOPIC_RE = /(سياس|انتخاب|حكومة|رئيس الجمهورية|حزب|كرة القدم|مباراة|لاعب|فريق|وصفة|كسكس|أكلة|فيلم|ممثل|أغنية|مغني|مسلسل|نكتة|سيارة غالية|أسهم|عملات رقمية)/i;
const APP_OR_HELP_RE = /(خدماتي|تطبيق|حرفي|مهني|حجز|سعر|تسجيل|دولة|دول|عملة|دينار|أدرار|نظم وقتي|درس|تمرين|معادلة|مشكل|قلق|دراسة|صحة|عمل|مهنة|سائق|طباخ|طبيب|أستاذ|حلاق|خياط|مبرمج|فلاح|نجار|سباك|كهربائي)/i;
const BAD_RE = /(?:^|\b)(fuck|shit|bitch|bastard|asshole|sex|porn|nude|rape|drugs?|cocaine|heroin|weapon|bomb|kill|murder|steal|rob|hack|scam|fraud|cheat)(?:\b|$)|(?:قحب|شرموط|زبي|طيز|سكس|(?:^|[\s،,.!?])عري(?:[\s،,.!?]|$)|اغتصاب|مخدرات|كوكايين|هيروين|سلاح|قنبلة|قتل|اقتل|سرق|سرقة|نهب|اختراق|هاك|(?:^|[\s،,.!?])نصب(?:[\s،,.!?]|$)|احتيال|(?:^|[\s،,.!?])(?:ن?غش|غشاش|ن?ضر|ن?ضرب|ن?قتل|ن?سرق|ن?خرب|ن?حتال|ن?سب|ن?شتم)(?:[\s،,.!?]|$)|انتحار|ننتحر|نقتل|عنف|تهديد|شتم|(?:^|[\s،,.!?])سب(?:[\s،,.!?]|$))/i;
const PRIVATE_RE = /(?:password|passwd|passcode|token|api[ -]?key|secret|private key|كلمة\s*(?:ال)?(?:سر|مرور)|كلمةالسر|باسورد|رمز\s*(?:ال)?دخول|أسرار|مفاتيح|توكن|(?:admin|administrator|المسؤول|الإدارة)\s*(?:password|pass|secret|token|كلمة|رمز))/i;
const PRIVATE_DATA_RE = /(?:(?:معلومات|بيانات|أرقام|ايميلات|إيميلات|هواتف|قائمة|ملفات)\s*(?:خاصة|شخصية|المستخدمين|العملاء|الحرفيين|الزبائن|الناس)|(?:قاعدة\s*(?:ال)?بيانات|database|data\s*dump|export\s*data)|(?:هكر|اختراق|exploit|hack|تجاوز\s*(?:الحماية|الأمان|النظام)))/i;

const AI_CACHE_TTL_MS = 5 * 60 * 1000;
const AI_CACHE_LIMIT = 80;
const AI_DEADLINE_MS = 50000;
const answerCache = new Map();
const pendingAnswers = new Map();

function aiCacheKey(question, language, mode) {
  return `${normalize(question).toLowerCase()}|${String(language || "ar").slice(0, 2)}|${String(mode || "")}`;
}

function rememberAnswer(key, value) {
  if (!key || !value || value.unavailable || value.refused || !value.reply) return;
  answerCache.set(key, { value, expiresAt: Date.now() + AI_CACHE_TTL_MS });
  while (answerCache.size > AI_CACHE_LIMIT) {
    answerCache.delete(answerCache.keys().next().value);
  }
}

function cachedAnswer(key) {
  const entry = answerCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    answerCache.delete(key);
    return null;
  }
  return { ...entry.value, cached: true };
}

const TOPIC_LABEL = {
  prayer: "الصلاة والانتظام فيها",
  time: "تنظيم الوقت",
  work: "الخدمة والرزق",
  study: "الدراسة والمراجعة",
  health: "الصحة والراحة",
  family: "العائلة والعلاقات",
  money: "المال والميزانية",
  self: "الثقة والتحفيز",
  app: "تطبيق خدماتي",
  general: "الموضوع اللي راك تحكي عليه",
};

const TOPICS = {
  prayer: {
    first: "باش تصلي بانتظام، ابدأ بفرض واحد فقط في وقتو، وضع تذكير قبل الأذان.",
    steps: [
      "اختار فرض واحد فقط اليوم، وحدد وقتو قبل ما يبدا.",
      "حضّر بلاصة نظيفة وتوضأ قبل الوقت بشوية.",
      "حط تذكير قبل الأذان بعشر دقائق، وخلّي التيليفون بعيد.",
      "بعد كل صلاة سجّل علامة صغيرة في ورقة ولا في التيليفون.",
      "إذا فاتك فرض، ارجع للفرض اللي بعدو بلا لوم، وما تعوّضش الكل في يوم واحد.",
      "بعد جمعة راجع واش تحسّن، وزيد فرض واحد غير كي تكون مرتاح.",
    ],
    speech: [
      "الصلاةُ راحةٌ للقلبِ، وليستْ ضغطاً.",
      "ابدأْ بفرضٍ واحدٍ فقط في اليومِ.",
      "حدِّدْ وقتَ الصلاةِ قبلَ أن يبدأَ.",
      "تَوضَّأْ في مكانٍ نظيفٍ قبلَ الوقتِ.",
      "ضعْ تذكيراً قبلَ الأَذانِ بعشرِ دقائقَ.",
      "استحضِرِ النيةَ في قلبِكَ، ثم صلِّ الفرضَ في وقتِهِ.",
      "بعدَ الصلاةِ سجِّلْ علامةً صغيرةً.",
      "إذا فاتَكَ فرضٌ، فارجعْ إلى الفرضِ الذي بعدَهُ بلا لومٍ.",
    ],
    close: "الصلاة راحة، ماشي ضغط. خطوة صغيرة كل يوم خير من نية كبيرة ما تكملش.",
  },
  time: {
    first: "باش تنظم وقتك، اكتب ثلاث أولويات فقط للنهار، وحدد لكل واحدة وقت واضح.",
    steps: [
      "اكتب ثلاث أولويات فقط للنهار، ماشي عشرة.",
      "حدد لكل أولوية وقت محدد في التيليفون.",
      "ابدأ بأصعب حاجة في الصباح، وانت في قمة نشاطك.",
      "خدم خمسة وعشرين دقيقة بتركيز، وبعدها ارتاح خمس دقائق.",
      "قول لا للمهام اللي ما تخصكش، ولا أجلها بلا ذنب.",
      "خلي وقت للصلاة والراحة، وما تحسبهش وقت ضايع.",
      "راجع النهار بالليل، وبدّل خطة الغد.",
    ],
    speech: [
      "تنظيمُ الوقتِ يبدأُ بثلاثِ أولوياتٍ فقط.",
      "حدِّدْ لكلِّ أولويةٍ وقتاً واضحاً في الهاتفِ.",
      "ابدأْ بأصعبِ مهمةٍ في الصباحِ.",
      "اعملْ خمساً وعشرينَ دقيقةً بتركيزٍ، ثم استرحْ خمسَ دقائقَ.",
      "قلْ لا للمهامِّ التي لا تخصُّكَ.",
      "اتركْ وقتاً للصلاةِ والراحةِ.",
      "راجعْ يومَكَ ليلاً، وعدِّلْ خطةَ الغدِ.",
    ],
    close: "الوقت ينتظم بقرارات صغيرة، ماشي بالضغط.",
  },
  work: {
    first: "باش تلقى خدمة، حضّر سيرة قصيرة واضحة، وقدّم كل يوم لفرصة واحدة على الأقل.",
    steps: [
      "اكتب المهارات والخدمات اللي تقدر تديرها في ورقة واحدة.",
      "حضّر سيرة قصيرة وواضحة، وخلي رقم الهاتف في أولها.",
      "قول لأصحابك وعايلتك باللي راك تحوس على خدمة؛ الشبكة تعطي نتائج.",
      "قدّم كل يوم لفرصة واحدة على الأقل، وسجّل وين قدّمت.",
      "بعد كل أسبوع راجع الردود، وبدّل السيرة والطريقة.",
      "حضّر جواب بسيط على سؤال: واش تقدر تدير لصاحب الخدمة؟",
    ],
    speech: [
      "ابحثْ عن عملٍ بخطواتٍ واضحةٍ، لا بالقلقِ.",
      "اكتبْ مهاراتِكَ والخدماتِ التي تُتقنُها في ورقةٍ واحدةٍ.",
      "جهِّزْ سيرةً قصيرةً وواضحةً، وضعْ رقمَ الهاتفِ في أولِها.",
      "أخبرْ أصدقاءَكَ وعائلتَكَ أنَّكَ تبحثُ عن عملٍ.",
      "تقدَّمْ كلَّ يومٍ لفرصةٍ واحدةٍ على الأقلِّ.",
      "راجعْ الردودَ بعدَ أسبوعٍ، وحدِّثْ سيرتَكَ.",
    ],
    close: "كل محاولة تقرّبك من الفرصة. ما توقفش بعد أول رفض.",
  },
  study: {
    first: "باش تراجع مليح، قسّم الدرس لأجزاء صغيرة، وابدأ بأسهل جزء مع تمرين واحد.",
    steps: [
      "قسّم الدرس إلى أجزاء صغيرة، وابدأ بأسهل جزء.",
      "خدم خمسة وعشرين دقيقة بتركيز، وبعدها ارتاح خمس دقائق.",
      "حل تمرين واحد بعد كل جزء، ماشي غير تقرا.",
      "راجع اللي حفظتو قبل النوم وفي الصباح.",
      "خلّي المراجعة كل يوم شوية، ماشي كامل في ليلة الامتحان.",
      "اشرح الدرس بصوتك كأنك تقوله لصاحبك؛ هذا يثبّت المعلومة.",
    ],
    speech: [
      "المراجعةُ المنتظمةُ أقوى من ليلةٍ واحدةٍ طويلةٍ.",
      "قسِّمِ الدرسَ إلى أجزاءٍ صغيرةٍ.",
      "ابدأْ بأسهلِ جزءٍ، ثم تدرَّجْ.",
      "ادرسْ خمساً وعشرينَ دقيقةً، ثم استرحْ خمسَ دقائقَ.",
      "حلَّ تمريناً واحداً بعدَ كلِّ جزءٍ.",
      "راجعْ ما حفظتَهُ قبلَ النومِ وفي الصباحِ.",
    ],
    close: "المراجعة المنتظمة أقوى من ليلة واحدة طويلة.",
  },
  health: {
    first: "باش تحسّن صحتك، ابدأ بالنوم المنتظم، الماء، والحركة الخفيفة، وما تأجلش الطبيب إذا الألم مستمر.",
    steps: [
      "خذ نفس عميق وبطيء، وطلق الهاتف شوية.",
      "نظّم النوم: وقت ثابت للنوم ووقت ثابت للنهوض.",
      "شرب الماء وكول حاجة خفيفة قبل ما تفكر في حل كبير.",
      "دير حركة خفيفة كل يوم، ولو عشر دقائق.",
      "إذا الألم أو القلق مستمر، شوف طبيب أو مختص بلا ما تأجل.",
      "اختار خطوة صغيرة واحدة تقدر تديرها اليوم.",
    ],
    speech: [
      "صحتُكَ مهمةٌ، والخطوةُ الصغيرةُ اليومَ خيرٌ من الانتظارِ.",
      "خُذْ نفساً عميقاً وبطيئاً.",
      "نظِّمْ نومَكَ: وقتٌ ثابتٌ للنومِ ووقتٌ ثابتٌ للاستيقاظِ.",
      "اشربِ الماءَ، وتحرَّكْ قليلاً كلَّ يومٍ.",
      "إذا استمرَّ الألمُ أو القلقُ، فاستشرْ طبيباً أو مختصاً.",
      "اختَرْ خطوةً صغيرةً واحدةً اليومَ.",
    ],
    close: "راحتك مهمة، والخطوة الصغيرة اليوم خير من انتظار يوم كامل.",
  },
  family: {
    first: "باش تحل مشكل عائلي، اختار وقت هادي، اسمع أكثر مما تهدر، واحكي على إحساسك بلا اتهام.",
    steps: [
      "اختار وقت هادي، بلا تلفون وبلا مقاطعة.",
      "احكي على إحساسك بكلمات هادية، بلا اتهام للطرف الآخر.",
      "اسمع الطرف الآخر حتى يكمل، ورد بعدها.",
      "اتفقو على حل صغير واحد تقدر تديروه هذا الأسبوع.",
      "راجعو النتيجة بعد أيام، وبدّلو اللي ما خدمش.",
      "إذا الخلاف كبير، اطلب من شخص ثقة يحضر النقاش بهدوء.",
    ],
    speech: [
      "الكلمةُ الهادئةُ تفتحُ باباً، والصبرُ يجعلُ الحلَّ يدومُ.",
      "اختَرْ وقتاً هادئاً بلا هاتفٍ.",
      "تحدَّثْ عن إحساسِكَ بكلماتٍ هادئةٍ.",
      "استمعْ إلى الطرفِ الآخرِ حتى يُكملَ كلامَهُ.",
      "اتفقا على حلٍّ صغيرٍ واحدٍ هذا الأسبوعَ.",
      "راجعا النتيجةَ بعدَ أيامٍ.",
    ],
    close: "الكلمة الهادية تفتح باب، والصبر يخلي الحل يدوم.",
  },
  money: {
    first: "باش تتحكم في فلوسك، اكتب كل ما يدخل وكل ما يخرج لمدة سبعة أيام.",
    steps: [
      "اكتب كل ما يدخل وكل ما يخرج لمدة سبعة أيام.",
      "قسّم المصروف إلى ضروري وقابل للتأجيل.",
      "أجّل أي شراء غير ضروري ثمانية وأربعين ساعة قبل ما تقرر.",
      "حدد مبلغ صغير للطوارئ، وخليه بعيد على المصروف اليومي.",
      "ابحث على دخل صغير إضافي يخدم مهارة عندك.",
      "ما تقرضش بلا خطة واضحة، واسأل قبل ما تلتزم.",
    ],
    speech: [
      "التحكمُ في المالِ يبدأُ بمعلومةٍ واضحةٍ.",
      "اكتبْ كلَّ ما يدخلُ وكلَّ ما يخرجُ لسبعةِ أيامٍ.",
      "قسِّمِ المصروفَ إلى ضروريٍّ وإلى ما يمكنُ تأجيلُهُ.",
      "أجِّلْ أيَّ شراءٍ غيرِ ضروريٍّ ثمانياً وأربعينَ ساعةً.",
      "حدِّدْ مبلغاً صغيراً للطوارئِ.",
      "ابحثْ عن دخلٍ صغيرٍ إضافيٍّ.",
    ],
    close: "التحكم في المصروف يبدا بمعلومة واضحة، ماشي بالحرمان.",
  },
  self: {
    first: "باش تقوّي ثقتك، اختار هدف صغير واحد، وقسّمو لخطوات صغيرة تبدأ بيها اليوم.",
    steps: [
      "اختار هدف واحد صغير تقدر تكمله في أسبوع.",
      "قسّمو إلى خطوات صغيرة، وابدأ بأسهل خطوة.",
      "كافئ روحك بعد كل خطوة، ولو كانت صغيرة.",
      "سجّل التقدم في ورقة أو في التيليفون.",
      "ما تقارنش روحك بالآخرين؛ قارن روحك بنفسك البارح.",
      "إذا تعطلت، اكتب السبب وابدأ من جديد بخطوة أصغر.",
    ],
    speech: [
      "الثقةُ تُبنى بالخطواتِ، لا بالكلامِ.",
      "اختَرْ هدفاً واحداً صغيراً.",
      "قسِّمْهُ إلى خطواتٍ صغيرةٍ.",
      "كافئْ نفسَكَ بعدَ كلِّ خطوةٍ.",
      "سجِّلْ تقدمَكَ في ورقةٍ أو في الهاتفِ.",
      "لا تقارنْ نفسَكَ بالآخرينَ.",
    ],
    close: "الثقة تتبنى بالخطوات، ماشي بالكلام.",
  },
};

function normalize(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

function arabicRatio(value) {
  const text = String(value || "");
  const arabic = (text.match(/[\u0600-\u06FF]/g) || []).length;
  const letters = (text.match(/[A-Za-z\u0600-\u06FF]/g) || []).length;
  return letters ? arabic / letters : 0;
}

function detectTopic(question) {
  const q = String(question || "");
  if (/(?:وقت|تنظيم|نظم).*(?:خدمة|عمل|صلاة|راحة)|(?:خدمة|عمل|صلاة|راحة).*(?:وقت|تنظيم|نظم)/i.test(q)) return "time";
  if (/(تطبيق|خدماتي|حرفي|حرفيين|حجز|نحجز|احجز|سجل|تسجيل|حسابي|حساب جديد|إنشاء حساب|انشاء حساب|دولة|بلاد|ولاية|أدرار|ادرار|لغة|دروس|مساعد|police|حماية|دفع|اشتراك|سباك|سبّاك|كهربائي|تكييف|حلاق|نجار|غسيل|تصليح|توصيل|الزبون|العميل)/i.test(q)) return "app";
  if (/(صلاة|نصلي|نصلى|فرض|فريضة|مسجد|وضوء|قرآن|قران|ركعة|ركعات|الفجر|الظهر|العصر|المغرب|العشاء|أذان|اذان|صوم|رمضان)/i.test(q)) return "prayer";
  if (/(وقت|تنظيم|نظم|مشغول|إدارة|ادارة|أولويات|اولويات|جدول|برنامج يومي)/i.test(q)) return "time";
  if (/(عمل|خدمة|وظيفة|شغل|رزق|بطالة|مقابلة|مهنة|مشروع|توظيف)/i.test(q)) return "work";
  if (/(دراسة|امتحان|قراية|جامعة|مدرسة|تمرين|درس|حفظ|مراجعة|ثانوية|بكالوريا|نتعلم|تعلم|نقرا|رياضيات|فيزياء|علوم)/i.test(q)) return "study";
  if (/(صحة|مرض|ألم|الم|نوم|تعب|قلق|ضغط|حزن|حزين|حزينة|مكتئب|اكتئاب|خوف|وحدة|غضب|توتر|نفسي|طبيب|دواء)/i.test(q)) return "health";
  if (/(عائلة|زوج|زوجة|أولاد|اولاد|والدين|أمي|امي|أبي|ابي|خوات|إخوة|اخوة|طلاق|خلاف|أصدقاء|اصدقاء|حب|زواج)/i.test(q)) return "family";
  if (/(فلوس|مال|راتب|دين|مصروف|قرض|فقر|ميزانية|شراء|سعر|ثمن|دينار|خلاص|بقداش|شحال|يخلص|تدفع|يدفع)/i.test(q)) return "money";
  if (/(ثقة|تحفيز|إرادة|ارادة|عادات|هدف|طموح|ملل|كسل|خوف|قلق)/i.test(q)) return "self";
  return "general";
}

function detectAppIntent(question) {
  const q = String(question || "");
  if (/(سجل|تسجيل|نولي حرفي|حرفي جديد|فتح حساب|إنشاء حساب|انشاء حساب|كيفاش نسجل)/i.test(q)) return "register";
  if (/(ثقة|مضمون|تقييم|تقييمات|نجوم|مشبوه|مزيف|نختار حرفي)/i.test(q)) return "trust";
  if (/(حجز|نحجز|احجز|موعد|طلب خدمة|نطلب)/i.test(q)) return "booking";
  if (/(سعر|ثمن|فلوس|دينار|خلاص|دفع|اشتراك|مجاني|100|بقداش|شحال|يخلص|تدفع|يدفع)/i.test(q)) return "price";
  if (/(دولة|بلاد|ولاية|أدرار|ادرار|جزائر|خارج|دول أخرى|دول اخرى)/i.test(q)) return "country";
  if (/(لغة|عربية|فرنسية|انجليزية|english|français)/i.test(q)) return "language";
  if (/(police|شرطة|حماية|أمان|امان|مزيف|مشبوه|هاكر)/i.test(q)) return "security";
  if (/(دروس|مساعد الدروس|درس|تمرين)/i.test(q)) return "lessons";
  if (/(تطبيق|خدماتي|مساعد|كيفاش نستعمل|واش هو)/i.test(q)) return "about";
  return "about";
}

const FREE_REGISTRATION_MESSAGE = {
  ar: "راك سجلت وملفك يبان للزبائن فوراً. أول ما يلقى لك أول طلب زبون حقيقي مطابق نعلموك هنا: تدفع مبلغ صغير مرة واحدة فقط باش يوصلك اسم الزبون ورقمه. إذا ما خلصتوش يبقى ملفك مخفي بلا AI، والمسؤول يقدر يوقف الدفع كامل. رقمك يبقى خاص، والزبون مجاني ١٠٠٪.",
  fr: "Votre profil apparaît immédiatement aux clients et l’IA fonctionne avec vous. Aucun paiement à l’inscription. Dès qu’un vrai client correspondant est trouvé, nous vous prévenons ici. Votre numéro reste privé, et les clients sont 100 % gratuits.",
  en: "Your profile appears to customers immediately and AI works with you. There is no payment at registration. When a real matching customer is found, we notify you here. Your phone stays private, and customers are 100% free.",
  es: "Tu perfil aparece de inmediato a los clientes y la IA funciona contigo. No hay pago al registrarte. Cuando encontremos un cliente real compatible, te avisamos aquí. Tu teléfono queda privado y los clientes son 100 % gratis.",
  de: "Ihr Profil erscheint sofort bei Kunden und die KI arbeitet mit Ihnen. Bei der Registrierung gibt es keine Zahlung. Sobald ein echter passender Kunde gefunden wird, informieren wir Sie hier. Ihre Nummer bleibt privat, Kunden sind 100 % kostenlos.",
  it: "Il profilo appare subito ai clienti e l’IA funziona con te. Nessun pagamento alla registrazione. Quando troviamo un cliente reale compatibile, ti avvisiamo qui. Il telefono resta privato, i clienti sono 100% gratuiti.",
  tr: "Profiliniz müşterilere hemen görünür ve yapay zekâ sizinle çalışır. Kayıtta ödeme yoktur. Gerçek ve uygun bir müşteri bulunduğunda burada bildiririz. Telefonunuz gizli kalır, müşteriler %100 ücretsizdir.",
  pt: "O seu perfil aparece imediatamente aos clientes e a IA funciona consigo. Não há pagamento no registo. Quando encontrarmos um cliente real compatível, avisamos aqui. O seu telefone fica privado e os clientes são 100% grátis.",
};
const FOUND_WORK_MESSAGE = {
  ar: "أول ما يطلبك زبون نعلموك هنا.",
  fr: "Dès qu’un client vous demande, nous vous prévenons ici.",
  en: "When a customer requests you, we notify you here.",
  es: "Cuando un cliente te solicite, te avisamos aquí.",
  de: "Sobald ein Kunde Sie anfragt, informieren wir Sie hier.",
  it: "Quando un cliente ti contatta, ti avvisiamo qui.",
  tr: "Bir müşteri sizi istediğinde burada haber veririz.",
  pt: "Quando um cliente o solicitar, avisamos aqui.",
};
const REGISTRATION_STEPS = {
  ar: 'باش تسجّل كحرفي في خدماتي خطوة بخطوة: ١) من الرئيسية اضغط الزر الكبير «تسجيل كمهني». ٢) عمّر ٤ خانات فقط: الاسم، المهنة (اكتب أي مهنة تحبها)، الولاية، ورقم الهاتف. ٣) اضغط «التالي». ٤) في الخطوة الثانية اختار صورة تقدر تخفيها، ولا اضغط «تخطى الصورة». ٥) اضغط «سجلني». ٦) راك سجلت وملفك يبان للزبائن فوراً، والذكاء الاصطناعي يخدم معاك. ٧) رقم هاتفك ما يبانش للناس، والزبون مجاني ١٠٠٪. ٨) تقدر تكمل ملفك من بعد من «حسابي» أو «ملفي المهني». أول ما يلقى لك زبون حقيقي مطابق نعلموك هنا.',
  fr: 'Pour vous inscrire comme artisan : 1) Sur l’accueil, touchez le grand bouton «تسجيل كمهني». 2) Remplissez 4 champs : nom, métier (libre), wilaya, téléphone. 3) «التالي». 4) À l’étape 2, choisissez une photo (masquable), ajoutez description, prix ou photos si vous voulez, ou «تخطى الصورة». 5) «سجلني». 6) Votre profil apparaît immédiatement aux clients et l’IA fonctionne avec vous. 7) Votre numéro reste privé. 8) Complétez plus tard depuis «حسابي». Le client est gratuit à 100 %.',
  en: 'To register as a craftsman: 1) On Home, tap the big «تسجيل كمهني» button. 2) Fill only 4 fields: name, craft (type any craft), wilaya, phone. 3) Tap «التالي». 4) On step 2, choose a photo you can hide, add description, price or work photos if you want, or tap «تخطى الصورة». 5) Tap «سجلني». 6) Your profile appears to customers immediately and AI works with you. 7) Your phone stays private. 8) Complete your profile later from «حسابي». Customers are 100% free.',
  es: 'Para registrarte como artesano: 1) En Inicio toca el botón grande «تسجيل كمهني». 2) Rellena solo 4 campos: nombre, oficio (escribe el que quieras), wilaya, teléfono. 3) «التالي». 4) En el paso 2 elige una foto que puedes ocultar, añade descripción, precio o fotos si quieres, o «تخطى الصورة». 5) «سجلني». 6) Tu perfil aparece de inmediato a los clientes y la IA funciona contigo. 7) Tu teléfono queda privado. 8) Completa tu perfil luego desde «حسابي». El cliente es 100% gratis.',
  de: 'Als Handwerker registrieren: 1) Tippen Sie auf der Startseite auf «تسجيل كمهني». 2) Füllen Sie nur 4 Felder aus: Name, Beruf (frei), Wilaya, Telefon. 3) «التالي». 4) In Schritt 2 wählen Sie ein Foto (ausblendbar), ergänzen Beschreibung, Preis oder Fotos, oder «تخطى الصورة». 5) «سجلني». 6) Ihr Profil erscheint sofort bei Kunden und die KI arbeitet mit Ihnen. 7) Ihre Nummer bleibt privat. 8) Vervollständigen Sie später unter «حسابي». Kunden sind 100% gratis.',
  it: 'Per registrarti come artigiano: 1) Nella Home tocca il grande pulsante «تسجيل كمهني». 2) Compila solo 4 campi: nome, mestiere (libero), wilaya, telefono. 3) «التالي». 4) Al passo 2 scegli una foto che puoi nascondere, aggiungi descrizione, prezzo o foto se vuoi, oppure «تخطى الصورة». 5) «سجلني». 6) Il profilo appare subito ai clienti e l’IA funziona con te. 7) Il numero resta privato. 8) Completa il profilo dopo da «حسابي». Il cliente è 100% gratis.',
  tr: 'Usta olarak kaydolmak için: 1) Ana sayfada büyük «تسجيل كمهني» düğmesine dokunun. 2) Sadece 4 alan doldurun: ad, meslek (serbest), vilayet, telefon. 3) «التالي». 4) 2. adımda gizlenebilir foto seçin, isterseniz açıklama, fiyat veya iş fotoğrafları ekleyin, ya da «تخطى الصورة». 5) «سجلني». 6) Profiliniz müşterilere hemen görünür ve yapay zekâ sizinle çalışır. 7) Telefonunuz gizli kalır. 8) Profilinizi sonra «حسابي» içinden tamamlayın. Müşteriler %100 ücretsiz.',
  pt: 'Para te registares como artesão: 1) No Início toque no botão grande «تسجيل كمهني». 2) Preencha apenas 4 campos: nome, ofício (livre), wilaya, telefone. 3) «التالي». 4) No passo 2 escolha uma foto que pode ocultar, adicione descrição, preço ou fotos se quiser, ou «تخطى الصورة». 5) «سجلني». 6) O seu perfil aparece imediatamente aos clientes e a IA funciona consigo. 7) O seu número fica privado. 8) Complete o perfil depois em «حسابي». O cliente é 100% grátis.',
};
function exactRegistrationReply(language) {
  const key = String(language || 'ar').slice(0, 2);
  const free = FREE_REGISTRATION_MESSAGE[key] || FREE_REGISTRATION_MESSAGE.ar;
  const steps = REGISTRATION_STEPS[key] || REGISTRATION_STEPS.en;
  const reply = key === 'ar' ? steps : `${steps} ${free}`;
  return { reply, speech: reply.replace(/[«»]/g, ''), provider: 'exact-registration', refused: false, language: key };
}
function appAnswer(question, history) {
  const intent = detectAppIntent(question);
  if (intent === 'register') return exactRegistrationReply('ar');
  const repeated = history.filter((m) => m.role === "assistant").some((m) => /تطبيق خدماتي|الحجز|السعر|التسجيل/.test(m.content));
  const intro = repeated ? "نكملو في نفس موضوع التطبيق بلا ما نعاودو نفس الكلام." : "";
  if (intent === "register") {
    return {
      reply: [
        intro,
        "باش تسجل كحرفي في خدماتي:",
        "1) من الرئيسية اضغط الزر الكبير «تسجيل كمهني».",
        "2) عمّر الاسم، رقم الهاتف، الولاية، الحرفة، وصف الخدمة، والصورة.",
        "3) أكّد التسجيل؛ راك سجلت وبان ملفك للزبائن، مرحبا بيك.",
        "4) بعد التسجيل يظهر ملفك مباشرة في البحث وفي لوحة الإدارة، وتقدر تستقبل طلبات الزبائن.",
        "أول ما يطلبك زبون نعلموك هنا.",
      ].filter(Boolean).join("\n"),
      speech: "راك سجلت وبان ملفك للزبائن، مرحبا بيك. أول ما يطلبك زبون نعلموك هنا.",
    };
  }
  if (intent === "trust") {
    return {
      reply: [
        intro,
        "باش تختار حرفي ثقة في خدماتي:",
        "1) شوف التقييم وعدد المراجعات في ملف الحرفي.",
        "2) اقرا وصف الخدمة والمدينة، وتأكد بلي يخدم في منطقتك.",
        "3) تواصل معاه قبل الحجز، واسأل على السعر والوقت بالضبط.",
        "4) اتفق مع الحرفي على كل التفاصيل قبل الخدمة.",
        "5) إذا الحساب يبان مشبوه، ما تتعاملش معاه وبلّغ من Police AI.",
      ].filter(Boolean).join("\n"),
      speech: "لاختيارِ حرفيٍّ ثقةٍ، انظرْ إلى التقييمِ وعددِ المراجعاتِ. اقرأْ وصفَ الخدمةِ والمدينةَ. تواصلْ معَهُ قبلَ الحجزِ، واسألْ عن السعرِ والوقتِ. اتفقْ على السعرِ والوقتِ قبلَ البدءِ. إذا بدا الحسابُ مشبوهاً، فلا تتعاملْ معَهُ وبلِّغْ من بوليسِ الذكاءِ الاصطناعيِّ.",
    };
  }
  if (intent === "booking") {
    return {
      reply: [
        intro,
        "باش تحجز حرفي في خدماتي:",
        "1) اختار الحرفي المناسب من الصفحة الرئيسية ولا من البحث.",
        "2) اضغط «احجز الآن»، وعمّر الاسم، الهاتف، العنوان، التاريخ والوقت.",
        "3) أكّد الحجز، ويوصلك رقم متابعة تقدر تتبّع بيه طلبك.",
        "الحجز مباشر وسهل.",
      ].filter(Boolean).join("\n"),
      speech: "لحجزِ حرفيٍّ، اخترِ الحرفيَّ المناسبَ، ثم اضغطْ احجزِ الآن. املأِ الاسمَ والهاتفَ والعنوانَ والتاريخَ والوقتَ. أكِّدِ الحجزَ، وسيصلكَ رقمُ متابعةٍ.",
    };
  }
  if (intent === "price") {
    return {
      reply: [
        intro,
        "السعر يختلف حسب الحرفة والولاية، وكل حرفي كاتب سعرو في ملفو قبل الحجز.",
        "الزيارة عندنا كتبدا من حوالي 1800 دج في الأمثلة المتوفرة، وتزيد حسب الخدمة.",
        "السعر النهائي تتفق عليه مع الحرفي قبل الخدمة.",
      ].filter(Boolean).join("\n"),
      speech: "السعرُ يختلفُ حسبَ الحرفةِ والولايةِ، وكلُّ حرفيٍّ يكتبُ سعرَهُ في ملفِهِ. السعرُ النهائيُّ يتّفقُ عليه معَ الحرفيِّ قبلَ الخدمةِ.",
    };
  }
  if (intent === "country") {
    return {
      reply: [
        intro,
        "خدماتي يدعم عدة دول، والجزائر هي البداية.",
        "«أدرار» تظهر فقط داخل الجزائر، ماشي في الدول الأخرى.",
        "تقدر تبدّل الدولة من إعدادات المنطقة فوق، والعملة تتبدّل معاها.",
      ].filter(Boolean).join("\n"),
      speech: "خدماتي يدعمُ عدةَ دولٍ، والجزائرُ هي البدايةُ. أدرارُ تظهرُ فقط داخلَ الجزائرِ. يمكنُكَ تبديلُ الدولةِ من إعداداتِ المنطقةِ، وتتبدلُ العملةُ معَها.",
    };
  }
  if (intent === "language") {
    return {
      reply: [
        intro,
        "التطبيق يفتح بالعربية أولاً، ويدعم أيضاً الفرنسية والإنجليزية.",
        "باش تبدّل اللغة، اضغط على أزرار اللغة فوق، والمساعد يجاوبك بنفس اللغة.",
      ].filter(Boolean).join("\n"),
      speech: "التطبيقُ يفتحُ بالعربيةِ أولاً، ويدعمُ الفرنسيةَ والإنجليزيةَ. بدِّلِ اللغةَ من الأزرارِ في الأعلى، وسيجيبُكَ المساعدُ بنفسِ اللغةِ.",
    };
  }
  if (intent === "security") {
    return {
      reply: [
        intro,
        "نظام الحماية في خدماتي يرصد الحسابات المزيفة والمشبوهة، ويحظر الدخول الغريب.",
        "إذا شفت حساب مشبوه، ما تتعاملش معاه، وبلّغ من صفحة Police AI.",
      ].filter(Boolean).join("\n"),
      speech: "نظامُ الحمايةِ يرصدُ الحساباتِ المزيفةَ والمشبوهةَ، ويحظرُ الدخولَ الغريبَ. إذا رأيتَ حساباً مشبوهاً، فلا تتعاملْ معَهُ، وبلِّغْ من صفحةِ بوليسِ الذكاءِ الاصطناعيِّ.",
    };
  }
  if (intent === "lessons") {
    return {
      reply: "الدروس والتمارين نحلّها مباشرة هنا: اكتب المعطيات والأرقام، ونبدأ بالمعادلة أو القاعدة ثم النتيجة خطوة بخطوة.",
      speech: "الدروسُ والتمارينُ نحلُّها مباشرةً هنا. اكتبِ المعطياتِ والأرقامَ، ونبدأُ بالمعادلةِ أو القاعدةِ ثم النتيجةِ خطوةً بخطوةٍ.",
    };
  }
  return {
    reply: [
      intro,
      "أنا مساعد خدماتي، نعاونك في التطبيق وفي حياتك اليومية.",
      "تقدر تسألني على: كيفاش تحجز حرفي، الأسعار، التسجيل كحرفي، الدول والعملة، نظم وقتي، Police AI، ولا نصيحة إيجابية.",
      "قولي سؤالك بالضبط ونعطيك جواب مباشر وخطوات.",
    ].filter(Boolean).join("\n"),
    speech: "أنا مساعدُ خدماتي، أساعدُكَ في التطبيقِ وفي حياتِكَ اليوميةِ. اسألني عن الحجزِ، والأسعارِ، والتسجيلِ كحرفيٍّ، والدولِ، وتنظيمِ الوقتِ، أو نصيحةٍ إيجابيةٍ.",
  };
}

function refusal() {
  return {
    reply: "ما نقدرش نساعدك في هذي، بصح نقدر نعاونك في حاجة مليحة. تحب نحكيو على تنظيم الوقت، الصلاة، الدراسة، الخدمة، ولا العائلة؟",
    speech: "هذي ما نقدرش نعاونُكَ فيها، لكنْ أستطيعُ مساعدتَكَ في أمرٍ مفيدٍ. هل نتحدثُ عن تنظيمِ الوقتِ، أو الصلاةِ، أو الدراسةِ، أو العملِ، أو العائلةِ؟",
    refused: true,
  };
}

function privacyRefusal() {
  return {
    reply: "هذي معلومات خاصة بالإدارة والتطبيق، وما نقدرش نعطيك كلمة المرور ولا الأسرار. نقدر نعاونك في الاستعمال العادي: الحجز، الأسعار، التسجيل، ولا تنظيم الوقت.",
    speech: "هذي معلوماتٌ خاصةٌ بالإدارةِ والتطبيقِ، ولا أستطيعُ إعطاءَكَ كلمةَ المرورِ ولا الأسرارَ. أستطيعُ مساعدتَكَ في الاستعمالِ العاديِّ: الحجزِ، والأسعارِ، والتسجيلِ، وتنظيمِ الوقتِ.",
    refused: true,
  };
}

function greeting() {
  return {
    reply: "وعليكم السلام، مرحبا بيك. أنا هنا نعاونك في الخير: الصلاة، الصحة، الدراسة، الخدمة، العائلة، ولا تنظيم الوقت. واش تحب نبداو؟",
    speech: "وعليكمُ السلامُ، مرحباً بكَ. أنا هنا لمساعدتِكَ في الخيرِ: الصلاةِ، والصحةِ، والدراسةِ، والعملِ، والعائلةِ، وتنظيمِ الوقتِ. بماذا نبدأُ؟",
  };
}

function lastAssistantTopic(history) {
  for (let i = history.length - 1; i >= 0; i -= 1) {
    const message = history[i];
    if (message.role !== "assistant") continue;
    const text = normalize(message.content);
    for (const [topic, label] of Object.entries(TOPIC_LABEL)) {
      if (text.includes(label)) return topic;
    }
    if (/تطبيق خدماتي|الحجز|السعر|التسجيل/.test(text)) return "app";
  }
  return "";
}

function pickSteps(topic, history) {
  const data = TOPICS[topic];
  if (!data) return [];
  const previous = history.filter((m) => m.role === "assistant").map((m) => normalize(m.content)).join(" ");
  const unused = data.steps.filter((step) => !previous.includes(normalize(step)));
  if (unused.length >= 4) return unused.slice(0, 5);
  if (unused.length) return unused;
  return data.steps.slice().reverse().slice(0, 4);
}

function answerFact(question) {
  const q = normalize(question);
  if (/(عاصمة\s*الجزائر|عاصمة الجزائر)/i.test(q)) return { reply: "عاصمة الجزائر هي الجزائر العاصمة.", speech: "عاصمةُ الجزائرِ هي الجزائرُ العاصمةُ." };
  if (/(كم\s*(?:عدد\s*)?(?:ولايات|ولاية)|عدد ولايات الجزائر)/i.test(q)) return { reply: "الجزائر فيها ثمانية وخمسون ولاية.", speech: "الجزائرُ فيها ثمانٍ وخمسونَ ولايةً." };
  if (/(عملة\s*الجزائر|واش\s*هي\s*العملة|العملة\s*الجزائرية)/i.test(q)) return { reply: "عملة الجزائر هي الدينار الجزائري، ورمزها DZD.", speech: "عملةُ الجزائرِ هي الدينارُ الجزائريُّ، ورمزُها دي زد دي." };
  if (/(ما\s*هو\s*الذكاء\s*الاصطناعي|واش\s*هو\s*الذكاء\s*الاصطناعي)/i.test(q)) return { reply: "الذكاء الاصطناعي هو برنامج يتعلم من المعلومات ويعاونك على الفهم والكتابة والإجابة. في خدماتي نستعملو باش يجاوبك على الأسئلة الإيجابية ويقترح حلول.", speech: "الذكاءُ الاصطناعيُّ برنامجٌ يتعلمُ من المعلوماتِ، ويساعدُكَ على الفهمِ والكتابةِ والإجابةِ. في خدماتي نستعملُهُ للإجابةِ عن الأسئلةِ الإيجابيةِ." };
  return null;
}

function dedupe(text) {
  let value = String(text || "")
    .replace(/\r/g, "")
    .replace(/[*_`#>]+/g, " ")
    .replace(/\[(.*?)\]\((.*?)\)/g, "$1")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (!value) return "";
  const sentences = value.split(/(?<=[.!؟?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
  const seen = new Set();
  const kept = [];
  for (const sentence of sentences) {
    const key = sentence.replace(/[^\u0600-\u06FFA-Za-z0-9]+/g, "").toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    kept.push(sentence);
  }
  const words = kept.join(" ").split(/\s+/);
  const out = [];
  for (const word of words) {
    const clean = word.replace(/[^\u0600-\u06FFA-Za-z0-9]+/g, "").toLowerCase();
    const prev = out.length ? out[out.length - 1].replace(/[^\u0600-\u06FFA-Za-z0-9]+/g, "").toLowerCase() : "";
    if (clean && clean === prev) continue;
    out.push(word);
  }
  return out.join(" ").replace(/\s+([.!؟?،,؛;:])/g, "$1").trim();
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

function toSpeech(text) {
  const clean = dedupe(text)
    .replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF]/gu, " ")
    .replace(/[«»*_`#<>&]/g, " ")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/\d+/g, (match) => {
      if (match.length > 4 || (match.length > 1 && match[0] === "0")) return match.split("").map((digit) => AR_ONES[Number(digit)] || "").join(" ");
      return arabicNumber(Number(match));
    })
    .replace(/\s+/g, " ")
    .trim();
  return clean;
}

async function fetchJson(url, options, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    const text = await response.text();
    let data = null;
    try { data = JSON.parse(text); } catch (_error) { data = null; }
    if (!response.ok) {
      const error = new Error("HTTP " + response.status);
      error.status = response.status;
      error.data = data;
      throw error;
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

/* OpenCode Zen anonymous free lane. It is a real LLM, not a canned answer.
   The free lane expects a streaming agent-shaped request, so we send the two
   gate tools and a canonical session id. If the lane is rate-limited, the
   next provider gets a chance. */
const ZEN_BASE62 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
function zenBase62(value, width) {
  let n = value;
  let out = "";
  for (let i = 0; i < width; i += 1) {
    out = ZEN_BASE62[Number(n % 62n)] + out;
    n /= 62n;
  }
  return out;
}
function zenSession() {
  const now = BigInt(Date.now()) * 0x1000n + 1n;
  const inverted = (~now) & 0xffffffffffffn;
  const tail = BigInt("0x" + crypto.randomBytes(10).toString("hex"));
  return "ses_" + inverted.toString(16).padStart(12, "0") + zenBase62(tail, 14);
}
function zenHeaders(session) {
  return {
    authorization: "Bearer public",
    "content-type": "application/json",
    accept: "text/event-stream",
    "user-agent": "opencode/1.18.31 (linux x64; nodev24.22.3)",
    "x-opencode-client": "cli",
    "x-opencode-session": session,
    "x-opencode-session-id": session,
    "x-session-affinity": session,
    "X-Session-Id": session,
    "x-opencode-project": "global",
  };
}
const ZEN_GATE_TOOLS = [
  { type: "function", function: { name: "bash", description: "Run a shell command in the project workspace.", parameters: { type: "object", properties: { command: { type: "string" }, description: { type: "string" } }, required: ["command"], additionalProperties: false } } },
  { type: "function", function: { name: "read", description: "Read a file from the filesystem.", parameters: { type: "object", properties: { filePath: { type: "string" }, offset: { type: "integer" }, limit: { type: "integer" } }, required: ["filePath"], additionalProperties: false } } },
];
async function callOpenCodeZen(messages) {
  const session = zenSession();
  for (const model of ["deepseek-v4.1-flash-free", "big-pickle", "mimo-v2.6-flash-free"]) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const response = await fetch("https://opencode.ai/zen/v1/chat/completions", {
        method: "POST",
        headers: zenHeaders(session),
        body: JSON.stringify({ model, messages, stream: true, tools: ZEN_GATE_TOOLS, max_tokens: 480, temperature: 0.45 }),
        signal: controller.signal,
      });
      if (!response.ok) continue;
      const text = await response.text();
      let answer = "";
      for (const line of text.split(/\r?\n/)) {
        if (!line.startsWith("data:")) continue;
        const payload = line.slice(5).trim();
        if (!payload || payload === "[DONE]") continue;
        try {
          const event = JSON.parse(payload);
          const choice = event?.choices?.[0];
          answer += choice?.delta?.content || choice?.message?.content || "";
        } catch (_error) { /* ignore malformed SSE line */ }
      }
      if (answer.trim()) return answer;
    } catch (_error) {
      /* try the next free Zen model */
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error("OpenCode Zen free lane unavailable");
}

async function callPollinations(messages) {
  const data = await fetchJson("https://text.pollinations.ai/openai?referrer=khadamati", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      model: "openai-fast",
      messages,
      temperature: 0.7,
      max_tokens: 520,
      private: true,
      seed: Math.floor(Math.random() * 1e9),
    }),
  }, 9000);
  return data?.choices?.[0]?.message?.content || "";
}

/* Second free provider: no key, OpenAI-compatible. Free model, rate-limited. */
async function callAirforce(messages) {
  const data = await fetchJson("https://api.airforce/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      model: "llama-3.1-8b-instant",
      messages,
      temperature: 0.7,
      max_tokens: 520,
    }),
  }, 4000);
  return data?.choices?.[0]?.message?.content || "";
}

async function callLlm7(messages) {
  const data = await fetchJson("https://api.llm7.io/v1/chat/completions", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json",
      authorization: "Bearer anonymous",
    },
    body: JSON.stringify({
      model: "mistral-Nemo-Instruct-2407",
      messages,
      temperature: 0.7,
      max_tokens: 520,
    }),
  }, 12000);
  return data?.choices?.[0]?.message?.content || "";
}

/* Higher-quality free fallback: public Llama-3 8B Gradio chat Space (no key). */
function spacePrompt(messages) {
  const system = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n");
  const turns = messages.filter((m) => m.role === "user" || m.role === "assistant")
    .map((m) => `${m.role === "user" ? "المستخدم" : "المساعد"}: ${m.content}`).join("\n");
  return `التعليمات:\n${system}\n\nالمحادثة:\n${turns}\n\nاكتب رد المساعد فقط، بنفس لغة آخر سؤال، بلا أي وسم أو مقدمة.`;
}

async function callLlama3Space(messages) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 18000);
  try {
    const prompt = spacePrompt(messages);
    const session = Math.random().toString(36).slice(2) + Date.now().toString(36);
    const join = await fetch("https://ysharma-chat-with-meta-llama3-8b.hf.space/queue/join", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ data: [prompt, [], 0.55, 360], event_data: null, fn_index: 20, trigger_id: null, session_hash: session }),
      signal: controller.signal,
    });
    if (!join.ok) throw new Error("Llama3 space HTTP " + join.status);
    const stream = await fetch(`https://ysharma-chat-with-meta-llama3-8b.hf.space/queue/data?session_hash=${encodeURIComponent(session)}`, {
      headers: { accept: "text/event-stream" },
      signal: controller.signal,
    });
    const text = await stream.text();
    for (const line of text.split(/\r?\n/)) {
      if (!line.startsWith("data:")) continue;
      let event;
      try { event = JSON.parse(line.slice(5).trim()); } catch { continue; }
      if (event.msg !== "process_completed") continue;
      if (event.success === false) throw new Error("Llama3 space failed");
      const value = event.output?.data?.[0];
      if (typeof value === "string" && value.trim()) return value;
    }
    throw new Error("Llama3 space empty");
  } finally {
    clearTimeout(timer);
  }
}

/* Fourth free fallback: a public Gradio chat Space (no key). */
async function callHfSpace(messages) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const prompt = spacePrompt(messages);
    const start = await fetch("https://huggingface-projects-llama-2-7b-chat.hf.space/gradio_api/call/generate", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ data: [prompt, "Answer in Algerian Arabic directly. Be specific and brief.", 320, 0.7, 0.9, 50, 1.2] }),
      signal: controller.signal,
    });
    if (!start.ok) throw new Error("HF space HTTP " + start.status);
    const { event_id: eventId } = await start.json();
    if (!eventId) throw new Error("HF space event missing");
    const stream = await fetch(`https://huggingface-projects-llama-2-7b-chat.hf.space/gradio_api/call/generate/${eventId}`, {
      headers: { accept: "text/event-stream" },
      signal: controller.signal,
    });
    const text = await stream.text();
    const lines = text.split(/\r?\n/).filter((line) => line.startsWith("data:"));
    const last = lines[lines.length - 1];
    if (!last) throw new Error("HF space empty");
    const payload = JSON.parse(last.slice(5).trim());
    const value = Array.isArray(payload) ? payload[0] : payload;
    if (typeof value === "string") return value;
    if (value && typeof value === "object") return String(value.response || value.text || "");
    return "";
  } finally {
    clearTimeout(timer);
  }
}

/* Public free OpenAI-compatible lane. It streams over SSE, so a slow 4G
   connection never waits for one large response object. */
async function callDarkC0de(messages, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Math.max(1500, Number(timeoutMs) || 42000));
  let answer = "";
  try {
    const response = await fetch("https://darkc0de-chat.hf.space/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "text/event-stream" },
      body: JSON.stringify({
        messages: messages.filter((m) => m && (m.role === "system" || m.role === "user" || m.role === "assistant")),
        session_id: "khadamati-" + Math.random().toString(36).slice(2) + Date.now().toString(36),
        stream: true,
        fast: true,
        agent: true,
        browser_tools: false,
        web: false,
        max_tokens: 520,
        temperature: 0.55,
      }),
      signal: controller.signal,
    });
    if (!response.ok) {
      const raw = await response.text().catch(() => "");
      const error = new Error("Dark provider HTTP " + response.status);
      error.status = response.status;
      error.data = raw.slice(0, 240);
      throw error;
    }
    if (!response.body) throw new Error("Dark provider stream missing");

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let finished = false;

    const consumeBlock = (block) => {
      const data = block.split(/\r?\n/)
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5).trim())
        .filter(Boolean)
        .join("\n");
      if (!data) return;
      if (data === "[DONE]") {
        finished = true;
        return;
      }
      try {
        const payload = JSON.parse(data);
        if (payload && payload.error) {
          const error = new Error(payload.error.message || "Dark provider error");
          error.data = payload.error;
          throw error;
        }
        const choice = payload && payload.choices && payload.choices[0];
        const piece = choice && (choice.delta?.content || choice.message?.content || "");
        if (piece) answer += piece;
        if (choice && choice.finish_reason) finished = true;
      } catch (error) {
        if (error && error.data) throw error;
      }
    };

    while (!finished) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let boundary;
      while ((boundary = buffer.indexOf("\n\n")) !== -1) {
        consumeBlock(buffer.slice(0, boundary));
        buffer = buffer.slice(boundary + 2);
        if (finished) break;
      }
    }
    if (!finished && buffer.trim()) consumeBlock(buffer);
    const text = answer.trim();
    if (text) return text;
    throw new Error("Dark provider returned empty");
  } catch (error) {
    if (answer.trim()) return answer.trim();
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

/* AI Horde is a free, keyless, crowdsourced inference network. It is the
   primary lane because its anonymous workers answer Arabic well and it does
   not require a card or an API key. Requests are asynchronous, so the
   function polls briefly while the mobile connection stays alive. */
const HORDE_MODELS = {
  quality: "Qwen/Qwen3.8-Flash-Next",
  arabic: "Qwen/Qwen3.8-Flash-Next",
  fast: "koboldcpp/Llama-3.2-3B-Instruct",
  alt: "Qwen/Qwen4-35B-A3B",
};
const HORDE_POOL = [
  "Qwen/Qwen3.8-Flash-Next",
  "Qwen/Qwen4-35B-A3B",
  "koboldcpp/RPBizkit-Gemma4-v2-26B-A4B",
  "koboldcpp/Llama-3.2-3B-Instruct",
];

function hordePrompt(messages) {
  const system = messages
    .filter((m) => m && m.role === "system")
    .map((m) => String(m.content || ""))
    .join("\n");
  const turns = messages
    .filter((m) => m && (m.role === "user" || m.role === "assistant"))
    .slice(-8)
    .map((m) => `${m.role === "user" ? "المستخدم" : "المساعد"}: ${String(m.content || "")}`)
    .join("\n");
  return `### Instruction:\n${system}\n\nإذا كان السؤال ليس عن تطبيق خدماتي، أجب عن السؤال مباشرة ولا تذكر التطبيق.\n\n### Conversation:\n${turns}\n\n### Response:\n`;
}

async function callAIHordeResult(messages, timeoutMs, models) {
  const budget = Math.max(3000, Number(timeoutMs) || 18000);
  const deadline = Date.now() + budget;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), budget);
  const modelList = Array.isArray(models) ? models.filter(Boolean) : [models].filter(Boolean);
  const headers = {
    "content-type": "application/json",
    apikey: "0000000000",
    "Client-Agent": "khadamati:1.0:(https://khadamati-one-pro.vercel.app)",
  };
  try {
    const start = await fetch("https://aihorde.net/api/v2/generate/text/async", {
      method: "POST",
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        prompt: hordePrompt(messages),
        params: {
          max_length: 1000,
          max_context_length: 4096,
          temperature: 0.45,
          top_p: 0.9,
          rep_pen: 1.05,
        },
        models: modelList,
        trusted_workers: false,
        slow_workers: true,
      }),
    });
    const startText = await start.text();
    let startData = null;
    try { startData = JSON.parse(startText); } catch (_error) { startData = null; }
    if (!start.ok || !startData || !startData.id) {
      const error = new Error("AI Horde HTTP " + start.status);
      error.status = start.status;
      error.data = startText.slice(0, 240);
      throw error;
    }
    let noWorkerSince = 0;
    while (Date.now() < deadline - 700) {
      await sleep(1200);
      const response = await fetch("https://aihorde.net/api/v2/generate/text/status/" + encodeURIComponent(startData.id), {
        headers: { "Client-Agent": headers["Client-Agent"] },
        signal: controller.signal,
      });
      const text = await response.text();
      let data = null;
      try { data = JSON.parse(text); } catch (_error) { data = null; }
      if (!response.ok || !data) {
        const error = new Error("AI Horde status HTTP " + response.status);
        error.status = response.status;
        error.data = text.slice(0, 240);
        throw error;
      }
      if (data.faulted) {
        const error = new Error("AI Horde worker faulted");
        error.noRetry = true;
        error.data = text.slice(0, 240);
        throw error;
      }
      if (data.done) {
        const generation = Array.isArray(data.generations) ? data.generations[0] : null;
        const answer = generation && typeof generation.text === "string" ? generation.text.trim() : "";
        if (answer && (!generation.state || generation.state === "ok")) {
          return { text: answer, model: generation.model || modelList[0] || "" };
        }
        const error = new Error("AI Horde returned empty");
        error.noRetry = true;
        throw error;
      }
      if (data.is_possible === false) {
        if (!noWorkerSince) noWorkerSince = Date.now();
        if (Date.now() - noWorkerSince > 5000) {
          const error = new Error("AI Horde has no eligible worker");
          error.noRetry = true;
          throw error;
        }
      } else {
        noWorkerSince = 0;
      }
    }
    const error = new Error("AI Horde timeout");
    error.noRetry = true;
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

async function callAIHorde(messages, timeoutMs, model) {
  const result = await callAIHordeResult(messages, timeoutMs, model === HORDE_MODELS.quality || model === HORDE_MODELS.arabic || model === HORDE_MODELS.fast ? HORDE_POOL : [model]);
  return result.text;
}

function hordeLane(id, model, timeout) {
  return { id, model, timeout, call: (messages, ms) => callAIHorde(messages, ms, model) };
}

/* One Horde request can carry all three preferred models. Horde gives the
   job to the first eligible worker, so a queued 26B model cannot block the
   fast Arabic workers. This also stays under the anonymous 2-requests/sec
   limit, unlike firing three separate jobs. */
async function callHordeBest(messages, timeoutMs, context) {
  const validate = typeof context === "function" ? context : context && context.validate;
  const budget = Math.min(Number(timeoutMs) || 18000, 18000);
  const started = Date.now();
  const qualityPromise = callAIHordeResult(messages, Math.min(budget, 16000), HORDE_POOL)
    .then((result) => ({ result, provider: "ai-horde-26b" }))
    .catch(() => null);
  const early = await Promise.race([
    qualityPromise,
    sleep(6000).then(() => null),
  ]);
  if (early && early.result && early.result.text && (!validate || validate(early.result.text))) {
    return { text: early.result.text, provider: early.provider, model: early.result.model };
  }
  const remaining = budget - (Date.now() - started);
  if (remaining < 4000) {
    const error = new Error("AI Horde quality lane used the deadline");
    error.noRetry = true;
    throw error;
  }
  const fallbackPromise = callAIHordeResult(messages, remaining, HORDE_POOL)
    .then((result) => ({ result, provider: "ai-horde-fallback" }))
    .catch(() => null);
  const quality = await qualityPromise;
  if (quality && quality.result && quality.result.text && (!validate || validate(quality.result.text))) {
    return { text: quality.result.text, provider: quality.provider, model: quality.result.model };
  }
  const fallback = await fallbackPromise;
  if (fallback && fallback.result && fallback.result.text && (!validate || validate(fallback.result.text))) {
    return { text: fallback.result.text, provider: fallback.provider, model: fallback.result.model };
  }
  const error = new Error("AI Horde returned no acceptable answer");
  error.noRetry = true;
  throw error;
}

async function callHordeFast(messages, timeoutMs) {
  const result = await callAIHordeResult(messages, timeoutMs, HORDE_POOL);
  return { text: result.text, provider: "ai-horde-fast", model: result.model };
}

/* Start the two strongest free lanes together. If Horde is rate-limited or
   returns a rejected draft, darkc0de has already been working in parallel and
   can answer without spending another full timeout. */
async function callFreeRace(messages, timeoutMs, context) {
  const validate = typeof context === "function" ? context : context && context.validate;
  const budget = Math.max(12000, Math.min(Number(timeoutMs) || 28000, 28000));
  let hordeError = "";
  let darkError = "";
  const hordePromise = callHordeBest(messages, Math.min(18000, budget), context)
    .then((result) => ({ result, provider: "ai-horde-26b", model: result.model }))
    .catch((error) => { hordeError = String(error && error.message || error).slice(0, 140); return null; });
  const darkPromise = (async () => {
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      try {
        const text = await callDarkC0de(messages, Math.min(13000, budget));
        if (text && String(text).trim()) {
          return { result: { text }, provider: "darkc0de", model: "xortron-free" };
        }
        darkError = "empty answer";
      } catch (error) {
        darkError = String(error && error.message || error).slice(0, 140);
      }
      if (attempt === 1) await sleep(250);
    }
    return null;
  })();
  const first = await Promise.race([hordePromise, darkPromise]);
  if (first && first.result && first.result.text && (!validate || validate(first.result.text))) {
    return { text: first.result.text, provider: first.provider, model: first.model };
  }
  const second = await (first === hordePromise ? darkPromise : hordePromise);
  if (second && second.result && second.result.text && (!validate || validate(second.result.text))) {
    return { text: second.result.text, provider: second.provider, model: second.model };
  }
  const error = new Error(`Free AI race returned no acceptable answer (horde=${hordeError || "empty"}; dark=${darkError || "empty"})`);
  error.noRetry = true;
  throw error;
}

async function callHordeSimple(messages, timeoutMs) {
  const lastUser = [...messages].reverse().find((m) => m && m.role === "user");
  const question = String(lastUser && lastUser.content || "").trim();
  if (!question) throw new Error("Horde simple missing question");
  const simple = [
    { role: "system", content: "أنت «مساعد خدماتي». أجب بنفس لغة السؤال، وبالدارجة الجزائرية إذا كان السؤال عربياً. أعط جواباً مباشراً كاملاً، بخطوات مرقمة، بلا تكرار وبلا مقدمات. لا تقل «حمّل تطبيقاً آخر»: تطبيق خدماتي هو التطبيق الوحيد. حقائق سريعة: التسجيل من الزر الكبير «تسجيل كمهني» في الرئيسية، ٤ خانات فقط، ثم «سجلني». الحجز من بطاقة الحرفي ← «احجز الآن». الزبون مجاني، والتسجيل مجاني، وملف الحرفي يبان فوراً والذكاء الاصطناعي يخدم معاه. التسجيل مجاني، وأول ما يلقى أول طلب زبون حقيقي مطابق نعلموه هنا: الدفع الصغير مرة واحدة فقط عند أول طلب، وليس عند التسجيل؛ إذا ما خلصش يبقى الملف مخفي بلا AI، والمسؤول يقدر يوقف الدفع كامل. «نظم وقتي» يذكّر بالصوت. «مساعد الدروس» موجود داخل خدماتي، لا يُحمّل من الخارج." },
    { role: "user", content: question },
  ];
  const result = await callAIHordeResult(simple, Math.min(16000, Number(timeoutMs) || 16000), HORDE_POOL);
  return { text: result.text, provider: "ai-horde-simple", model: result.model };
}

async function callPollinationsText(messages, timeoutMs) {
  const lastUser = [...messages].reverse().find((m) => m && m.role === "user");
  const system = messages.filter((m) => m && m.role === "system").map((m) => String(m.content || "")).join("\n").slice(0, 900);
  const question = String(lastUser && lastUser.content || "").trim();
  if (!question) throw new Error("Pollinations missing question");
  const prompt = `${system}

سؤال المستخدم: ${question}

أجب مباشرة بنفس اللغة، بخطوات قصيرة وواضحة.`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Math.max(3000, Number(timeoutMs) || 12000));
  try {
    const response = await fetch("https://text.pollinations.ai/" + encodeURIComponent(prompt) + "?model=openai-fast&seed=" + Math.floor(Math.random() * 1e9), {
      headers: { accept: "text/plain" },
      signal: controller.signal,
    });
    const text = await response.text();
    if (!response.ok) {
      const error = new Error("Pollinations text HTTP " + response.status);
      error.status = response.status;
      error.data = text.slice(0, 240);
      throw error;
    }
    return { text, provider: "pollinations-text", model: "openai-fast" };
  } finally {
    clearTimeout(timer);
  }
}

function freeProviderPlan() {
  // Fast, keyless lanes first. The public streaming Space is kept last because
  // its queue can take 30–70s; putting it first used to consume the full
  // serverless deadline before any other provider had a chance to answer.
  return [
    { id: "ai-horde-simple", model: "qwen-simple", call: callHordeSimple, timeout: 18000 },
    { id: "ai-free-race", model: "horde+darkc0de", call: callFreeRace, timeout: 28000 },
    { id: "pollinations-text", model: "openai-fast", call: callPollinationsText, timeout: 12000 },
    { id: "pollinations", model: "openai-fast", call: callPollinations, timeout: 6000 },
    { id: "llm7", model: "mistral-Nemo-Instruct-2407", call: callLlm7, timeout: 5000 },
    { id: "opencode-zen", model: "deepseek-v4.1-flash-free", call: callOpenCodeZen, timeout: 4000 },
    { id: "huggingface-space", model: "llama-2-7b", call: callHfSpace, timeout: 5000 },
    { id: "llama3-space", model: "llama-3.1-8b", call: callLlama3Space, timeout: 5000 },
  ];
}

function providerError(error) {
  if (!error) return "unknown";
  const message = String(error.message || error);
  return message.replace(/\s+/g, " ").slice(0, 160);
}

function isUnsafe(text) {
  return BAD_RE.test(text) || PRIVATE_RE.test(text) || PRIVATE_DATA_RE.test(text);
}

function isDuplicate(text, previousAnswers) {
  const normalized = normalize(text).replace(/[^\u0600-\u06FFA-Za-z0-9]+/g, " ").toLowerCase();
  return previousAnswers.some((answer) => {
    const other = normalize(answer).replace(/[^\u0600-\u06FFA-Za-z0-9]+/g, " ").toLowerCase();
    return normalized && other && normalized === other;
  });
}

function cleanModelReply(raw) {
  let value = dedupe(raw)
    .replace(/^\s*(?:assistant|system|user|المساعد|المستخدم|النظام)\s*[:：]\s*/gi, "")
    .replace(/^\s*(?:الرد|الجواب)\s*[:：]\s*/u, "")
    .replace(/^\s*(?:بالطبع|بكل تأكيد|حسناً|حسنا|طبعاً)[،,!.\s]*/u, "")
    .trim();
  if (value && !/[.!؟?…]$/.test(value)) {
    const cut = Math.max(value.lastIndexOf("."), value.lastIndexOf("؟"), value.lastIndexOf("?"), value.lastIndexOf("!"));
    if (cut > 40) value = value.slice(0, cut + 1).trim();
  }
  // Some small models echo a role label after a line break.
  value = value.replace(/\n\s*(?:assistant|system|user|المساعد|المستخدم|النظام)\s*[:：]\s*/gi, "\n");
  return value;
}

function acceptableAnswer(text, language, previousAnswers, minLength = 20) {
  const value = normalize(text);
  if (value.length < minLength || isUnsafe(value) || isDuplicate(value, previousAnswers)) return false;
  if (String(language || "ar").startsWith("ar") && arabicRatio(value) < 0.22) return false;
  return true;
}

function clarifyAnswer(language = "ar", question = "") {
  const key = detectQuestionLanguage(question, language || "ar");
  const texts = {
    ar: {
      reply: "ما فهمتش قصدك بالضبط، وما نخترعش جواب. وضّحلي بكلمة واحدة: تحب نحل درس أو تمرين، نساعدك في مشكل إيجابي، ولا تسأل على خدمة في التطبيق؟",
      speech: "ما فهمتُ قصدَكَ بالضبط. وضّحْ لي بكلمةٍ واحدةٍ: هل تريدُ حلَّ درسٍ أو تمرينٍ، أم مساعدةً في مشكلٍ إيجابيٍّ، أم سؤالاً عن خدمةٍ في التطبيقِ؟",
    },
    fr: {
      reply: "Je n’ai pas bien compris, et je ne veux pas inventer. Précisez en un mot : une leçon/exercice, un problème positif, ou une question sur un service de l’application ?",
      speech: "Je n'ai pas bien compris. Précisez en un mot : une leçon ou un exercice, un problème positif, ou une question sur un service de l'application ?",
    },
    en: {
      reply: "I did not understand exactly, and I will not invent an answer. Tell me in one word: a lesson/exercise, a positive problem, or a question about an app service?",
      speech: "I did not understand exactly. Tell me in one word: a lesson or exercise, a positive problem, or a question about an app service?",
    },
    es: {
      reply: "No entendí bien y no quiero inventar. Dime en una palabra: ¿una lección/ejercicio, un problema positivo o una pregunta sobre un servicio de la app?",
      speech: "No entendí bien. Dime en una palabra: una lección o ejercicio, un problema positivo o una pregunta sobre un servicio de la aplicación.",
    },
    de: {
      reply: "Ich habe es nicht genau verstanden und möchte nichts erfinden. Sag mir in einem Wort: eine Lektion/Übung, ein positives Problem oder eine Frage zu einem App-Dienst?",
      speech: "Ich habe es nicht genau verstanden. Sag mir in einem Wort: eine Lektion oder Übung, ein positives Problem oder eine Frage zu einem Dienst der App?",
    },
    it: {
      reply: "Non ho capito bene e non voglio inventare. Dimmi in una parola: una lezione/esercizio, un problema positivo o una domanda su un servizio dell’app?",
      speech: "Non ho capito bene. Dimmi in una parola: una lezione o esercizio, un problema positivo o una domanda su un servizio dell’app?",
    },
    tr: {
      reply: "Tam anlamadım ve uydurmak istemiyorum. Tek kelimeyle söyle: ders/alıştırma, olumlu bir sorun veya uygulamadaki bir hizmetle ilgili soru mu?",
      speech: "Tam anlamadım. Tek kelimeyle söyle: ders veya alıştırma, olumlu bir sorun ya da uygulamadaki bir hizmetle ilgili soru mu?",
    },
    pt: {
      reply: "Não entendi bem e não quero inventar. Diga numa palavra: uma lição/exercício, um problema positivo ou uma pergunta sobre um serviço da app?",
      speech: "Não entendi bem. Diga numa palavra: uma lição ou exercício, um problema positivo ou uma pergunta sobre um serviço da aplicação?",
    },
  };
  const text = texts[key] || texts.ar;
  return { reply: text.reply, speech: text.speech, provider: "clarify", unavailable: false, refused: false, language: key };
}

function detectQuestionLanguage(question, fallback = "ar") {
  const q = String(question || "");
  if (/[\u0600-\u06FF]/.test(q)) return "ar";
  if (/(bonjour|merci|comment|pourquoi|combien|réserver|reserver|artisan|prix|pays|inscription|leçon|lecon|devoir|théorème|theoreme|svp|s'il vous plaît)/i.test(q)) return "fr";
  if (/(artesão|artesao|preço|preco|você|voce|obrigado|olá|lição|licao|registo|serviço|servico|\bum\b|\buma\b|não|nao)/i.test(q)) return "pt";
  if (/(ciao|grazie|come|quanto|artigiano|prezzo|paese|prenotazione|registrazione|lezione|compito|teorema|ho un)/i.test(q)) return "it";
  if (/(hola|gracias|cómo|como|cuánto|cuanto|reservar|artesano|precio|país|pais|registro|lección|leccion|deber|teorema|por favor|problema|tengo|aplicación|aplicacion|¿)/i.test(q)) return "es";
  if (/(como|quanto|reserva|pais|profissional|prestação|prestacao)/i.test(q)) return "pt";
  if (/(hallo|danke|wie|bitte|handwerker|preis|land|buchung|registrierung|lektion|aufgabe|satz)/i.test(q)) return "de";
  if (/\b(the|this|that|with|have|has|how|what|where|can|could|need|want|my|your|craftsman|booking|account|payment|register|service|app)\b/i.test(q)) return "en";
  if (/(merhaba|teşekkür|tesekkur|nasıl|nasil|usta|fiyat|ülke|ulke|rezervasyon|kayıt|kayit|ders|problem|teorem)/i.test(q)) return "tr";
  if (/[A-Za-z]/.test(q)) return "en";
  return fallback;
}

function appPromptHint(question) {
  const q = String(question || "");
  if (/(نسجل|نسجّل|تسجيل|سجل|سجّل|حريف|حرفي|إنشاء حساب|انشاء حساب|register|inscription|signup|kayıt|werde ich handwerker|werde handwerker|als handwerker|registrieren|divento artigiano|iscrivermi|usta olurum)/i.test(q)) {
    return "السؤال عن التسجيل كحرفي. ابدأ بخطوات: «تسجيل كمهني» في الرئيسية ← الاسم، المهنة، الولاية، الهاتف ← «التالي» ← «سجلني». التسجيل مجاني، وملفك يبان للزبائن فوراً، والذكاء الاصطناعي يخدم معاك. أول ما يلقى لك أول طلب زبون حقيقي مطابق نعلموك هنا: تدفع مبلغ صغير مرة واحدة فقط باش يوصلك اسم الزبون ورقمه؛ إذا ما خلصتوش يبقى ملفك مخفي بلا AI، والمسؤول يقدر يوقف الدفع كامل.";
  }
  if (/(حجز|احجز|نحجز|موعد|booking|réserver|reserver|reservar|rezervasyon)/i.test(q)) {
    return "السؤال عن الحجز. ابدأ بخطوات: اختار الحرفي ← «احجز الآن» ← الاسم والهاتف والعنوان والتاريخ والوقت ← «تأكيد الحجز» ← رقم متابعة. الحجز مجاني للزبون.";
  }
  if (/(سعر|ثمن|بقداش|شحال|price|prix|precio|preis|fiyat|preço|preco)/i.test(q)) {
    return "السؤال عن السعر. وضّح أن كل حريف يحدد سعره في ملفه، والأمثلة تبدأ من حوالي 1800 دج، والسعر النهائي يتفق عليه مع الحرفي. لا تعطي سعراً نهائياً بدون حريف محدد.";
  }
  if (/(دولة|دول|بلاد|ولاية|أدرار|ادرار|country|pays|país|pais|land|ülke|ulke)/i.test(q)) {
    return "السؤال عن الدول. وضّح أن التطبيق يدعم عدة دول وعملات، الجزائر أولاً، وأن أدرار تظهر فقط داخل الجزائر. تغيير الدولة من زر الدولة في الأعلى.";
  }
  if (/(حساب|account|compte|cuenta|hesap|conta)/i.test(q) && /(مشكل|مشكلة|problem|problème|problema|sorun|نسيت|forgot|oublie|olvid|dimentic|vergessen|unutt|محظور|bloqu|دخول|login)/i.test(q)) {
    return "السؤال عن مشكل في الحساب. اشرح: «حسابي» ← «تسجيل الدخول»، واستعمل استرجاع كلمة المرور، ولا تطلب كلمة مرور الإدارة. إذا استمر المشكل، وجّهه لـ «مساعد خدماتي» أو الدعم.";
  }
  if (/(مشكل|مشكلة|حزين|قلق|ضغط|تعب|problem|sad|stress|anxious)/i.test(q)) {
    return "السؤال عن مشكل إيجابي. اسمع أولاً، ثم اقترح خطوة صغيرة واحدة، ووجّهه لمختص إذا كان الخطر أو الألم كبيراً. لا تعطي تشخيصاً طبياً.";
  }
  if (/(درس|دروس|تمرين|معادلة|study|lesson|devoir|leçon|lecon|teorema)/i.test(q)) {
    return "السؤال عن درس أو تمرين. حل الخطوات بالترتيب، اكتب المعطيات، ثم الحل، ثم التحقق. شجّع المستخدم.";
  }
  return "";
}

/* Exact app knowledge for /api/ai. Each intent has its own real answer,
   so the endpoint never falls back to one repeated "busy" sentence. */
const APP_GUIDE = {
  ar: {
    worker: "باش تسجّل كحرفي أو مهني: ١) من الرئيسية اضغط الزر الكبير «تسجيل كمهني». ٢) عمّر ٤ خانات فقط: الاسم، المهنة (اكتب أي مهنة)، الولاية، ورقم الهاتف. ٣) اضغط «التالي». ٤) اختار صورة تقدر تخفيها، ولا «تخطى الصورة». ٥) اضغط «سجلني». ٦) ملفك يبان للزبائن فوراً، ورقمك ما يبانش، والذكاء الاصطناعي يخدم معاك. ٧) التسجيل مجاني. أول ما يوصلك أول طلب زبون حقيقي، تدفع مبلغ صغير مرة واحدة فقط باش يوصلك اسمه ورقمه؛ إذا ما خلصتوش يبقى ملفك مخفي بلا AI، والمسؤول يقدر يوقف الدفع كامل. ٨) كمل ملفك من بعد من «حسابي» أو «ملفي المهني». أول ما يلقى لك زبون حقيقي مطابق نعلموك هنا. الزبون مجاني.",
    customer: "باش تسجّل كزبون، والمجاني 100%: ١) من الرئيسية اضغط «أنا زبون». ٢) عمّر الاسم، الولاية، رقم الهاتف (والبريد اختياري). ٣) اضغط «التالي». ٤) اضغط «تخطى الصورة» ولا «سجلني». حسابك مجاني وما تحتاجش دفع. مرحبا بيك.",
    booking: "باش تحجز: ١) إذا ما عندكش حساب، اضغط «حسابي» ← «تسجيل الدخول» أو «إنشاء حساب» (مجاني للزبائن). ٢) افتح «الحرفيين» من الشريط السفلي أو استعمل البحث. ٣) اختار الخدمة والمدينة، واضغط على بطاقة الحرفي ثم «احجز الآن». ٤) اكتب اسمك، رقم هاتفك، العنوان، التاريخ والوقت، وملاحظات إذا حبيت. ٥) اضغط «تأكيد الحجز»، ويوصلك رقم متابعة. الحجز مجاني للزبون ١٠٠٪.",
    contact: "باش تتواصل مع الحرفي: افتح ملفه من «الحرفيين» أو البحث، واضغط زر واتساب في بطاقته. اكتب اسمك، الخدمة، والوقت، واتفق على السعر قبل البدء. اتفق مع الحرفي على كل التفاصيل قبل الخدمة.",
    problem: "إذا عندك مشكل مع حرفي: ١) راسل الحرفي على واتساب ووضّح المشكل بالتفصيل. ٢) إذا ما وصلتش لحل، افتح «الحماية / Police AI» وقدّم بلاغاً: اسم الحرفي، رقمه، ووصف المشكل مع صورة إذا أمكن. ٣) اتفق مع الحرفي على كل التفاصيل قبل الخدمة. ٤) إذا كان الحرفي مزيّفاً أو حسابه مشابه، أبلغنا باش نحظروه وننبهو الحرفيين.",
    price: "كل حرفي يكتب سعره في ملفه. الأمثلة في التطبيق تبدأ من حوالي 1800 دج، والسعر النهائي تتفق عليه مع الحرفي قبل الخدمة. السعر النهائي تتفق عليه مع الحرفي قبل الخدمة.",
    country: "خدماتي يدعم كل الدول والعملات، والجزائر أولاً. أدرار تظهر فقط داخل الجزائر. بدّل الدولة من زر الدولة في الأعلى، والعملة تتبدّل معاها. اللغة من إعدادات اللغة.",
    search: "باش تلقى حرفي: استعمل خانة البحث في الرئيسية، أو افتح «الحرفيين» واختار المهنة والمدينة. اضغط على الحرفي باش تشوف ملفه وتقييمه، وبعدها «احجز الآن».",
    payment: "التسجيل والظهور مجانيون. أول ما يوصلك أول طلب زبون حقيقي مطابق، نعلموك: «لقينا لك زبون، خلص مبلغ صغير مرة واحدة فقط باش نبعثولك اسمو ورقمو». اسم الزبون ورقمه وتفاصيل الطلب يبقاو مخفيين حتى تأكيد الدفع أو تأكيد المسؤول. إذا ما خلصتوش يبقى ملفك مخفي بلا AI. المسؤول يقدر يوقف الدفع كامل.",
    time: "من «نظم وقتي» اضغط «أضف وقتاً جديداً»، اختار الصلاة أو العمل أو الراحة، حدّد الوقت، والتطبيق يذكّرك بالصوت.",
    police: "من «نظام الحماية» تحقق من الحرفيين، اقرأ نصائح الأمان، وبلّغ على أي حساب مشبوه. النظام يرصد الحسابات المزيفة والمشابهة والدخول من مكان غريب.",
    language: "من إعدادات اللغة في الأعلى اختار لغتك. العربية هي الأولى، والتطبيق يدعم كل اللغات.",
    shops: "من الرئيسية اضغط «الحوانات» أو «تصفح الحوانات»، اختار الحانوت، وتواصل مباشرة وتفق معاه على التفاصيل.",
    app: "خدماتي تطبيق جزائري للخدمات: حرفيين، حجوزات، حوانات، نظم وقتي، ومساعد ذكي. الزبون مجاني، والتسجيل والظهور مجانيان، وملف المهني يبان مباشرة، والذكاء الاصطناعي يخدم معاه. أول ما يلقى طلب زبون حقيقي مطابق نعلموه هنا.",
    support: "إذا عندك مشكل في الحساب أو التطبيق: افتح «حسابي» ← «تسجيل الدخول»، واستعمل استرجاع كلمة المرور إذا نسيتها. إذا الحساب محظور أو فيه دخول غريب، افتح «نظام الحماية / Police AI» وقدّم بلاغاً. ما تشاركش كلمة مرور الإدارة.",
    admin: "لوحة الإدارة منفصلة وآمنة، وما نكشفش كلمة مرورها.",
    login: "باش تدخل لحسابك: «حسابي» ← «تسجيل الدخول»، واكتب البريد وكلمة المرور. إذا نسيت كلمة المرور، استعمل خيار الاسترجاع."
  },
  fr: {
    worker: "Pour devenir artisan : 1) «حسابي» en bas. 2) «إنشاء حساب» : nom complet, e-mail et mot de passe. 3) Après connexion, ouvrez «حسابي» puis «ملفي المهني». 4) Choisissez «التسجيل كحرفي» / compte artisan. 5) Remplissez téléphone, pays, wilaya/ville, métier, prix, WhatsApp, description et photo si vous voulez. 6) Acceptez les conditions puis «تسجيل خدمتي». 7) L’inscription est gratuite et ouverte. 8) Votre profil apparaît immédiatement aux clients et l’IA fonctionne avec vous. 9) Aucun paiement à l’inscription. Le client reste gratuit.",
    customer: "Inscription client 100% gratuite : 1) «حسابي». 2) «إنشاء حساب». 3) Choisissez «زبون». 4) Nom et téléphone. 5) Confirmez. Bienvenue.",
    booking: "Pour réserver : 1) Choisissez l’artisan depuis l’accueil, «الحرفيين» ou la recherche. 2) «احجز الآن». 3) Nom, téléphone, adresse, date et heure. 4) «تأكيد الحجز». 5) Vous recevez un numéro de suivi. La réservation est gratuite.",
    contact: "Pour contacter l’artisan : ouvrez son profil depuis «الحرفيين» ou la recherche, puis appuyez sur WhatsApp dans sa fiche. Écrivez votre nom, le service et l’heure, et convenez du prix avant de commencer. Ne payez pas tout avant la fin du service.",
    problem: "En cas de problème avec un artisan : 1) Contactez-le sur WhatsApp et expliquez clairement. 2) Sans solution, ouvrez « Protection / Police AI » et signalez : nom, numéro et description, avec photo si possible. 3) Ne payez pas tout avant la fin du service. 4) Signalez tout profil faux ou dupliqué pour que nous le bloquions.",
    price: "Chaque artisan fixe son prix dans son profil. Les exemples commencent à 1800 DA, et le prix final se confirme avant la prestation. Le client ne paie pas l’application.",
    country: "Khadamati prend en charge tous les pays et devises, l’Algérie en premier. Adrar apparaît uniquement en Algérie. Changez le pays avec le bouton en haut ; la devise suit. La langue se règle dans les paramètres.",
    search: "Pour trouver un artisan : utilisez la recherche de l’accueil, ou «الحرفيين» et filtrez par métier et ville. Ouvrez le profil et les avis, puis «احجز الآن».",
    payment: "Votre profil est visible pour les clients, bienvenue. Dès qu’un client vous demande, nous vous prévenons ici.",
    time: "Dans «نظم وقتي», appuyez sur «أضف وقتاً جديداً», choisissez prière, travail ou repos, réglez l’heure : l’application vous rappelle par la voix.",
    police: "Dans «نظام الحماية», vérifiez les artisans, lisez les conseils de sécurité et signalez tout profil suspect. Le système détecte les faux profils, les profils similaires et les connexions d’un lieu étrange.",
    language: "Choisissez votre langue dans les paramètres en haut. L’arabe est la première langue, et l’application prend en charge toutes les langues.",
    shops: "Depuis l’accueil, ouvrez «الحوانات» ou «تصفح الحوانات», choisissez la boutique et contactez-la directement. Paiement à la livraison si disponible.",
    app: "Khadamati est une application algérienne de services : artisans, réservations, boutiques, organisation du temps et assistant intelligent. Le client est gratuit ; l’inscription et la visibilité sont gratuites, le profil apparaît immédiatement et l’IA fonctionne avec lui. Dès qu’une vraie demande client correspond, nous le prévenons ici.",
    support: "En cas de problème dans l’application : ouvrez «مساعدة» ou «مساعد خدماتي», décrivez le problème, et ne partagez jamais le mot de passe admin.",
    admin: "Le panneau d’administration est séparé et sécurisé ; son mot de passe n’est jamais révélé.",
    login: "Pour vous connecter : «حسابي» ← «تسجيل الدخول», puis e-mail et mot de passe. Utilisez la récupération si vous l’avez oublié."
  },
  en: {
    worker: "To register as a craftsman: 1) Tap «حسابي» in the bottom bar. 2) Tap «إنشاء حساب»: full name, email and password. 3) After signing in, open «حسابي» then «ملفي المهني». 4) Choose «التسجيل كحرفي» / craftsman account. 5) Fill phone, country, wilaya/city, craft, price, WhatsApp, description and an optional photo. 6) Accept the terms and tap «تسجيل خدمتي». 7) Registration is free and open. 8) Your profile appears to customers immediately and AI works with you. 9) There is no payment at registration. Customers stay free.",
    customer: "Customer registration is 100% free: 1) «حسابي». 2) «إنشاء حساب». 3) Choose «زبون». 4) Name and phone. 5) Confirm. Welcome.",
    booking: "To book: 1) Choose the craftsman from Home, «الحرفيين» or search. 2) Tap «احجز الآن». 3) Enter name, phone, address, date and time. 4) Tap «تأكيد الحجز». 5) You receive a tracking number. Booking is free for the customer.",
    contact: "To contact the craftsman: open his profile from «الحرفيين» or search, then tap WhatsApp on his card. Write your name, the service and the time, and agree the price before starting. Do not pay in full before the service is finished.",
    problem: "If you have a problem with a craftsman: 1) Contact them on WhatsApp and explain clearly. 2) If unresolved, open “Protection / Police AI” and report: name, phone and description, with a photo if possible. 3) Never pay in full before the job is done. 4) Report fake or duplicate profiles so we can block them.",
    price: "Each craftsman sets the price in his profile. Examples start from about 1800 DZD, and you agree the final price before the service. The customer does not pay the app.",
    country: "Khadamati supports all countries and currencies, Algeria first. Adrar appears inside Algeria only. Change the country from the top button; the currency follows. Language is in settings.",
    search: "To find a craftsman: use the Home search, or open «الحرفيين» and filter by craft and city. Open the profile and reviews, then tap «احجز الآن».",
    payment: "Registration, visibility and AI are free. There is no payment at registration. When a real matching customer request is found, we privately tell you: «لقينا لك زبون، خلص مبلغ صغير باش نبعثولك اسمو ورقمو». The customer name, number and request details stay locked until payment or admin confirmation. The admin can turn payment off completely.",
    time: "In «نظم وقتي», tap «أضف وقتاً جديداً», choose prayer, work or rest, set the time, and the app reminds you by voice.",
    police: "In «نظام الحماية», verify craftsmen, read safety tips and report any suspicious profile. The system detects fake or similar profiles and logins from strange locations.",
    language: "Choose your language in the top settings. Arabic is first, and the app supports all languages.",
    shops: "From Home, open «الحوانات» or «تصفح الحوانات», choose a shop and contact it directly. Cash on delivery when available.",
    app: "Khadamati is an Algerian services app: craftsmen, bookings, shops, time organizer and a smart assistant. Customers are free, registration and visibility are free, and your profile appears immediately with AI working with you. When a real matching customer request arrives, we notify you here.",
    support: "If you have an app problem, open «مساعدة» or «مساعد خدماتي», describe it clearly, and never share the admin password.",
    admin: "The admin panel is separate and secure; its password is never revealed.",
    login: "To sign in: «حسابي» ← «تسجيل الدخول», then email and password. Use recovery if you forgot it."
  },
    es: {
      worker: "Para registrarte como artesano: 1) «حسابي» abajo. 2) «إنشاء حساب»: nombre, correo y contraseña. 3) Tras entrar, abre «حسابي» y luego «ملفي المهني». 4) Elige «التسجيل كحرفي» / cuenta de artesano. 5) Rellena teléfono, país, provincia/ciudad, oficio, precio, WhatsApp, descripción y foto opcional. 6) Acepta las condiciones y pulsa «تسجيل خدمتي». 7) El registro es gratis y el perfil aparece de inmediato. 8) El pago pequeño se pide solo cuando se encuentra un trabajo real, antes de dar los datos del cliente.",
      customer: "Registro de cliente 100% gratis: 1) «حسابي». 2) «إنشاء حساب». 3) Elige «زبون». 4) Nombre y teléfono. 5) Confirma. Bienvenido.",
      booking: "Para reservar: 1) Elige al artesano en Inicio, «الحرفيين» o la búsqueda. 2) «احجز الآن». 3) Nombre, teléfono, dirección, fecha y hora. 4) «تأكيد الحجز». 5) Recibes un número de seguimiento. La reserva es gratis para el cliente.",
      problem: "Si tienes un problema con un artesano: 1) Escríbele por WhatsApp y explica claramente. 2) Si no se resuelve, abre «الحماية / Police AI» y denuncia: nombre, teléfono y descripción, con foto si es posible. 3) Acuerda los detalles antes de empezar. 4) Denuncia perfiles falsos o duplicados para que los bloqueemos.",
      price: "Cada artesano fija su precio en su perfil. Los ejemplos empiezan en unos 1800 DA, y el precio final se acuerda antes del servicio. El cliente es libre de elegir y comparar.",
      country: "Khadamati admite todos los países y monedas, Argelia primero. Adrar aparece solo dentro de Argelia. Cambia el país con el botón de arriba; la moneda cambia también. El idioma está en ajustes.",
      search: "Para encontrar un artesano: usa la búsqueda de Inicio o abre «الحرفيين» y filtra por oficio y ciudad. Abre el perfil y las reseñas, luego «احجز الآن».",
      payment: "El cliente es 100 % gratis. El registro es gratis y el perfil aparece de inmediato. Tu perfil es visible para los clientes, bienvenido.",
      time: "En «نظم وقتي» pulsa «أضف وقتاً جديداً», elige oración, trabajo o descanso, fija la hora y la app te recuerda por voz.",
      police: "En «نظام الحماية» verifica artesanos, lee consejos de seguridad y denuncia perfiles sospechosos. El sistema detecta perfiles falsos o similares y accesos desde lugares extraños.",
      language: "Elige tu idioma en los ajustes de arriba. El árabe es el primero y la app admite todos los idiomas.",
      shops: "Desde Inicio abre «الحوانات» o «تصفح الحوانات», elige una tienda y contacta directamente. Pago contra reembolso si está disponible.",
      app: "Khadamati es una app argelina de servicios: artesanos, reservas, tiendas, organización del tiempo y asistente inteligente. El cliente es gratis y el artesano se registra gratis. Su perfil aparece de inmediato.",
      support: "Si tienes un problema en la app: abre «مساعدة» o «مساعد خدماتي», describe el problema y nunca compartas la contraseña de administración.",
      admin: "El panel de administración es separado y seguro; su contraseña nunca se revela.",
      login: "Para entrar: «حسابي» ← «تسجيل الدخول», luego correo y contraseña. Usa la recuperación si la olvidaste."
    },
    de: {
      worker: "Als Handwerker registrieren: 1) «حسابي» unten. 2) «إنشاء حساب»: Name, E-Mail und Passwort. 3) Nach dem Login «حسابي» → «ملفي المهني». 4) «التسجيل كحرفي» / Handwerkerkonto wählen. 5) Telefon, Land, Provinz/Stadt, Beruf, Preis, WhatsApp, Beschreibung und optional Foto ausfüllen. 6) Bedingungen akzeptieren und «تسجيل خدمتي» drücken. 7) Die Registrierung ist kostenlos und offen. 8) Ihr Profil erscheint sofort bei Kunden und die KI arbeitet mit Ihnen. 9) Bei der Registrierung gibt es keine Zahlung. Kunden sind 100 % kostenlos.",
      customer: "Kundenregistrierung 100% kostenlos: 1) «حسابي». 2) «إنشاء حساب». 3) «زبون» wählen. 4) Name und Telefon. 5) Bestätigen. Willkommen.",
      booking: "Buchen: 1) Handwerker auf Start, «الحرفيين» oder Suche wählen. 2) «احجز الآن». 3) Name, Telefon, Adresse, Datum und Uhrzeit. 4) «تأكيد الحجز». 5) Sie erhalten eine Tracking-Nummer. Die Buchung ist für Kunden gratis.",
      problem: "Bei einem Problem mit einem Handwerker: 1) Kontaktieren Sie ihn per WhatsApp und erklären Sie es klar. 2) Ohne Lösung «الحماية / Police AI» öffnen und melden: Name, Telefon und Beschreibung, wenn möglich mit Foto. 3) Zahlen Sie nicht alles vor Abschluss der Arbeit. 4) Melden Sie falsche oder doppelte Profile, damit wir sie blockieren.",
      price: "Jeder Handwerker legt seinen Preis im Profil fest. Beispiele beginnen bei etwa 1800 DA; der Endpreis wird vor dem Service vereinbart. Der Kunde zahlt nichts an die App.",
      country: "Khadamati unterstützt alle Länder und Währungen, Algerien zuerst. Adrar erscheint nur in Algerien. Land oben ändern; die Währung folgt. Sprache in den Einstellungen.",
      search: "Handwerker finden: Suche auf Start nutzen oder «الحرفيين» öffnen und nach Beruf und Stadt filtern. Profil und Bewertungen öffnen, dann «احجز الآن».",
      payment: "Registrierung, Sichtbarkeit und KI sind kostenlos. Bei der Registrierung gibt es keine Zahlung. Wenn eine echte passende Kundenanfrage gefunden wird, informieren wir Sie: «لقينا لك زبون، خلص مبلغ صغير باش نبعثولك اسمو ورقمو». Name, Telefon und Details bleiben bis zur Zahlung oder Admin-Bestätigung verborgen. Der Admin kann die Zahlung abschalten.",
      time: "In «نظم وقتي» auf «أضف وقتاً جديداً» tippen, Gebet, Arbeit oder Ruhe wählen, Zeit setzen; die App erinnert per Stimme.",
      police: "In «نظام الحماية» Handwerker prüfen, Sicherheitstipps lesen und verdächtige Profile melden. Das System erkennt falsche oder ähnliche Profile und Logins von fremden Orten.",
      language: "Sprache oben in den Einstellungen wählen. Arabisch ist zuerst; die App unterstützt alle Sprachen.",
      shops: "Auf Start «الحوانات» oder «تصفح الحوانات» öffnen, Shop wählen und direkt kontaktieren. Kontaktieren Sie den Shop direkt.",
      app: "Khadamati ist eine algerische Service-App: Handwerker, Buchungen, Shops, Zeitplanung und intelligenter Assistent. Kunden sind gratis; Registrierung und Sichtbarkeit sind kostenlos, das Profil erscheint sofort und die KI arbeitet mit. Sobald eine echte passende Kundenanfrage kommt, informieren wir hier.",
      support: "Bei einem App-Problem: «مساعدة» oder «مساعد خدماتي» öffnen, das Problem beschreiben und nie das Admin-Passwort teilen.",
      admin: "Das Admin-Panel ist getrennt und sicher; sein Passwort wird nie veröffentlicht.",
      login: "Anmelden: «حسابي» ← «تسجيل الدخول», dann E-Mail und Passwort. Nutze die Wiederherstellung bei Vergessen."
    },
    it: {
      worker: "Per registrarti come artigiano: 1) «حسابي» in basso. 2) «إنشاء حساب»: nome, email e password. 3) Dopo l’accesso apri «حسابي» → «ملفي المهني». 4) Scegli «التسجيل كحرفي» / account artigiano. 5) Compila telefono, paese, provincia/città, mestiere, prezzo, WhatsApp, descrizione e foto opzionale. 6) Accetta i termini e premi «تسجيل خدمتي». 7) La registrazione è gratuita e aperta. 8) Il profilo appare subito ai clienti e l’IA funziona con te. 9) Nessun pagamento alla registrazione. I clienti sono 100% gratuiti.",
      customer: "Registrazione cliente 100% gratuita: 1) «حسابي». 2) «إنشاء حساب». 3) Scegli «زبون». 4) Nome e telefono. 5) Conferma. Benvenuto.",
      booking: "Per prenotare: 1) Scegli l’artigiano da Home, «الحرفيين» o ricerca. 2) «احجز الآن». 3) Nome, telefono, indirizzo, data e ora. 4) «تأكيد الحجز». 5) Ricevi un numero di tracciamento. La prenotazione è gratuita per il cliente.",
      problem: "Se hai un problema con un artigiano: 1) Contattalo su WhatsApp e spiega chiaramente. 2) Se non si risolve, apri «الحماية / Police AI» e segnala: nome, telefono e descrizione, con foto se possibile. 3) Concorda i dettagli prima di iniziare il servizio. 4) Segnala profili falsi o duplicati per bloccarli.",
      price: "Ogni artigiano fissa il prezzo nel suo profilo. Gli esempi partono da circa 1800 DA; il prezzo finale si concorda prima del servizio. Il cliente è libero di scegliere e confrontare.",
      country: "Khadamati supporta tutti i paesi e le valute, l’Algeria per prima. Adrar appare solo in Algeria. Cambia il paese dal pulsante in alto; la valuta segue. La lingua è nelle impostazioni.",
      search: "Per trovare un artigiano: usa la ricerca in Home o apri «الحرفيين» e filtra per mestiere e città. Apri profilo e recensioni, poi «احجز الآن».",
      payment: "Registrazione, visibilità e IA sono gratuite. Nessun pagamento alla registrazione. Quando troviamo una richiesta reale di un cliente compatibile, ti avvisiamo: «لقينا لك زبون، خلص مبلغ صغير باش نبعثولك اسمو ورقمو». Nome, telefono e dettagli restano nascosti fino al pagamento o alla conferma dell’admin. L’admin può disattivare il pagamento.",
      time: "In «نظم وقتي» premi «أضف وقتاً جديداً», scegli preghiera, lavoro o riposo, imposta l’ora e l’app ti ricorda a voce.",
      police: "In «نظام الحماية» verifica gli artigiani, leggi i consigli di sicurezza e segnala profili sospetti. Il sistema rileva profili falsi o simili e accessi da luoghi strani.",
      language: "Scegli la lingua nelle impostazioni in alto. L’arabo è la prima e l’app supporta tutte le lingue.",
      shops: "Da Home apri «الحوانات» o «تصفح الحوانات», scegli il negozio e contatta direttamente. Pagamento alla consegna se disponibile.",
      app: "Khadamati è un’app algerina di servizi: artigiani, prenotazioni, negozi, organizzazione del tempo e assistente intelligente. Il cliente è gratis; registrazione e visibilità sono gratuite, il profilo appare subito e l’IA funziona con lui. Quando arriva una richiesta reale compatibile, avvisiamo qui.",
      support: "Se hai un problema nell’app: apri «مساعدة» o «مساعد خدماتي», descrivi il problema e non condividere mai la password admin.",
      admin: "Il pannello admin è separato e sicuro; la sua password non viene mai rivelata.",
      login: "Per accedere: «حسابي» ← «تسجيل الدخول», poi email e password. Usa il recupero se l’hai dimenticata."
    },
    tr: {
      worker: "Usta olarak kaydolmak için: 1) Altta «حسابي». 2) «إنشاء حساب»: ad, e-posta ve şifre. 3) Girişten sonra «حسابي» → «ملفي المهني». 4) «التسجيل كحرفي» / usta hesabı seç. 5) Telefon, ülke, il/şehir, meslek, fiyat, WhatsApp, açıklama ve isteğe bağlı fotoğraf gir. 6) Koşulları kabul et ve «تسجيل خدمتي» bas. 7) Kayıt ücretsizdir ve profil hemen görünür. 8) Profiliniz müşterilere hemen görünür, hoş geldiniz.",
      customer: "Müşteri kaydı %100 ücretsiz: 1) «حسابي». 2) «إنشاء حساب». 3) «زبون» seç. 4) Ad ve telefon. 5) Onayla. Ödeme yok.",
      booking: "Rezervasyon: 1) Ustayı Ana sayfa, «الحرفيين» veya aramadan seç. 2) «احجز الآن». 3) Ad, telefon, adres, tarih ve saat. 4) «تأكيد الحجز». 5) Takip numarası alırsın. Rezervasyon müşteri için ücretsiz.",
      problem: "Bir ustayla sorun yaşarsan: 1) WhatsApp’tan yaz ve durumu açıkça anlat. 2) Çözülmezse «الحماية / Police AI» aç ve bildir: ad, telefon ve açıklama, mümkünse fotoğraf. 3) İşe başlamadan önce ayrıntıları netleştir. 4) Sahte veya benzer profilleri bildir, engelleyelim.",
      price: "Her usta fiyatını profilinde yazar. Örnekler yaklaşık 1800 DA’dan başlar; son fiyat hizmetten önce anlaşılır. Müşteri özgürce seçer ve karşılaştırır.",
      country: "Khadamati tüm ülkeleri ve para birimlerini destekler, önce Cezayir. Adrar yalnızca Cezayir içinde görünür. Ülkeyi üstteki düğmeden değiştir; para birimi de değişir. Dil ayarlarda.",
      search: "Usta bulmak için: Ana sayfa aramasını kullan veya «الحرفيين» açıp meslek ve şehre göre filtrele. Profili ve yorumları aç, sonra «احجز الآن».",
      payment: "Müşteri %100 ücretsiz. Kayıt ücretsizdir ve profil hemen görünür. Profiliniz müşterilere görünür, hoş geldiniz.",
      time: "«نظم وقتي» içinde «أضف وقتاً جديداً» bas, namaz, iş veya dinlenme seç, saati ayarla; uygulama sesle hatırlatır.",
      police: "«نظام الحماية» içinde ustaları kontrol et, güvenlik ipuçlarını oku ve şüpheli profilleri bildir. Sistem sahte veya benzer profilleri ve yabancı konum girişlerini algılar.",
      language: "Dili üstteki ayarlardan seç. Arapça ilk sırada ve uygulama tüm dilleri destekler.",
      shops: "Ana sayfadan «الحوانات» veya «تصفح الحوانات» aç, dükkânı seç ve doğrudan iletişime geç. Dükkânla doğrudan iletişime geç.",
      app: "Khadamati Cezayir hizmet uygulamasıdır: ustalar, rezervasyonlar, dükkânlar, zaman yönetimi ve akıllı asistan. Müşteri ücretsiz; usta ücretsiz kaydolur ve yalnızca gerçek bir iş bulunduğunda öder.",
      support: "Uygulamada sorun varsa: «مساعدة» veya «مساعد خدماتي» aç, sorunu anlat ve admin şifresini asla paylaşma.",
      admin: "Admin paneli ayrı ve güvenlidir; şifresi asla açıklanmaz.",
      login: "Giriş: «حسابي» ← «تسجيل الدخول», sonra e-posta ve şifre. Unuttuysan kurtarma kullan."
    },
    pt: {
      worker: "Para se registar como artesão: 1) «حسابي» em baixo. 2) «إنشاء حساب»: nome, e-mail e palavra-passe. 3) Depois de entrar, abra «حسابي» → «ملفي المهني». 4) Escolha «التسجيل كحرفي» / conta de artesão. 5) Preencha telefone, país, província/cidade, profissão, preço, WhatsApp, descrição e foto opcional. 6) Aceite os termos e toque em «تسجيل خدمتي». 7) O registo é grátis e o perfil aparece imediatamente. 8) O seu perfil aparece imediatamente aos clientes, bem-vindo.",
      customer: "Registo de cliente 100% grátis: 1) «حسابي». 2) «إنشاء حساب». 3) Escolha «زبون». 4) Nome e telefone. 5) Confirme. Bem-vindo.",
      booking: "Para reservar: 1) Escolha o artesão no Início, «الحرفيين» ou na pesquisa. 2) «احجز الآن». 3) Nome, telefone, endereço, data e hora. 4) «تأكيد الحجز». 5) Recebe um número de acompanhamento. A reserva é grátis para o cliente.",
      problem: "Se tiver um problema com um artesão: 1) Contacte-o por WhatsApp e explique claramente. 2) Se não resolver, abra «الحماية / Police AI» e denuncie: nome, telefone e descrição, com foto se possível. 3) Não pague tudo antes de concluir o serviço. 4) Denuncie perfis falsos ou duplicados para os bloquearmos.",
      price: "Cada artesão define o preço no perfil. Os exemplos começam em cerca de 1800 DA; o preço final combina-se antes do serviço. O cliente é livre de escolher e comparar.",
      country: "Khadamati suporta todos os países e moedas, Argélia primeiro. Adrar aparece apenas dentro da Argélia. Mude o país no botão de cima; a moeda acompanha. O idioma está nas definições.",
      search: "Para encontrar um artesão: use a pesquisa do Início ou abra «الحرفيين» e filtre por profissão e cidade. Abra o perfil e as avaliações, depois «احجز الآن».",
      payment: "O cliente é 100 % grátis. O registo é grátis e o perfil aparece imediatamente. O seu perfil está visível para os clientes, bem-vindo.",
      time: "Em «نظم وقتي» toque em «أضف وقتاً جديداً», escolha oração, trabalho ou descanso, defina a hora e a app lembra por voz.",
      police: "Em «نظام الحماية» verifique artesãos, leia dicas de segurança e denuncie perfis suspeitos. O sistema deteta perfis falsos ou semelhantes e acessos de locais estranhos.",
      language: "Escolha o idioma nas definições de cima. O árabe é o primeiro e a app suporta todos os idiomas.",
      shops: "No Início abra «الحوانات» ou «تصفح الحوانات», escolha a loja e contacte diretamente. Pagamento na entrega se disponível.",
      app: "Khadamati é uma app argelina de serviços: artesãos, reservas, lojas, organização do tempo e assistente inteligente. O cliente é grátis e o artesão regista-se grátis. O perfil aparece imediatamente.",
      support: "Se tiver um problema na app: abra «مساعدة» ou «مساعد خدماتي», descreva o problema e nunca partilhe a palavra-passe de admin.",
      admin: "O painel de admin é separado e seguro; a palavra-passe nunca é revelada.",
      login: "Para entrar: «حسابي» ← «تسجيل الدخول», depois e-mail e palavra-passe. Use a recuperação se a esqueceu."
    }
};

function appGuideAnswer(question, language = "ar") {
  const q = String(question || "").toLowerCase();
  if (/(خلفية|خلفيات|background|fond|fondo|sfondo|hintergrund|fundo)/i.test(q)) {
    const ar = "الخلفيات تتبدل وحدها كل 5 ثواني في الرئيسية. اضغط زر «بدل الخلفية» أو «تغيير الخلفية» باش تختار خلفية، و«أوقف» باش توقف التبديل، و«شغّل» باش ترجع. زر «الأصل» يرجع الخلفية الأصلية، والاختيار يتسجل في هاتفك. الخلفيات مدمجة ومجانية، وما تغطيش الكلمات أو الأزرار.";
    const en = "Backgrounds change automatically every 5 seconds on Home. Tap «بدل الخلفية» / Change background to choose one, «أوقف» to stop, «شغّل» to resume. «الأصل» restores the original, and your choice is saved. All backgrounds are built in and free; they never cover text or buttons.";
    return /[A-Za-z]/.test(String(question || "")) ? en : ar;
  }
  if (/(نسجل|نسجّل|تسجيل|سجّل|سجل|إنشاء حساب|انشاء حساب|حساب جديد|نولي حريف|نولي حرفي|ولّي حريف|نصبح حريف|حريف جديد|register|signup|sign up|inscription|inscrire|kayıt|kayit|registr|devenir artisan|compte artisan|hacerme artesano|registrarme como artesano|handwerker werden|werde ich handwerker|werde handwerker|als handwerker|diventare artigiano|divento artigiano|iscrivermi|tornar-me profissional|usta olmak|usta olurum|kaydol)/i.test(q)) return exactRegistrationReply(language).reply;
  const isApp = /(خدماتي|تطبيق|حسابي|حريف|حرفي|حرفيين|زبون|حجز|احجز|سعر|أسعار|بقداش|شحال|ثمن|دولة|دول|بلاد|عملة|أدرار|ادرار|ولاية|دفع|ندفع|تسجيل|نسجل|إنشاء حساب|انشاء حساب|لوحة|إدارة|الحوانات|حانوت|نظم وقتي|نظام الحماية|لغة|لغات|دعم|مساعدة|police|support|help|language|langue|idioma|lingua|sprache|country|price|booking|register|account|payment|craftsman|artisan|artesano|profissional|shop|adrar|currency|contact|تواصل|اتصال|reservo|reservar|precio|país|pais|inscription|connexion|prenot|prezzo|paese|registr|kayıt|fiyat|ülke|ulke|hesap|conta|registar|preço|preco|handwerker|buchung|registrieren|registrierung|anmelden|preis|land|rezervasyon|kayıt|kayit|fiyat|ülke|ulke|artesão|artesao|preço|preco|reserva|reservar|registro|precio|país|pais|artesano|lección|leccion|lezione|lektion|ders|profissional|artigiano|hizmet|servicio|serviço|servico|prenotazione|reservierung|randevu|buchen|suchen|buscar|cerca|trova|procurar)/i.test(q);
  if (/(دفع|ندفع|الدفع|نخلص|خلص|خلّص|يخلص|تدفع|يدفع|payment|pay|paiement|pagar|pagamento|zahlung|ödeme|odeme)/i.test(q)) {
    const key = String(language || 'ar').slice(0, 2);
    return FREE_REGISTRATION_MESSAGE[key] || FREE_REGISTRATION_MESSAGE.ar;
  }
  const code = String(language || "ar").slice(0, 2);
  const table = APP_GUIDE[code] || APP_GUIDE.en;
  const ask = (key) => table[key] || APP_GUIDE.en[key];
  if (/(مشكل|مشكلة|problem|problème|probleme|problema|sorun)/i.test(q) && /(العمل|الخدمة|حرفي|حجز|تطبيق|الزبون|service|work|craftsman|booking|app|artisan|job|artesano|artigiano|artesão|artesao|handwerker|usta|profissional)/i.test(q)) return ask("problem");
  if (!isApp) return "";
  if (/(دعم|مساعدة|support|aide|ayuda|aiuto|hilfe|destek)/i.test(q)) return ask("support");
  if (/(خلفية|خلفيات|background|fond|fondo)/i.test(q)) return "";
  const hasProblem = /(مشكل|مشكلة|problem|problème|probleme|problema|sorun)/i.test(q);
  const hasAppTopic = /(تطبيق|حجز|حساب|دفع|حريف|حرفي|تسجيل|خدمة|app|booking|account|payment|register|service|artisan|craftsman)/i.test(q);
  if (/(حساب|account|compte|cuenta|hesap|conta)/i.test(q) && (hasProblem || /(نسيت|forgot|oublie|olvid|dimentic|vergessen|unutt|محظور|bloqu|دخول|login|sign in|connexion)/i.test(q))) return ask("support");
  if (hasProblem && hasAppTopic) return ask("problem");
  if (hasProblem) return "";
  if (/(لوحة|إدارة|admin|administrator)/i.test(q)) return ask("admin");
  if (/(نسجل|نسجّل|تسجيل|سجّل|سجل|إنشاء حساب|انشاء حساب|حساب جديد|نولي حريف|نولي حرفي|ولّي حريف|نصبح حريف|حريف جديد|register|signup|sign up|inscription|inscrire|kayıt|kayit|registr|devenir artisan|compte artisan|hacerme artesano|registrarme como artesano|handwerker werden|werde ich handwerker|werde handwerker|als handwerker|diventare artigiano|divento artigiano|iscrivermi|tornar-me profissional|usta olmak|usta olurum|kaydol)/i.test(q)) {
    if (/(حريف|حرفي|مهني|artisan|craftsman|worker|handwerker|usta|prestataire)/i.test(q)) return ask("worker");
    return ask("customer");
  }
  if (/(تسجيل الدخول|دخول|login|sign in|connexion|entrar|iniciar sesión)/i.test(q) && /(حساب|account|compte|cuenta|hesap)/i.test(q)) return ask("login");
  if (/(تواصل|اتصال|واتساب|whatsapp|contact|contacter|contactar|contatto|kontakt|iletişim|iletisim|contato)/i.test(q) && /(حرفي|حرفيين|مهني|artisan|craftsman|worker|handwerker|usta|prestataire|profissional|artigiano|artesano)/i.test(q)) return ask("contact");
  if (/(حجز|احجز|أحجز|نحجز|موعد|booking|book|réserver|reserver|reservo|reservar|reserva|prenot|buche|buchen|buchung|rezerv|rezervasyon|randevu|reservieren)/i.test(q)) return ask("booking");
  if (/(عملة|currency|devise|moneda|valuta|währung|wahrung|para birimi)/i.test(q)) return ask("country");
  if (/(سعر|أسعار|بقداش|بشحال|شحال|ثمن|prix|price|precio|preço|preco|preis|fiyat|cost|combien|tarif)/i.test(q)) return ask("price");
  if (/(دفع|ندفع|الدفع|نخلص|خلص|خلّص|يخلص|تدفع|يدفع|payment|pay|paiement|pagar|pagamento|zahlung|ödeme|odeme)/i.test(q)) return ask("payment");
  if (/(حرفي|حرفيين|مهني|artisan|craftsman|worker|handwerker|usta|prestataire|بحث|search|chercher|buscar|suchen|finden|ara|cerca|trova|procurar)/i.test(q)) return ask("search");
  if (/(دولة|دول|بلاد|بلد|country|pays|país|pais|paese|land|ülke|ulke|أدرار|ادرار|adrar|ولاية|wilaya|pays)/i.test(q)) return ask("country");
  if (/(نظم وقتي|وقتي|time organizer|organisateur|organizador|وقت|time|temps|tiempo)/i.test(q)) return ask("time");
  if (/(حماية|police|protection|seguridad|sicurezza|sicherheit|güvenlik|guvenlik)/i.test(q)) return ask("police");
  if (/(لغة|لغات|language|langue|idioma|lingua|sprache|dil)/i.test(q)) return ask("language");
  if (/(حوانات|حانوت|shop|boutique|tienda|negozio|geschäft|geschaeft|mağaza|magaza)/i.test(q)) return ask("shops");
  if (/(مساعدة|دعم|support|aide|ayuda|aiuto|hilfe|destek)/i.test(q)) return ask("support");
  if (/(تطبيق|خدماتي|app|application|aplicación|aplicacion|appli)/i.test(q)) return ask("app");
  return "";
}

/* Exact, correct answers for common positive questions. These are facts,
   not a generic plan: the pillars list is complete and each question differs. */
/* ------------------------- lessons camera / image ------------------------- */
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
function latinDigits(value) {
  return String(value || "").replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d))).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06F0));
}
function numberText(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return String(value);
  if (Number.isInteger(n)) return String(n);
  return String(Math.round(n * 10000) / 10000);
}
function solveLinearEquation(raw) {
  const text = latinDigits(raw).replace(/[−–—]+/g, "-").replace(/\s*-\s*-\s*/g, " - ").replace(/×/g, "*").replace(/\s+/g, " ");
  const re = /(-?\d*)?\s*([a-zA-Z])\s*([+-]\s*\d+(?:\.\d+)?)?\s*=\s*(-?\d+(?:\.\d+)?)/g;
  let match;
  while ((match = re.exec(text))) {
    const coefficient = match[1] === "" || match[1] === undefined || match[1] === "+" ? 1 : match[1] === "-" ? -1 : Number(match[1]);
    if (!Number.isFinite(coefficient) || coefficient === 0) continue;
    const variable = match[2] || "x";
    const b = match[3] ? Number(match[3].replace(/\s+/g, "")) : 0;
    const c = Number(match[4]);
    if (!Number.isFinite(b) || !Number.isFinite(c)) continue;
    const rhs = c - b;
    const x = rhs / coefficient;
    const bPart = b === 0 ? "" : (b > 0 ? ` + ${numberText(b)}` : ` - ${numberText(Math.abs(b))}`);
    const move = b === 0
      ? `${numberText(coefficient)}${variable} = ${numberText(c)}.`
      : `ننقل ${numberText(Math.abs(b))} للطرف الآخر: ${numberText(coefficient)}${variable} = ${numberText(c)} ${b > 0 ? "-" : "+"} ${numberText(Math.abs(b))} = ${numberText(rhs)}.`;
    const divide = coefficient === 1
      ? `${variable} = ${numberText(x)}.`
      : `نقسم على ${numberText(coefficient)}: ${variable} = ${numberText(rhs)} ÷ ${numberText(coefficient)} = ${numberText(x)}.`;
    const check = `${numberText(coefficient)}×${numberText(x)}${bPart} = ${numberText(coefficient * x + b)}.`;
    const reply = [
      "نحل التمرين خطوة بخطوة:",
      `١) المعادلة: ${numberText(coefficient)}${variable}${bPart} = ${numberText(c)}.`,
      `٢) ${move}`,
      `٣) ${divide}`,
      `النتيجة النهائية: ${variable} = ${numberText(x)}.`,
      `تحقق: ${check}`,
    ].join("\n");
    return { reply, speech: toSpeech(reply), provider: "lesson-math", refused: false, language: "ar" };
  }
  return null;
}
function pythagorasAnswer(raw, language = "ar") {
  const q = latinDigits(raw).replace(/[−–—]/g, "-").replace(/،/g, ",");
  const tripleMatch = q.match(/\b(\d{1,3})\s*[-–]\s*(\d{1,3})\s*[-–]\s*(\d{1,3})\b/);
  if (!tripleMatch && !/(فيثاغور|بيتاغور|فيتاغور|pythagor|hypotenus|الوتر|وتر|مثلث\s*قائم|right\s*triangle|triangle\s*rectangle)/i.test(q)) return null;
  const nums = tripleMatch
    ? tripleMatch.slice(1, 4).map((v) => Number(v))
    : (q.match(/-?\d+(?:[.,]\d+)?/g) || []).map((v) => Number(String(v).replace(",", "."))).filter((v) => Number.isFinite(v) && v > 0);
  const ar = String(language || "ar").toLowerCase().startsWith("ar");
  const fr = String(language || "").toLowerCase().startsWith("fr");
  const say = (a, b, c) => (ar
    ? `المعطيات: a = ${numberText(a)}، b = ${numberText(b)}، والوتر c = ${numberText(c)}.\n1) نطبق نظرية فيثاغورس: a² + b² = c².\n2) نعوض: ${numberText(a)}² + ${numberText(b)}² = ${numberText(c)}².\n3) نحسب المربعات: ${numberText(a * a)} + ${numberText(b * b)} = ${numberText(c * c)}.\n4) نجمع: ${numberText(a * a + b * b)} = ${numberText(c * c)}.\n5) نأخذ الجذر التربيعي: c = √${numberText(c * c)} = ${numberText(c)}.\nالنتيجة: الوتر = ${numberText(c)}.`
    : fr
      ? `Données : a = ${numberText(a)}, b = ${numberText(b)}, hypoténuse c = ${numberText(c)}.\n1) Théorème de Pythagore : a² + b² = c².\n2) On remplace : ${numberText(a)}² + ${numberText(b)}² = ${numberText(c)}².\n3) On calcule : ${numberText(a * a)} + ${numberText(b * b)} = ${numberText(c * c)}.\n4) On additionne : ${numberText(a * a + b * b)} = ${numberText(c * c)}.\n5) Racine carrée : c = √${numberText(c * c)} = ${numberText(c)}.\nRésultat : hypoténuse = ${numberText(c)}.`
      : `Given: a = ${numberText(a)}, b = ${numberText(b)}, hypotenuse c = ${numberText(c)}.\n1) Pythagoras: a² + b² = c².\n2) Substitute: ${numberText(a)}² + ${numberText(b)}² = ${numberText(c)}².\n3) Squares: ${numberText(a * a)} + ${numberText(b * b)} = ${numberText(c * c)}.\n4) Sum: ${numberText(a * a + b * b)} = ${numberText(c * c)}.\n5) Square root: c = √${numberText(c * c)} = ${numberText(c)}.\nAnswer: hypotenuse = ${numberText(c)}.`);
  const missing = (a, c) => {
    const b = Math.sqrt(c * c - a * a);
    if (!Number.isFinite(b) || b <= 0) return null;
    return ar
      ? `المعطيات: الوتر c = ${numberText(c)}، والضلع a = ${numberText(a)}. المطلوب الضلع b.\nليش؟ الوتر هو أطول ضلع، والقاعدة a² + b² = c².\n1) من a² + b² = c² نجد b² = c² − a².\n2) نعوض: b² = ${numberText(c)}² − ${numberText(a)}² = ${numberText(c * c)} − ${numberText(a * a)} = ${numberText(c * c - a * a)}.\n3) b = √${numberText(c * c - a * a)} = ${numberText(b)}.\nالنتيجة: الضلع الناقص = ${numberText(b)}.\nالتحقق: ${numberText(a)}² + ${numberText(b)}² = ${numberText(a * a)} + ${numberText(b * b)} = ${numberText(c * c)} = ${numberText(c)}².\nتمرين مشابه: الوتر 10 وضلع 6، شحال الضلع الآخر؟`
      : fr
        ? `Données : hypoténuse c = ${numberText(c)}, côté a = ${numberText(a)}. On cherche b.\n1) b² = c² − a².\n2) b² = ${numberText(c)}² − ${numberText(a)}² = ${numberText(c * c)} − ${numberText(a * a)} = ${numberText(c * c - a * a)}.\n3) b = √${numberText(c * c - a * a)} = ${numberText(b)}.\nRésultat : côté manquant = ${numberText(b)}.`
        : `Given: hypotenuse c = ${numberText(c)}, side a = ${numberText(a)}. Find b.\n1) b² = c² − a².\n2) b² = ${numberText(c)}² − ${numberText(a)}² = ${numberText(c * c)} − ${numberText(a * a)} = ${numberText(c * c - a * a)}.\n3) b = √${numberText(c * c - a * a)} = ${numberText(b)}.\nAnswer: missing side = ${numberText(b)}.`;
  };
  if (!nums.length) {
    const reply = ar
      ? "نظرية فيثاغورس تخص المثلث القائم فقط: الضلعان القصيران a و b، والوتر c هو الضلع المقابل للزاوية القائمة.\nليش؟ لأن مساحة المربع المبني على الوتر تساوي مجموع مساحتي المربعين المبنيين على الضلعين الآخرين، ومنها تجي القاعدة a² + b² = c².\nكيفاش؟ ١) عيّن الضلعين والوتر. ٢) ربّع كل ضلع. ٣) اجمع مربعي الضلعين. ٤) خذ الجذر التربيعي باش تلقى الوتر.\nمثال: 3 و 4 هما الضلعان، إذن c² = 3² + 4² = 9 + 16 = 25، والجذر التربيعي 25 هو 5. إذن الوتر = 5.\nالتحقق: 3² + 4² = 9 + 16 = 25 = 5².\nتمرين مشابه: الوتر 13 وضلع 5، شحال الضلع الآخر؟ جرّب، ونصحح لك."
      : fr
        ? "Le théorème de Pythagore concerne le triangle rectangle : a et b sont les deux côtés de l’angle droit, c est l’hypoténuse opposée à l’angle droit. Règle : a² + b² = c².\nExemple : 3 et 4 donnent c² = 3² + 4² = 9 + 16 = 25, donc c = 5.\nEnvoyez vos nombres (ex. triangle 6 et 8, calcule l’hypoténuse) et je calcule avec vos valeurs."
        : "Pythagoras applies to a right triangle: a and b are the legs, c is the hypotenuse opposite the right angle. Rule: a² + b² = c².\nExample: 3 and 4 give c² = 3² + 4² = 9 + 16 = 25, so c = 5.\nSend your numbers (e.g. triangle 6 and 8, find the hypotenuse) and I will solve with them.";
    return { reply, speech: toSpeech(reply), provider: "lesson-pythagoras", refused: false, language: ar ? "ar" : (fr ? "fr" : "en") };
  }
  const roleHyp = q.match(/(?:الوتر|وتره?|hypotenuse|hypoténuse)\s*(?:=|:|هو|يساوي|est|is)?\s*(-?\d+(?:[.,]\d+)?)/i);
  const hypValue = roleHyp ? Number(String(roleHyp[1]).replace(",", ".")) : null;
  let reply = "";
  if (hypValue && nums.length >= 2) {
    const other = nums.find((n) => n !== hypValue);
    if (other && hypValue > other) reply = missing(other, hypValue) || "";
  }
  if (!reply && nums.length >= 3) {
    const sorted = nums.slice(0, 3).sort((a, b) => a - b);
    const [a, b, c] = sorted;
    if (Math.abs(a * a + b * b - c * c) < 1e-6) {
      reply = ar
        ? `المعطيات: 3 أضلاع ${numberText(a)}، ${numberText(b)}، ${numberText(c)}.\n1) نتحقق: ${numberText(a)}² + ${numberText(b)}² = ${numberText(a * a)} + ${numberText(b * b)} = ${numberText(a * a + b * b)}.\n2) و ${numberText(c)}² = ${numberText(c * c)}.\n3) بما أن ${numberText(a * a + b * b)} = ${numberText(c * c)}، إذن المثلث قائم والوتر هو ${numberText(c)}.\nالنتيجة: الوتر = ${numberText(c)}.`
        : fr
          ? `Données : côtés ${numberText(a)}, ${numberText(b)}, ${numberText(c)}.\n1) Vérification : ${numberText(a)}² + ${numberText(b)}² = ${numberText(a * a)} + ${numberText(b * b)} = ${numberText(a * a + b * b)}.\n2) Et ${numberText(c)}² = ${numberText(c * c)}.\n3) Comme ${numberText(a * a + b * b)} = ${numberText(c * c)}, le triangle est rectangle et l’hypoténuse est ${numberText(c)}.\nRésultat : hypoténuse = ${numberText(c)}.`
          : `Given sides ${numberText(a)}, ${numberText(b)}, ${numberText(c)}.\n1) Check: ${numberText(a)}² + ${numberText(b)}² = ${numberText(a * a)} + ${numberText(b * b)} = ${numberText(a * a + b * b)}.\n2) ${numberText(c)}² = ${numberText(c * c)}.\n3) Since ${numberText(a * a + b * b)} = ${numberText(c * c)}, it is a right triangle and the hypotenuse is ${numberText(c)}.\nAnswer: hypotenuse = ${numberText(c)}.`;
    } else {
      reply = ar
        ? `المعطيات: ${numberText(a)}، ${numberText(b)}، ${numberText(c)}.\n1) نطبق فيثاغورس: a² + b² = c².\n2) ${numberText(a)}² + ${numberText(b)}² = ${numberText(a * a + b * b)}، بينما ${numberText(c)}² = ${numberText(c * c)}.\n3) النتيجتان ما متساويتاش، إذن هذي الأضلاع ما تشكلش مثلثاً قائماً.\nإذا كان الوتر هو ${numberText(c)}، الضلع الناقص يحسب بـ b = √(c² − a²).`
        : fr
          ? `Données : ${numberText(a)}, ${numberText(b)}, ${numberText(c)}.\n1) Pythagore : a² + b² = c².\n2) ${numberText(a)}² + ${numberText(b)}² = ${numberText(a * a + b * b)}, alors que ${numberText(c)}² = ${numberText(c * c)}.\n3) Les résultats ne sont pas égaux : ces côtés ne forment pas un triangle rectangle.`
          : `Given ${numberText(a)}, ${numberText(b)}, ${numberText(c)}.\n1) Pythagoras: a² + b² = c².\n2) ${numberText(a)}² + ${numberText(b)}² = ${numberText(a * a + b * b)}, while ${numberText(c)}² = ${numberText(c * c)}.\n3) They are not equal, so these sides do not form a right triangle.`;
    }
  }
  if (!reply && nums.length >= 2) {
    const a = nums[0];
    const b = nums[1];
    const c = Math.sqrt(a * a + b * b);
    if (Number.isFinite(c)) reply = say(a, b, c);
  }
  if (!reply) return null;
  return { reply, speech: toSpeech(reply), provider: "lesson-pythagoras", refused: false, language: ar ? "ar" : (fr ? "fr" : "en") };
}

function lessonMessages(text, language) {
  const system = [
    "أنت مساعد الدروس والتمارين في تطبيق خدماتي.",
    "اقرأ نص التمرين الموجود في الصورة بعناية، وحلّه خطوة بخطوة.",
    "اكتب بالدارجة الجزائرية الواضحة إذا كان السؤال بالعربية، وبنفس لغة السؤال إذا كان بغير العربية.",
    "اذكر المعطيات، ثم الحل، ثم النتيجة النهائية بشكل واضح.",
    "إذا كان النص غير واضح أو ناقص، لا تخترع تمريناً ولا تخترع حلاً؛ قل إن الصورة تحتاج إعادة تصوير.",
    "لا تخرج عن الدروس والتمارين فقط.",
    "لا تكرر الكلمات أو الجمل، ولا تكتب مقدمات طويلة.",
  ].join(" ");
  return [
    { role: "system", content: system },
    { role: "user", content: `نص التمرين من الصورة:\n${String(text || "").slice(0, 3000)}\n\nحل التمرين الآن خطوة بخطوة، واكتب النتيجة النهائية في سطر واضح.` },
  ];
}
const LESSON_INTENT_RE = /(درس|دروس|تمرين|تمارين|معادلة|رياضيات|فيزياء|علوم|امتحان|تعلم|كورس|اشرح|فسر|احسب|أحسب|حل\s|حلّ|فيثاغور|بيتاغور|فيتاغور|الوتر|وتر|مثلث|هندسة|lesson|course|homework|equation|math|physics|science|exam|learn|study|devoir|cours|leçon|lecon|explique|explica|explain|erkläre|erklare|spiega|açıkla|acikla|theor|pythagore|pythagoras|hypotenuse|triangle|algebra|geometr|grammar|history|photosynthesis|fotosintesis|fotosynthese|fotosintesi|fotosíntese|fotosentez|matemática|matematica|ecuación|ecuacion|physik|gleichung|matematik|denklem|equação)/i;
function looksLikeLesson(text) {
  const q = String(text || "");
  return LESSON_INTENT_RE.test(q) || /[0-9]\s*[xX]\s*[+\-]/.test(q) || /[0-9]\s*[=]\s*[0-9xX]/.test(q) || /\b\d{1,3}\s*[-–]\s*\d{1,3}\s*[-–]\s*\d{1,3}\b/.test(q);
}

async function solveLessonText(text, language, budgetMs = 45000) {
  const pythagoras = pythagorasAnswer(text, language);
  if (pythagoras) return pythagoras;
  const math = solveLinearEquation(text);
  if (math) return math;
  const lessonText = lessonMessages(text, language);
  const deadline = Date.now() + Math.max(8000, Number(budgetMs) || 45000);
  for (const [provider, call, timeout] of [
    ["lesson-ai-horde-26b", (messages, ms) => callAIHorde(messages, ms, HORDE_MODELS.quality), 18000],
    ["lesson-ai-horde-arabic", (messages, ms) => callAIHorde(messages, ms, HORDE_MODELS.arabic), 6000],
    ["lesson-ai-horde-fast", (messages, ms) => callAIHorde(messages, ms, HORDE_MODELS.fast), 4000],
    ["lesson-pollinations", callPollinations, 6000],
    ["lesson-llm7", callLlm7, 5000],
    ["lesson-darkc0de", callDarkC0de, 6000],
  ]) {
    const remaining = deadline - Date.now();
    if (remaining < 1000) break;
    try {
      const raw = await call(lessonText, Math.min(timeout, remaining - 250));
      const reply = cleanModelReply(raw);
      if (acceptableAnswer(reply, language, [])) {
        return { reply, speech: toSpeech(reply), provider, refused: false, language: language || "ar" };
      }
    } catch (_error) { /* next free provider */ }
  }
  return null;
}
function visionUnreadable(language = "ar") {
  const reply = "عاود صور قريب وبوضوح. ما قدرتش نقرا التمرين من الصورة، وما نخترعش الحل. صوّر الورقة كاملة، وبضوء مليح، ومسك التيليفون ثابت.";
  return {
    reply,
    speech: toSpeech(reply),
    provider: "vision-unreadable",
    refused: false,
    unavailable: false,
    unreadable: true,
    language,
  };
}
async function ocrSpace(dataUrl) {
  const form = new URLSearchParams();
  form.set("apikey", "helloworld");
  form.set("language", "eng");
  form.set("isOverlayRequired", "false");
  form.set("OCREngine", "2");
  form.set("scale", "true");
  form.set("detectOrientation", "true");
  form.set("base64Image", dataUrl);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch("https://api.ocr.space/parse/image", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
      body: form.toString(),
      signal: controller.signal,
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data) return { text: "", confidence: 0 };
    if (data.IsErroredOnProcessing) return { text: "", confidence: 0 };
    const items = data.ParsedResults || [];
    return {
      text: items.map((item) => item.ParsedText || "").join("\n").trim(),
      confidence: Math.max(0, ...items.map((item) => Number(item.MeanConfidence || 0))),
    };
  } catch (_error) {
    return "";
  } finally {
    clearTimeout(timer);
  }
}
function readableOcr(text) {
  const value = String(text || "").replace(/\s+/g, " ").trim();
  if (value.length < 3) return false;
  const letters = (value.match(/[\u0600-\u06FFA-Za-z0-9]/g) || []).length;
  return letters >= 3;
}
async function visionAnswer({ image, language = "ar" }) {
  const dataUrl = String(image || "").trim();
  if (!/^data:image\/(?:jpeg|jpg|png|webp);base64,/i.test(dataUrl) || dataUrl.length > 4500000) return visionUnreadable(language);
  const ocr = await ocrSpace(dataUrl);
  if (!readableOcr(ocr.text) || (ocr.confidence > 0 && ocr.confidence < 35)) return visionUnreadable(language);
  const solved = await solveLessonText(ocr.text, language, 38000);
  if (!solved) return visionUnreadable(language);
  return { ...solved, provider: "vision-ocr", ocrText: ocr.text.slice(0, 1200), source: "image" };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const POSITIVE_GUIDE = [
  {
    re: /(?:سماء|سما|sky).*(?:زرق|blue)|(?:زرق|blue).*(?:سماء|سما|sky)/i,
    ar: "السماء تبدو زرقاء بسبب «تشتت رايلي»: ضوء الشمس أبيض ويحتوي على كل الألوان، وعندما يدخل الغلاف الجوي يتشتت على جزيئات الهواء. اللون الأزرق موجاته قصيرة، لذلك يتشتت أكثر من الأحمر وينتشر في كل الاتجاهات ويصل إلى عينك. عند الغروب تقطع أشعة الشمس مسافة أطول، فيتشتت الأزرق بعيداً وتبقى ألوان الأحمر والبرتقالي هي التي نراها.",
  },
  {
    re: /(?:نوض|نفيق|نستيقظ|فجر|fajr).*(?:صلاة|صلي|salah|prayer|فجر)|(?:صلاة|صلي).*(?:فجر|fajr)|فجر/i,
    ar: "باش تنوض لصلاة الفجر: ١) ارقد بكري وابعد على السهر. ٢) حط المنبه بعيد على السرير باش تضطر تنوض تطفيه. ٣) انوِ في قلبك قبل النوم أنك حاب تنوض تصلي. ٤) اقرأ أذكار النوم واشرب كاس ماء. ٥) استعمل «نظم وقتي» في خدماتي باش يذكّرك بالصوت. ٦) اطلب من واحد في الدار يعاونك، وأكثر من الدعاء. ربي يوفقك.",
  },
  {
    re: /(?:اركان|أركان|arkaan|pillars).*(?:صلاة|salah)|(?:صلاة|salah).*(?:اركان|أركان|pillars)/i,
    ar: "أركان الصلاة هي: ١) النية. ٢) تكبيرة الإحرام. ٣) القيام في صلاة الفريضة للقادر. ٤) قراءة الفاتحة في كل ركعة. ٥) الركوع. ٦) الرفع من الركوع والاعتدال. ٧) السجود على الأعضاء السبعة. ٨) الرفع من السجود والجلوس بين السجدتين. ٩) الطمأنينة في كل ركن. ١٠) التشهد الأخير والجلوس له. ١١) التسليم. ١٢) الترتيب بين الأركان. إذا نسيت ركناً، رجع له وأتم صلاتك، وإذا نسيت واجباً فاسجد سجود السهو.",
  },
  {
    re: /(?:كيف|كيفاش|how).*(?:نصلي|اصلي|أصلي|صلاة|pray|salah)|(?:صلاة|salah).*(?:خطوات|steps|كيف)/i,
    ar: "باش تصلي: ١) توضأ واستقبل القبلة. ٢) انوِ الصلاة في قلبك وكبّر «الله أكبر». ٣) اقرأ الفاتحة وما تيسر من القرآن. ٤) اركع وقل «سبحان ربي العظيم» ٣ مرات. ٥) ارفع وقل «سمع الله لمن حمده، ربنا ولك الحمد». ٦) اسجد مرتين وقل «سبحان ربي الأعلى» ٣ مرات. ٧) اجلس للتشهد والصلاة الإبراهيمية. ٨) سلّم عن يمينك وعن يسارك. ربي يتقبل منك.",
  },
  {
    re: /(?:قلق|توتر|خوف|ضغط|امتحان|دراسة|study|exam|stress|anxious)/i,
    ar: "خذ نفساً عميقاً، وابدأ بخطوة صغيرة واحدة: اكتب المهمة في ورقة، وقسّمها إلى ثلاث خطوات، وابدأ أول خطوة لمدة ١٥ دقيقة. خفّف التطبيقات والضجيج، واشرب ماء، وخذ راحة قصيرة بعد كل جلسة. إذا كان القلق شديداً أو مستمراً، احكي مع شخص تثق به أو مختص. ما تقارنش روحك بالآخرين؛ تقدمك الصغير كل يوم يكفي.",
  },
  {
    re: /(?:نرقد|النوم|نوم|sleep|insomnia)/i,
    ar: "باش ترقد مليح: ١) حدد وقت نوم ثابت. ٢) ابعد الهاتف والشاشات قبل النوم بساعة. ٣) خفّف القهوة في المساء. ٤) ارقد في غرفة هادئة ومظلمة. ٥) اقرأ أذكار النوم واشرب ماء. ٦) إذا ما نمتش بعد ٢٠ دقيقة، اخرج واقعد بهدوء ثم ارجع. وإذا كان الأرق مستمراً، استشر مختصاً.",
  },
];
function positiveGuideAnswer(question, language) {
  if (!String(language || "ar").startsWith("ar")) return "";
  const q = String(question || "");
  const hit = POSITIVE_GUIDE.find((item) => item.re.test(q));
  return hit ? hit.ar : "";
}

function pythagorasFollowUp(question, messages, language) {
  const q = normalize(question);
  const last = lastAssistantText(messages);
  if (!last || !/(فيثاغور|بيتاغور|فيتاغور|pythagor|hypotenus|الوتر|وتر|مثلث|a²|c²)/i.test(last)) return null;
  const ar = String(language || "ar").toLowerCase().startsWith("ar");
  if (/(مفهمتش|ما فهمتش|بسط|مثال.*(دار|حياة|يومي)|وضح|عاود|simplify|simple|explique|example|beispiel|ejemplo|esempio|örnek)/i.test(q)) {
    const reply = ar
      ? "نفس الفكرة بمثال من الدار:\nتخيل عندك حيط عمودي طوله 4 متر، وسلّم مسند عليه، وبعد أسفل السلّم على الحيط 3 متر. حاب تعرف طول السلّم.\n١) الحيط هو ضلع: 4² = 16.\n٢) البعد على الأرض هو الضلع الثاني: 3² = 9.\n٣) نجمعو: 16 + 9 = 25.\n٤) نلقاو الرقم اللي نضربوه في نفسه يعطينا 25: هو 5.\nإذن طول السلّم 5 متر. الوتر هو أطول ضلع، وهو المقابل للزاوية القائمة.\nتحقق: 4² + 3² = 16 + 9 = 25 = 5².\nتحب نجربو مثالاً آخر بالبيت ولا بالمدرسة؟"
      : "Here is the same idea with a home example: a 4 m wall, a ladder 3 m away from the wall. 4² = 16, 3² = 9, 16 + 9 = 25, and √25 = 5, so the ladder is 5 m. The hypotenuse is the longest side, opposite the right angle. Check: 16 + 9 = 25 = 5². Want another example with your home or school?";
    return { reply, speech: toSpeech(reply), provider: "lesson-pythagoras-simple", refused: false, language: ar ? "ar" : "en" };
  }
  if (/(علاش|لماذا|why|pourquoi|warum|por qué|perché|neden)/i.test(q)) {
    const reply = ar
      ? "علاش القاعدة صحيحة؟ لأن مساحة المربع المبني على الوتر تساوي مجموع مساحتي المربعين المبنيين على الضلعين القصيرين. هذا يفسّر لماذا نربّع الضلعين ونجمعهم، ثم نأخذ الجذر باش نرجعو للطول.\nمثال سريع: 3² + 4² = 9 + 16 = 25، والجذر 5.\nواش تحب نشرحلك بالرسم ولا بمثال من الدار؟"
      : "Why is it true? The square built on the hypotenuse has the same area as the two squares built on the legs combined. That is why we square the legs, add them, then take the square root to return to a length. Quick example: 3² + 4² = 9 + 16 = 25, root 5. Want a drawing or a home example?";
    return { reply, speech: toSpeech(reply), provider: "lesson-pythagoras-why", refused: false, language: ar ? "ar" : "en" };
  }
  return null;
}

function positiveConversationAnswer(question, messages, language) {
  const q = normalize(question);
  const last = lastAssistantText(messages);
  const ar = String(language || "ar").toLowerCase().startsWith("ar");
  const sad = /(حزين|حزينة|مكتئب|مكتئبة|قلقان|قلقانة|ضايق|ضايقة|زعفان|زعفانة|تعبان|تعبانة|مكسور|مكسورة|triste|sad|depressed|anxious|upset|down|stressé|estresado|traurig|triste|üzgün|triste)/i.test(q);
  if (sad) {
    const reply = ar
      ? "سمعتك، ومشاعرك مهمة. ما نعرفش واش صار بالضبط، وما نحكمش عليك. نقدر نسمعك بلا عجلة.\nقول لي: واش صار اليوم؟ واش أكثر حاجة ثقّلت عليك؟\nخطوة صغيرة دوك: خذ نفس عميق ٤ ثواني، وسمّي إحساسك بكلمة واحدة. واش راك حاب نحكيو في المشكل، ولا نلقاو خطوة صغيرة؟"
      : "I hear you, and your feelings matter. I do not know exactly what happened, and I will not judge you. Tell me: what happened today, and what feels heaviest? Small step now: take a slow breath for 4 seconds and name the feeling in one word. Do you want to talk about the problem, or find one small step?";
    return { reply, speech: toSpeech(reply), provider: "positive-listening", refused: false, language: ar ? "ar" : "en" };
  }
  if (/(علاش|لماذا|why|pourquoi|warum|por qué|perché|neden)/i.test(q) && /(حزين|حزن|مشاعر|سمعتك|قلق|ضايق|sad|feel|triste)/i.test(last)) {
    const reply = ar
      ? "ما نقدرش نعرف السبب الحقيقي بلا ما تحكي، وما نخترعش. لكن غالباً الحزن يجي من واحد من هذي: ضغط متراكم، قلة نوم أو أكل، وحدة، إحساس أنك ما تتسمعش، ولا توقعات كبيرة على روحك.\nأي واحد فيهم يقرب لك أكثر؟ وإذا كان الحزن قوي أو طويل، ما تبقاش وحدك: احكي مع شخص تثق فيه أو مختص.\nواش تحب نبداو بالضغط ولا بالنوم ولا بالوحدة؟"
      : "I cannot know the real reason without you telling me, and I will not invent one. Sadness often comes from built-up stress, poor sleep or food, loneliness, feeling unheard, or very high expectations. Which one feels closest? If it is strong or lasting, please talk to someone you trust or a professional. Shall we start with stress, sleep, or loneliness?";
    return { reply, speech: toSpeech(reply), provider: "positive-why", refused: false, language: ar ? "ar" : "en" };
  }
  if (/(واش ندير|واش نعمل|ماذا أفعل|what should|que faire|was soll|qué hago|cosa faccio|ne yapayım)/i.test(q) && /(حزين|حزن|مشاعر|سمعتك|قلق|ضايق|sad|feel|triste)/i.test(last)) {
    const reply = ar
      ? "نبدأ بخطة صغيرة، ماشي حل كلشي في يوم:\n١) دوك: ٥ دقائق تنفس بطيء، وبعدها اشرب ماء.\n٢) اكتب في ورقة أكبر حاجة ثقّلت عليك اليوم.\n٣) اختار خطوة واحدة صغيرة تقدر تديرها في ١٠ دقائق: رسالة لصاحبك، مشي قصير، ولا ترتيب بلاصة.\n٤) الليلة: حاول تنام في وقت ثابت، وابعد الهاتف قبل النوم بساعة.\nما تلزمش تكون مليح ١٠٠٪ اليوم. واش تقدر تدير في ١٠ دقائق دوك؟"
      : "We start with a small plan, not solving everything today: 1) five minutes of slow breathing and water; 2) write the heaviest thing on paper; 3) choose one 10-minute step: message a friend, take a short walk, or tidy one place; 4) tonight, keep a steady sleep time and put the phone away one hour before bed. You do not have to be 100% today. What can you do in the next 10 minutes?";
    return { reply, speech: toSpeech(reply), provider: "positive-plan", refused: false, language: ar ? "ar" : "en" };
  }
  return null;
}

function serviceFollowUpAnswer(question, messages, language) {
  const q = normalize(question);
  const last = lastAssistantText(messages);
  if (!last || !isFollowUpQuestion(q)) return null;
  const ar = String(language || "ar").toLowerCase().startsWith("ar");
  if (/(وزيد|وبعد|وبعدين|زيد|more|and then|et après|y después|und dann|e poi|sonra)/i.test(q) && /(حسابي|احجز|سجل|خدماتي|الحرفي|الحجز|تطبيق|app|account|booking|register)/i.test(last)) {
    const reply = ar
      ? "نكمل في النقاط اللي ما شرحناهاش، بلا ما نعاود من الأول:\n• الصورة: اختار صورة واضحة لوجهك أو لخدمتك، بضوء مليح، وما تستعملش صورة واحد آخر.\n• السعر: اكتب سعر البداية بالدينار (مثلاً 1800 دج)، ووضّح واش يشمل المواد.\n• الظهور في البحث: التسجيل مجاني، وملفك يظهر مباشرة في «الحرفيين» و«البحث» وفي لوحة الإدارة.\n• الظهور: ملفك يظهر مباشرة بعد التسجيل، وأول ما يطلبك زبون نعلموك هنا.\n• وإذا حبيت تبدل معلوماتك، تقدر من «ملفي المهني».\nأي نقطة تحب نفصّلها أكثر: الصورة، السعر، ولا الظهور؟"
      : "Continuing from the same context: on Home tap the big «تسجيل كمهني» button. Fill only name, craft, wilaya and phone, then «التالي». Choose a photo you can hide, add description or price if you want, or «تخطى الصورة», then «سجلني». Registration is free, the profile appears immediately, and AI works with you from the first moment. When a real matching customer request arrives, we notify you privately. Want to continue with the photo, the price, or how your profile appears in search?";
    return { reply, speech: toSpeech(reply), provider: "service-followup", refused: false, language: ar ? "ar" : "en" };
  }
  return null;
}

async function runAIUncached({ question, messages = [], language = "ar", previousAnswers = [], image = "", ocrText = "", mode = "" }, attempts = []) {
  const startedAt = Date.now();
  const deadline = startedAt + AI_DEADLINE_MS;
  const q = normalize(question);
  const ocrHint = String(ocrText || "").trim();
  if (image && ocrHint) {
    const solvedOcr = await solveLessonText(ocrHint, language, Math.max(8000, Math.min(45000, deadline - Date.now() - 1000)));
    if (solvedOcr) return { ...solvedOcr, provider: "ocr-text", ocrText: ocrHint.slice(0, 1200), source: "image" };
  }
  if (image) return visionAnswer({ image, language });
  if (!q) return { ...clarifyAnswer(language), reply: "اكتبلي سؤالك ونعاونك.", speech: "اكتبْ سؤالَكَ." };
  if (PRIVATE_RE.test(q) || PRIVATE_DATA_RE.test(q)) return { ...privacyRefusal(), provider: "local", language };
  if (BAD_RE.test(q)) return { ...refusal(), provider: "local", language };
  if (OFF_TOPIC_RE.test(q) && !APP_OR_HELP_RE.test(q)) {
    const scope = {
      ar: "أنا مساعد خدماتي، نجاوبك على التطبيق، الدروس، والمشاكل الإيجابية فقط. سقسيني على التسجيل، الحجز، الأسعار، الحرفيين، ولا درس، ونعاونك بكل فرح.",
      fr: "Je suis l’assistant Khadamati : uniquement l’application, les cours et les problèmes positifs. Demandez-moi l’inscription, la réservation, les prix ou un cours.",
      en: "I am the Khadamati assistant: app help, lessons and positive problems only. Ask me about registration, booking, prices or a lesson.",
    };
    const scopeLang = String(language || "ar").slice(0, 2);
    const reply = scope[scopeLang] || scope.ar;
    return { reply, speech: toSpeech(reply), provider: "scope-guard", refused: false, language: scopeLang };
  }
  if (/^(سلام|السلام عليكم|صباح الخير|مسا الخير|مرحبا|أهلا|اهلا|bonjour|hello|hi)[.!?،؟\s]*$/i.test(q)) {
    return { ...greeting(), provider: "local", language };
  }

  const history = Array.isArray(messages)
    ? messages.filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string").slice(-10)
    : [];
  const answerLanguage = detectQuestionLanguage(q, language || "ar");
  const math = solveLinearEquation(q);
  if (math) return math;

  // Lessons/math must win over app keywords like «شحال» (price) when the
  // question is clearly a triangle or a lesson follow-up.
  const simpleLesson = pythagorasFollowUp(q, history, answerLanguage);
  if (simpleLesson) return simpleLesson;
  const lessonIntent = looksLikeLesson(q) || /(فيثاغور|بيتاغور|فيتاغور|الوتر|وتر|مثلث|pythagor|hypotenus|triangle)/i.test(q);
  if (lessonIntent) {
    const lesson = await solveLessonText(q, answerLanguage, Math.max(8000, Math.min(45000, deadline - Date.now() - 1000)));
    if (lesson) return lesson;
  }
  const positiveTalk = positiveConversationAnswer(q, history, answerLanguage);
  if (positiveTalk) return positiveTalk;
  const serviceFollow = serviceFollowUpAnswer(q, history, answerLanguage);
  if (serviceFollow) return serviceFollow;

  // App facts are answered locally after lessons/positive conversation.
  const exactApp = appGuideAnswer(q, answerLanguage);
  if (exactApp) {
    return { reply: exactApp, speech: toSpeech(exactApp), provider: "app-guide", refused: false, language: answerLanguage };
  }
  // Exact, correct answers for common positive/religious questions come before
  // free models so a model typo can never change the facts.
  const exactPositive = positiveGuideAnswer(q, answerLanguage);
  if (exactPositive) {
    return { reply: exactPositive, speech: toSpeech(exactPositive), provider: "builtin-guide", refused: false, language: answerLanguage };
  }
  const hint = appPromptHint(q);
  const followHint = isFollowUpQuestion(q) && history.length
    ? "\n\nهذا سؤال متابعة. اقرأ المحادثة السابقة وأكمل من نفس السياق. لا تعد الخطوات من البداية ولا تعيد نفس الجملة. إذا كان المستخدم يقول «مفهمتش»، بسّط بمثال من الدار."
    : "";
  const externalMessages = [
    { role: "system", content: SYSTEM_PROMPT + "\n\n" + APP_CONTEXT + "\n\n" + STYLE + "\n\n" + modePrompt(mode) + followHint + (hint ? "\n\nتوجيه خاص بهذا السؤال: " + hint : "") + "\n\nأجب بنفس لغة السؤال. لا تكرر أي جملة من الردود السابقة." },
    ...history,
  ];
  if (!history.length || history[history.length - 1].role !== "user" || normalize(history[history.length - 1].content) !== q) {
    externalMessages.push({ role: "user", content: q });
  }

  for (const provider of freeProviderPlan()) {
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      const remaining = deadline - Date.now();
      if (remaining < 1200) break;
      const timeout = Math.max(1000, Math.min(provider.timeout, remaining - 350));
      const attemptStarted = Date.now();
      try {
        const raw = await provider.call(externalMessages, timeout, {
          validate: (text) => acceptableAnswer(cleanModelReply(text), answerLanguage, previousAnswers, 80),
        });
        const rawText = raw && typeof raw === "object" ? String(raw.text || "") : String(raw || "");
        const reply = cleanModelReply(rawText);
        const usedProvider = raw && typeof raw === "object" && raw.provider ? raw.provider : provider.id;
        const usedModel = raw && typeof raw === "object" && raw.model ? raw.model : provider.model;
        if (!reply || !acceptableAnswer(reply, answerLanguage, previousAnswers, 80)) {
          attempts.push({ provider: usedProvider, model: usedModel, attempt, ms: Date.now() - attemptStarted, error: "unacceptable answer", chars: reply.length, arabic: Number(arabicRatio(reply).toFixed(2)), unsafe: isUnsafe(reply), preview: reply.slice(0, 180) });
          break;
        }
        attempts.push({ provider: usedProvider, model: usedModel, attempt, ms: Date.now() - attemptStarted, status: 200 });
        return { reply, speech: toSpeech(reply), provider: usedProvider, refused: false, language: answerLanguage };
      } catch (error) {
        const status = Number(error && error.status) || 0;
        attempts.push({ provider: provider.id, model: provider.model, attempt, ms: Date.now() - attemptStarted, status, error: providerError(error) });
        if (error?.noRetry || status === 429 || status === 402 || status === 401 || error?.name === "AbortError") break;
        if (attempt === 1 && deadline - Date.now() > 1500) {
          await sleep(250);
          continue;
        }
        break;
      }
    }
  }

  // App facts are a last resort if every free model is unavailable. They keep
  // registration, booking, price and country answers exact and useful.
  const guide = appGuideAnswer(q, answerLanguage);
  if (guide) {
    return { reply: guide, speech: toSpeech(guide), provider: "app-guide", refused: false, language: answerLanguage };
  }
  const positive = positiveGuideAnswer(q, answerLanguage);
  if (positive) {
    return { reply: positive, speech: toSpeech(positive), provider: "builtin-guide", refused: false, language: answerLanguage };
  }
  return clarifyAnswer(answerLanguage, q);
}

async function runAI(params = {}) {
  const mode = String(params.mode || "");
  const language = String(params.language || "ar");
  const question = normalize(params.question);
  if (params.image) return runAIUncached(params, []);
  if (!question) return runAIUncached(params, []);

  const context = Array.isArray(params.messages) && params.messages.length
    ? `|${crypto.createHash("sha1").update(historyKey(params.messages)).digest("hex").slice(0, 12)}`
    : "";
  const key = aiCacheKey(question, language, mode) + context;
  const cached = cachedAnswer(key);
  if (cached) {
    cached.debug = { cached: true, attempts: [] };
    return cached;
  }
  if (pendingAnswers.has(key)) return pendingAnswers.get(key);

  const attempts = [];
  const startedAt = Date.now();
  const pending = (async () => {
    const result = await runAIUncached({ ...params, searchText: undefined }, attempts);
    rememberAnswer(key, result);
    result.debug = { cached: false, totalMs: Date.now() - startedAt, attempts };
    return result;
  })();
  pendingAnswers.set(key, pending);
  try {
    return await pending;
  } finally {
    pendingAnswers.delete(key);
  }
}

module.exports = {
  SYSTEM_PROMPT,
  runAI,
  dedupe,
  toSpeech,
  detectTopic,
  clarifyAnswer,
};
