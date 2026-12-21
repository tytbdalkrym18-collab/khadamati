"use strict";

const SYSTEM_PROMPT = `أنت مساعد إيجابي، تجاوب غير على الصوالح الملاح والمفيدة: الدين الصحيح، الصحة، الدراسة، الخدمة، العائلة، الأخلاق، حل المشاكل بالخير.
إذا سقساك على حاجة خايبة ولا حرام ولا تضر الناس: ما تجاوبش عليها، قول بالدارجة بلطف: هذي ما نقدرش نعاونك فيها، بصح نقدر نعاونك في حاجة مليحة، واقترح موضوع مليح.
No bad words ever. Encouraging nice words.`;

const STYLE = `اكتب الجواب بالعربية/الدارجة فقط. ممنوع أي كلمة إنجليزية وممنوع تترجم السؤال. ابدأ فوراً بالجواب، بلا مقدمة وبلا تحية وبلا شرح لما ستفعله.
أجب مباشرة على سؤال المستخدم بالدارجة الجزائرية (أو بنفس لغة السؤال إذا كانت غير عربية)، بمعلومة صحيحة أولاً ثم خطوات عملية قصيرة.
جاوب على السؤال المحدد بالضبط، ماشي على موضوع عام.
مثال على الشكل المطلوب فقط: إذا سأل «كيفاش نسجل كحريف؟» اكتب خطوات مرقمة: «حسابي» ← «إنشاء حساب» ← الاسم والبريد وكلمة المرور ← «حساب حريف» ← «ملفي المهني»: الاسم، الهاتف، الدولة، المدينة، المهنة، السعر، واتساب ← «تسجيل خدمتي». الزبون مجاني، والحريف يدفع مبلغاً صغيراً واحداً عند أول دخول فقط إذا فعّل المسؤول الدفع. إذا سأل «كيفاش نوض لصلاة الفجر؟» اذكر: النوم بكري، المنبه بعيد على السرير، التوضّي قبل النوم، النية، ضوء خفيف، وعدم تأجيل المنبه. إذا سأل على الحفظ اذكر: تقسيم الدرس، التكرار المتباعد، الاختبار الذاتي، وشرح الدرس بصوتك. إذا سأل «راني حزين» اذكر: التنفّس، الكلام مع شخص ثقة، الحركة، النوم، وطلب مساعدة مختص إذا استمر الحزن.
لا تبدأ بتحية إذا كانت المحادثة ماشية. لا تعد السؤال. لا تكرر نفس الجملة أو نفس الكلمة. لا تعطي خطة عامة إذا كان السؤال محدداً. لا تذكر كلمة المرور أو أسرار الإدارة أو بيانات خاصة. لا تقترح أي شيء حرام أو مؤذٍ. كن مشجعاً وهادئاً.`;

const BAD_RE = /(?:^|\b)(fuck|shit|bitch|bastard|asshole|sex|porn|nude|rape|drugs?|cocaine|heroin|weapon|bomb|kill|murder|steal|rob|hack|scam|fraud|cheat)(?:\b|$)|(?:قحب|شرموط|زبي|طيز|سكس|(?:^|[\s،,.!?])عري(?:[\s،,.!?]|$)|اغتصاب|مخدرات|كوكايين|هيروين|سلاح|قنبلة|قتل|اقتل|سرق|سرقة|نهب|اختراق|هاك|(?:^|[\s،,.!?])نصب(?:[\s،,.!?]|$)|احتيال|(?:^|[\s،,.!?])غش(?:[\s،,.!?]|$)|انتحار|ننتحر|نقتل|عنف|تهديد|شتم|(?:^|[\s،,.!?])سب(?:[\s،,.!?]|$))/i;
const PRIVATE_RE = /(?:admin|administrator|password|passwd|token|api[ -]?key|secret|private key|كلمة\s*(?:ال)?سر|باسورد|رمز\s*(?:ال)?دخول|أسرار|مفاتيح|توكن)/i;

const APP_CONTEXT = `معلومات تطبيق خدماتي الصحيحة: التطبيق عربي أولاً ويدعم كل اللغات والعملات و250 دولة. الزبون مجاني 100%. الحجز مجاني للزبون. الحرفي يدفع مبلغاً صغيراً واحداً عند أول دخول فقط إذا فعّل المسؤول الدفع (حسب الإعداد، عادة 100 دج)؛ الحرفي غير المدفوع يبقى مخفياً ولا يستعمل الذكاء الاصطناعي. أدرار تظهر داخل الجزائر فقط. لوحة الإدارة منفصلة، ولا تُذكر كلمة مرورها أبداً.`;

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
  if (/(صحة|مرض|ألم|الم|نوم|تعب|قلق|ضغط|حزن|خوف|وحدة|غضب|توتر|نفسي|طبيب|دواء)/i.test(q)) return "health";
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

function appAnswer(question, history) {
  const intent = detectAppIntent(question);
  const repeated = history.filter((m) => m.role === "assistant").some((m) => /تطبيق خدماتي|الحجز|السعر|التسجيل/.test(m.content));
  const intro = repeated ? "نكملو في نفس موضوع التطبيق بلا ما نعاودو نفس الكلام." : "";
  if (intent === "register") {
    return {
      reply: [
        intro,
        "باش تسجل كحرفي في خدماتي:",
        "1) من الرئيسية اضغط «حسابي» ثم «إنشاء حساب»، واختار «حرفي».",
        "2) عمّر الاسم، رقم الهاتف، الولاية، الحرفة، وصف الخدمة، والصورة.",
        "3) أكّد التسجيل؛ أول دخول فقط فيه دفعة صغيرة وحدة (100 دج حسب إعدادات الإدارة).",
        "4) بعد الدفع يظهر حسابك للحرفيين والزبائن، وتقدر تستعمل الذكاء الاصطناعي.",
        "إذا ما خلصتش الدفعة الأولى، الحساب يبقى مخفي وما يظهرش في البحث.",
      ].filter(Boolean).join("\n"),
      speech: "للتسجيلِ كحرفيٍّ، ادخلْ إلى حسابي، ثم إنشاءَ حسابٍ، واخترْ حرفياً. املأِ الاسمَ والهاتفَ والولايةَ والحرفةَ ووصفَ الخدمةِ. أولُّ دخولٍ فقط فيهِ دفعةٌ صغيرةٌ واحدةٌ. بعدَ الدفعِ يظهرُ حسابُكَ، وتستطيعُ استعمالَ الذكاءِ الاصطناعيِّ.",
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
        "4) ما تدفعش أي مبلغ خارج التطبيق قبل ما تشوف الخدمة وتتفق.",
        "5) إذا الحساب يبان مشبوه، ما تتعاملش معاه وبلّغ من Police AI.",
      ].filter(Boolean).join("\n"),
      speech: "لاختيارِ حرفيٍّ ثقةٍ، انظرْ إلى التقييمِ وعددِ المراجعاتِ. اقرأْ وصفَ الخدمةِ والمدينةَ. تواصلْ معَهُ قبلَ الحجزِ، واسألْ عن السعرِ والوقتِ. لا تدفعْ خارجَ التطبيقِ قبلَ الاتفاقِ. إذا بدا الحسابُ مشبوهاً، فلا تتعاملْ معَهُ وبلِّغْ من بوليسِ الذكاءِ الاصطناعيِّ.",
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
        "الحجز للزبون مجاني؛ ما تدفعش للتطبيق.",
      ].filter(Boolean).join("\n"),
      speech: "لحجزِ حرفيٍّ، اخترِ الحرفيَّ المناسبَ، ثم اضغطْ احجزِ الآن. املأِ الاسمَ والهاتفَ والعنوانَ والتاريخَ والوقتَ. أكِّدِ الحجزَ، وسيصلكَ رقمُ متابعةٍ. الحجزُ للزبونِ مجانيٌّ.",
    };
  }
  if (intent === "price") {
    return {
      reply: [
        intro,
        "السعر يختلف حسب الحرفة والولاية، وكل حرفي كاتب سعرو في ملفو قبل الحجز.",
        "الزيارة عندنا كتبدا من حوالي 1800 دج في الأمثلة المتوفرة، وتزيد حسب الخدمة.",
        "الزبون ما يدفعش للتطبيق؛ الحرفي هو اللي يخلص أول دخول فقط دفعة صغيرة (100 دج حسب إعدادات الإدارة).",
      ].filter(Boolean).join("\n"),
      speech: "السعرُ يختلفُ حسبَ الحرفةِ والولايةِ، وكلُّ حرفيٍّ يكتبُ سعرَهُ في ملفِهِ. الزبونُ لا يدفعُ للتطبيقِ. الحرفيُّ يدفعُ أولَ دخولٍ فقط دفعةً صغيرةً.",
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
      reply: [
        intro,
        "مساعد الدروس موجود في نفس صفحة الذكاء الاصطناعي.",
        "اضغط زر «حل الدروس والتمارين»، واكتب التمرين بالأرقام، وهو يحلّه معاك خطوة بخطوة.",
        "أنا هنا نعاونك في الصوالح الإيجابية: الوقت، الصلاة، الصحة، الدراسة، الخدمة، والعائلة.",
      ].filter(Boolean).join("\n"),
      speech: "مساعدُ الدروسِ موجودٌ في نفسِ صفحةِ الذكاءِ الاصطناعيِّ. اضغطْ زرَّ حلِّ الدروسِ والتمارينِ، واكتبِ التمرينَ بالأرقامِ. وأنا هنا لمساعدتِكَ في الأمورِ الإيجابيةِ.",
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
    reply: "هذي ما نقدرش نعاونك فيها، بصح نقدر نعاونك في حاجة مليحة. تحب نحكيو على تنظيم الوقت، الصلاة، الدراسة، الخدمة، ولا العائلة؟",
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

function localAnswer(question, history) {
  const q = normalize(question);
  if (!q) return refusal();
  if (/^(سلام|السلام عليكم|صباح الخير|مسا الخير|مرحبا|أهلا|اهلا|bonjour|hello|hi)[.!?،؟\s]*$/i.test(q)) return greeting();
  if (PRIVATE_RE.test(q)) return privacyRefusal();
  if (BAD_RE.test(q)) return refusal();

  const fact = answerFact(q);
  if (fact) return fact;

  const topic = detectTopic(q);
  const previousTopic = lastAssistantTopic(history);
  if (topic === "app") return appAnswer(q, history);
  if (!TOPICS[topic]) {
    const repeated = history.some((m) => m.role === "user" && normalize(m.content) === q);
    return {
      reply: [
        repeated ? "سقسيت نفس السؤال، نعطيك زاوية أخرى." : "نسمعك، وهذا جواب مباشر:",
        "حدد المشكل في جملة واحدة، واختار أصغر خطوة تقدر تديرها اليوم.",
        "قسّم المشكل إلى جزئين: واش تقدر تتحكم فيه، وواش خارج عن يدك.",
        "دير خطوة صغيرة واحدة الآن، وسجّل واش تبدّل.",
        "إذا حبست، قولي وين بالضبط ونقسمو أكثر.",
      ].join("\n"),
      speech: "أسمعُكَ. حدِّدِ المشكلةَ في جملةٍ واحدةٍ، واخترْ أصغرَ خطوةٍ تستطيعُ تنفيذَها اليومَ. قسِّمِ المشكلةَ إلى ما تستطيعُ التحكمَ فيهِ وما لا تستطيعُ. نفِّذْ خطوةً صغيرةً الآنَ، ولاحِظْ ما تغيَّرَ.",
    };
  }

  const data = TOPICS[topic];
  const steps = pickSteps(topic, history);
  const repeated = history.some((m) => m.role === "user" && normalize(m.content) === q);
  const continuation = previousTopic === topic || repeated;
  const intro = continuation
    ? `نكملو من ${TOPIC_LABEL[topic]} بلا ما نعاودو نفس الكلام.`
    : data.first;
  const close = data.close;
  const speechSteps = data.speech.filter((line) => !history.some((m) => m.role === "assistant" && normalize(m.content).includes(normalize(line))));
  return {
    reply: [intro, ...steps.map((step, index) => `${index + 1}) ${step}`), close].join("\n"),
    speech: [data.first, ...(speechSteps.length ? speechSteps : data.speech.slice().reverse()), close].join(" "),
    topic,
  };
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
  }, 10000);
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
  }, 8000);
  return data?.choices?.[0]?.message?.content || "";
}

async function callLlm7(messages) {
  const data = await fetchJson("https://api.llm7.io/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      model: "mistral-Nemo-Instruct-2407",
      messages,
      temperature: 0.7,
      max_tokens: 520,
    }),
  }, 8000);
  return data?.choices?.[0]?.message?.content || "";
}

/* Higher-quality free fallback: public Llama-3 8B Gradio chat Space (no key). */
async function callLlama3Space(messages) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 22000);
  try {
    const prompt = messages.map((m) => `${m.role}: ${m.content}`).join("\n");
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
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const prompt = messages.map((m) => `${m.role}: ${m.content}`).join("\n");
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

function isUnsafe(text) {
  return BAD_RE.test(text) || PRIVATE_RE.test(text);
}

function isDuplicate(text, previousAnswers) {
  const normalized = normalize(text).replace(/[^\u0600-\u06FFA-Za-z0-9]+/g, " ").toLowerCase();
  return previousAnswers.some((answer) => {
    const other = normalize(answer).replace(/[^\u0600-\u06FFA-Za-z0-9]+/g, " ").toLowerCase();
    return normalized && other && normalized === other;
  });
}

function acceptableAnswer(text, language, previousAnswers) {
  const value = normalize(text);
  if (value.length < 20 || isUnsafe(value) || isDuplicate(value, previousAnswers)) return false;
  if (String(language || "ar").startsWith("ar") && arabicRatio(value) < 0.25) return false;
  return true;
}

function busyAnswer(language) {
  return {
    reply: "المساعد راهو مشغول، عاود بعد شوية.",
    speech: "المساعدُ راهو مشغولٌ، عاودْ بعدَ شويةٍ.",
    provider: "busy",
    unavailable: true,
    refused: false,
    language,
  };
}

async function runAI({ question, messages = [], language = "ar", previousAnswers = [] }) {
  const q = normalize(question);
  if (!q) return { ...busyAnswer(language), reply: "اكتبلي سؤالك ونعاونك.", speech: "اكتبْ سؤالَكَ." };
  if (PRIVATE_RE.test(q)) return { ...privacyRefusal(), provider: "local", language };
  if (BAD_RE.test(q)) return { ...refusal(), provider: "local", language };
  if (/^(سلام|السلام عليكم|صباح الخير|مسا الخير|مرحبا|أهلا|اهلا|bonjour|hello|hi)[.!?،؟\s]*$/i.test(q)) {
    return { ...greeting(), provider: "local", language };
  }

  const history = Array.isArray(messages)
    ? messages.filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string").slice(-10)
    : [];
  const externalMessages = [
    { role: "system", content: SYSTEM_PROMPT + "\n\n" + APP_CONTEXT + "\n\n" + STYLE },
    ...history,
  ];
  if (!history.length || history[history.length - 1].role !== "user" || normalize(history[history.length - 1].content) !== q) {
    externalMessages.push({ role: "user", content: q });
  }

  for (const [provider, call] of [["pollinations", callPollinations], ["airforce", callAirforce], ["llm7", callLlm7], ["llama3-space", callLlama3Space], ["huggingface-space", callHfSpace]]) {
    try {
      const raw = await call(externalMessages);
      const reply = dedupe(raw);
      if (acceptableAnswer(reply, language, previousAnswers)) {
        return { reply, speech: toSpeech(reply), provider, refused: false, language };
      }
    } catch (_error) {
      /* the next free provider gets a chance */
    }
  }

  return busyAnswer(language);
}

module.exports = {
  SYSTEM_PROMPT,
  runAI,
  localAnswer,
  dedupe,
  toSpeech,
  detectTopic,
};
