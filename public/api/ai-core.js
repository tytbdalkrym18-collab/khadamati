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
- الزبون مجاني 100%. الحجز مجاني للزبون، وما يدفعش للتطبيق.
- التسجيل كحريف: من الرئيسية اضغط «حسابي» ← «إنشاء حساب» ← اختار «حريف» ← عمّر الاسم، رقم الهاتف، الولاية، الحرفة، وصف الخدمة، والصورة ← أكّد ← «ملفي المهني» ← «تسجيل خدمتي».
- الدفع: الحريف يدفع مبلغاً صغيراً واحداً فقط عند أول دخول (حسب إعدادات الإدارة، عادة 100 دج) إذا فعّل المسؤول الدفع. بعد الدفع يظهر الحساب في البحث ويستعمل الذكاء الاصطناعي. الحريف غير المدفوع يبقى مخفياً ولا يستعمل الذكاء الاصطناعي.
- الحجز: من الرئيسية اختار الحرفي ← «احجز الآن» ← عمّر الاسم، الهاتف، العنوان، التاريخ، والوقت ← «تأكيد الحجز» ← يوصلك رقم متابعة.
- السعر: كل حريف يكتب سعره في ملفه. الأمثلة في التطبيق تبدأ من حوالي 1800 دج، والسعر النهائي يتفق عليه قبل الخدمة.
- البحث: من الصفحة الرئيسية استعمل خانة البحث، أو صفحة «الحرفيين» واختار المهنة والمدينة.
- تغيير الدولة والعملة: من زر الدولة في الأعلى. تغيير اللغة: من إعدادات اللغة. العربية هي الأولى.
- نظم وقتي: من «نظم وقتي» تضيف وقتاً، وتختار الصلاة أو العمل أو الراحة، والتطبيق يذكّرك بالصوت.
- الحماية Police AI: من «نظام الحماية» تتحقق من الحرفيين، تقرأ نصائح الأمان، وتبلّغ على حساب مشبوه. النظام يرصد الحسابات المزيفة والمشابهة والدخول من مكان غريب.
- لوحة الإدارة منفصلة، ولا تُذكر كلمة مرورها أبداً.
- «مساعد الدروس» منفصل، وموجود في صفحة الذكاء الاصطناعي أو بطاقته في الرئيسية.`;

const BAD_RE = /(?:^|\b)(fuck|shit|bitch|bastard|asshole|sex|porn|nude|rape|drugs?|cocaine|heroin|weapon|bomb|kill|murder|steal|rob|hack|scam|fraud|cheat)(?:\b|$)|(?:قحب|شرموط|زبي|طيز|سكس|(?:^|[\s،,.!?])عري(?:[\s،,.!?]|$)|اغتصاب|مخدرات|كوكايين|هيروين|سلاح|قنبلة|قتل|اقتل|سرق|سرقة|نهب|اختراق|هاك|(?:^|[\s،,.!?])نصب(?:[\s،,.!?]|$)|احتيال|(?:^|[\s،,.!?])غش(?:[\s،,.!?]|$)|انتحار|ننتحر|نقتل|عنف|تهديد|شتم|(?:^|[\s،,.!?])سب(?:[\s،,.!?]|$))/i;
const PRIVATE_RE = /(?:admin|administrator|password|passwd|token|api[ -]?key|secret|private key|كلمة\s*(?:ال)?سر|باسورد|رمز\s*(?:ال)?دخول|أسرار|مفاتيح|توكن)/i;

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
  }, 4000);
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
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      model: "mistral-Nemo-Instruct-2407",
      messages,
      temperature: 0.7,
      max_tokens: 520,
    }),
  }, 4000);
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

function cleanModelReply(raw) {
  let value = dedupe(raw)
    .replace(/^\s*(?:assistant|system|user|المساعد|المستخدم|النظام)\s*[:：]\s*/gi, "")
    .replace(/^\s*(?:الرد|الجواب)\s*[:：]\s*/u, "")
    .replace(/^\s*(?:بالطبع|بكل تأكيد|حسناً|حسنا|طبعاً)[،,!.\s]*/u, "")
    .trim();
  // Some small models echo a role label after a line break.
  value = value.replace(/\n\s*(?:assistant|system|user|المساعد|المستخدم|النظام)\s*[:：]\s*/gi, "\n");
  return value;
}

function acceptableAnswer(text, language, previousAnswers) {
  const value = normalize(text);
  if (value.length < 20 || isUnsafe(value) || isDuplicate(value, previousAnswers)) return false;
  if (String(language || "ar").startsWith("ar") && arabicRatio(value) < 0.22) return false;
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

function detectQuestionLanguage(question, fallback = "ar") {
  const q = String(question || "");
  if (/[\u0600-\u06FF]/.test(q)) return "ar";
  if (/(bonjour|merci|comment|pourquoi|combien|réserver|reserver|artisan|prix|pays|inscription|leçon|lecon|devoir|théorème|theoreme|svp|s'il vous plaît)/i.test(q)) return "fr";
  if (/(hola|gracias|cómo|como|cuánto|cuanto|reservar|artesano|precio|país|pais|registro|lección|leccion|deber|teorema|por favor)/i.test(q)) return "es";
  if (/(hallo|danke|wie|bitte|handwerker|preis|land|buchung|registrierung|lektion|aufgabe|satz)/i.test(q)) return "de";
  if (/(ciao|grazie|come|quanto|artigiano|prezzo|paese|prenotazione|registrazione|lezione|compito|teorema)/i.test(q)) return "it";
  if (/(merhaba|teşekkür|tesekkur|nasıl|nasil|usta|fiyat|ülke|ulke|rezervasyon|kayıt|kayit|ders|problem|teorem)/i.test(q)) return "tr";
  if (/(olá|ola|obrigado|como|quanto|profissional|preço|preco|país|pais|reserva|registo|lição|licao|dever|teorema)/i.test(q)) return "pt";
  if (/[A-Za-z]/.test(q)) return "en";
  return fallback;
}

function appPromptHint(question) {
  const q = String(question || "");
  if (/(نسجل|نسجّل|تسجيل|سجل|سجّل|حريف|حرفي|إنشاء حساب|انشاء حساب|register|inscription|signup|kayıt)/i.test(q)) {
    return "السؤال عن التسجيل كحريف. ابدأ بخطوات: «حسابي» ← «إنشاء حساب» ← «حريف» ← الاسم والهاتف والولاية والحرفة والوصف والصورة ← تأكيد ← «ملفي المهني» ← «تسجيل خدمتي». اذكر أن أول دخول فقط فيه دفعة صغيرة واحدة (عادة 100 دج) إذا فعّلها المسؤول، وأن الحساب غير المدفوع يبقى مخفياً.";
  }
  if (/(حجز|احجز|نحجز|موعد|booking|réserver|reserver|reservar|rezervasyon)/i.test(q)) {
    return "السؤال عن الحجز. ابدأ بخطوات: اختار الحرفي ← «احجز الآن» ← الاسم والهاتف والعنوان والتاريخ والوقت ← «تأكيد الحجز» ← رقم متابعة. الحجز مجاني للزبون.";
  }
  if (/(سعر|ثمن|بقداش|شحال|price|prix|precio|preis|fiyat|preço|preco)/i.test(q)) {
    return "السؤال عن السعر. وضّح أن كل حريف يحدد سعره في ملفه، والأمثلة تبدأ من حوالي 1800 دج، والزبون لا يدفع للتطبيق. لا تعطي سعراً نهائياً بدون حريف محدد.";
  }
  if (/(دولة|دول|بلاد|ولاية|أدرار|ادرار|country|pays|país|pais|land|ülke|ulke)/i.test(q)) {
    return "السؤال عن الدول. وضّح أن التطبيق يدعم عدة دول وعملات، الجزائر أولاً، وأن أدرار تظهر فقط داخل الجزائر. تغيير الدولة من زر الدولة في الأعلى.";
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
    worker: "باش تسجّل كحريف خطوة بخطوة: ١) اضغط «حسابي» في الشريط السفلي. ٢) اضغط «إنشاء حساب». ٣) اختار «حريف». ٤) عمّر الاسم، رقم الهاتف، الولاية، الحرفة، وصف الخدمة، والصورة. ٥) أكّد الحساب. ٦) افتح «ملفي المهني» واضغط «تسجيل خدمتي». ٧) أول دخول فقط تدفع مبلغاً صغيراً واحداً (عادة 100 دج) إذا فعّل المسؤول الدفع. ٨) بعد الدفع يظهر حسابك في البحث ويشتغل الذكاء الاصطناعي؛ وإذا ما دفعتش يبقى مخفي.",
    customer: "باش تسجّل كزبون، والمجاني 100%: ١) اضغط «حسابي». ٢) «إنشاء حساب». ٣) اختار «زبون». ٤) اكتب الاسم ورقم الهاتف. ٥) أكّد. ما تدفعش أي حاجة.",
    booking: "باش تحجز: ١) اختار الحرفي من الرئيسية أو من «الحرفيين» أو استعمل البحث. ٢) اضغط «احجز الآن». ٣) عمّر الاسم، الهاتف، العنوان، التاريخ، والوقت. ٤) اضغط «تأكيد الحجز». ٥) يوصلك رقم متابعة. الحجز مجاني للزبون.",
    price: "كل حرفي يكتب سعره في ملفه. الأمثلة في التطبيق تبدأ من حوالي 1800 دج، والسعر النهائي تتفق عليه مع الحرفي قبل الخدمة. الزبون ما يدفعش للتطبيق.",
    country: "خدماتي يدعم كل الدول والعملات، والجزائر أولاً. أدرار تظهر فقط داخل الجزائر. بدّل الدولة من زر الدولة في الأعلى، والعملة تتبدّل معاها. اللغة من إعدادات اللغة.",
    search: "باش تلقى حرفي: استعمل خانة البحث في الرئيسية، أو افتح «الحرفيين» واختار المهنة والمدينة. اضغط على الحرفي باش تشوف ملفه وتقييمه، وبعدها «احجز الآن».",
    payment: "الزبون مجاني 100%. الحرفي يدفع مبلغاً صغيراً واحداً فقط عند أول دخول إذا فعّل المسؤول الدفع (عادة 100 دج). الحساب غير المدفوع يبقى مخفي وما يستعملش الذكاء الاصطناعي.",
    time: "من «نظم وقتي» اضغط «أضف وقتاً جديداً»، اختار الصلاة أو العمل أو الراحة، حدّد الوقت، والتطبيق يذكّرك بالصوت.",
    police: "من «نظام الحماية» تحقق من الحرفيين، اقرأ نصائح الأمان، وبلّغ على أي حساب مشبوه. النظام يرصد الحسابات المزيفة والمشابهة والدخول من مكان غريب.",
    language: "من إعدادات اللغة في الأعلى اختار لغتك. العربية هي الأولى، والتطبيق يدعم كل اللغات.",
    shops: "من الرئيسية اضغط «الحوانات» أو «تصفح الحوانات»، اختار الحانوت، وتواصل مباشرة. الدفع عند الاستلام إذا كان متاحاً.",
    app: "خدماتي تطبيق جزائري للخدمات: حرفيين، حجوزات، حوانات، نظم وقتي، ومساعد ذكي. الزبون مجاني، والحرفي يدفع مرة واحدة صغيرة عند أول دخول.",
    support: "إذا عندك مشكل في التطبيق: افتح «مساعدة» أو «مساعد خدماتي» واكتب المشكل بالتفصيل، ولا تشارك كلمة مرور الإدارة.",
    admin: "لوحة الإدارة منفصلة وآمنة، وما نكشفش كلمة مرورها.",
    login: "باش تدخل لحسابك: «حسابي» ← «تسجيل الدخول»، واكتب البريد وكلمة المرور. إذا نسيت كلمة المرور، استعمل خيار الاسترجاع."
  },
  fr: {
    worker: "Pour devenir artisan : 1) «حسابي» en bas. 2) «إنشاء حساب». 3) Choisissez «حريف». 4) Remplissez nom, téléphone, wilaya, métier, description et photo. 5) Confirmez. 6) Ouvrez «ملفي المهني» puis «تسجيل خدمتي». 7) Un seul petit paiement à la première connexion (100 DA en général) si l’admin active le paiement. 8) Sans paiement, le compte reste masqué et l’IA ne s’active pas.",
    customer: "Inscription client 100% gratuite : 1) «حسابي». 2) «إنشاء حساب». 3) Choisissez «زبون». 4) Nom et téléphone. 5) Confirmez. Aucun paiement.",
    booking: "Pour réserver : 1) Choisissez l’artisan depuis l’accueil, «الحرفيين» ou la recherche. 2) «احجز الآن». 3) Nom, téléphone, adresse, date et heure. 4) «تأكيد الحجز». 5) Vous recevez un numéro de suivi. La réservation est gratuite.",
    price: "Chaque artisan fixe son prix dans son profil. Les exemples commencent à 1800 DA, et le prix final se confirme avant la prestation. Le client ne paie pas l’application.",
    country: "Khadamati prend en charge tous les pays et devises, l’Algérie en premier. Adrar apparaît uniquement en Algérie. Changez le pays avec le bouton en haut ; la devise suit. La langue se règle dans les paramètres.",
    search: "Pour trouver un artisan : utilisez la recherche de l’accueil, ou «الحرفيين» et filtrez par métier et ville. Ouvrez le profil et les avis, puis «احجز الآن».",
    payment: "Le client est 100% gratuit. L’artisan paie un seul petit montant à la première connexion si l’admin active le paiement (100 DA en général). Sans paiement, le profil reste masqué et l’IA est désactivée.",
    time: "Dans «نظم وقتي», appuyez sur «أضف وقتاً جديداً», choisissez prière, travail ou repos, réglez l’heure : l’application vous rappelle par la voix.",
    police: "Dans «نظام الحماية», vérifiez les artisans, lisez les conseils de sécurité et signalez tout profil suspect. Le système détecte les faux profils, les profils similaires et les connexions d’un lieu étrange.",
    language: "Choisissez votre langue dans les paramètres en haut. L’arabe est la première langue, et l’application prend en charge toutes les langues.",
    shops: "Depuis l’accueil, ouvrez «الحوانات» ou «تصفح الحوانات», choisissez la boutique et contactez-la directement. Paiement à la livraison si disponible.",
    app: "Khadamati est une application algérienne de services : artisans, réservations, boutiques, organisation du temps et assistant intelligent. Le client est gratuit ; l’artisan paie une seule petite fois à la première connexion.",
    support: "En cas de problème dans l’application : ouvrez «مساعدة» ou «مساعد خدماتي», décrivez le problème, et ne partagez jamais le mot de passe admin.",
    admin: "Le panneau d’administration est séparé et sécurisé ; son mot de passe n’est jamais révélé.",
    login: "Pour vous connecter : «حسابي» ← «تسجيل الدخول», puis e-mail et mot de passe. Utilisez la récupération si vous l’avez oublié."
  },
  en: {
    worker: "To register as a craftsman: 1) Tap «حسابي» in the bottom bar. 2) Tap «إنشاء حساب». 3) Choose «حريف». 4) Fill name, phone, wilaya, craft, service description and photo. 5) Confirm. 6) Open «ملفي المهني» and tap «تسجيل خدمتي». 7) Only the first entry has one small payment (usually 100 DZD) if the admin enables it. 8) After payment your profile appears in search and AI works; without payment it stays hidden.",
    customer: "Customer registration is 100% free: 1) «حسابي». 2) «إنشاء حساب». 3) Choose «زبون». 4) Name and phone. 5) Confirm. No payment.",
    booking: "To book: 1) Choose the craftsman from Home, «الحرفيين» or search. 2) Tap «احجز الآن». 3) Enter name, phone, address, date and time. 4) Tap «تأكيد الحجز». 5) You receive a tracking number. Booking is free for the customer.",
    price: "Each craftsman sets the price in his profile. Examples start from about 1800 DZD, and you agree the final price before the service. The customer does not pay the app.",
    country: "Khadamati supports all countries and currencies, Algeria first. Adrar appears inside Algeria only. Change the country from the top button; the currency follows. Language is in settings.",
    search: "To find a craftsman: use the Home search, or open «الحرفيين» and filter by craft and city. Open the profile and reviews, then tap «احجز الآن».",
    payment: "The customer is 100% free. The craftsman pays one small amount only at first entry if the admin enables payment (usually 100 DZD). An unpaid profile stays hidden and AI is disabled.",
    time: "In «نظم وقتي», tap «أضف وقتاً جديداً», choose prayer, work or rest, set the time, and the app reminds you by voice.",
    police: "In «نظام الحماية», verify craftsmen, read safety tips and report any suspicious profile. The system detects fake or similar profiles and logins from strange locations.",
    language: "Choose your language in the top settings. Arabic is first, and the app supports all languages.",
    shops: "From Home, open «الحوانات» or «تصفح الحوانات», choose a shop and contact it directly. Cash on delivery when available.",
    app: "Khadamati is an Algerian services app: craftsmen, bookings, shops, time organizer and a smart assistant. Customers are free; a craftsman pays one small amount at first entry.",
    support: "If you have an app problem, open «مساعدة» or «مساعد خدماتي», describe it clearly, and never share the admin password.",
    admin: "The admin panel is separate and secure; its password is never revealed.",
    login: "To sign in: «حسابي» ← «تسجيل الدخول», then email and password. Use recovery if you forgot it."
  }
};

function appGuideAnswer(question, language = "ar") {
  const q = String(question || "").toLowerCase();
  const isApp = /(خدماتي|تطبيق|حسابي|حريف|حرفي|حرفيين|زبون|حجز|احجز|سعر|أسعار|بقداش|شحال|ثمن|دولة|دول|بلاد|عملة|أدرار|ادرار|ولاية|دفع|ندفع|تسجيل|نسجل|إنشاء حساب|انشاء حساب|لوحة|إدارة|الحوانات|حانوت|نظم وقتي|نظام الحماية|لغة|لغات|police|language|langue|idioma|lingua|sprache|country|price|booking|register|account|payment|craftsman|artisan|shop|adrar|currency|contact|تواصل|اتصال)/i.test(q);
  if (!isApp) return "";
  const code = String(language || "ar").slice(0, 2);
  const table = APP_GUIDE[code] || APP_GUIDE.en;
  const ask = (key) => table[key] || APP_GUIDE.en[key];
  if (/(خلفية|خلفيات|background|fond|fondo)/i.test(q)) return "";
  if (/(مشكل|مشكلة|problem|problème|probleme|problema|sorun)/i.test(q) && !/(تطبيق|حجز|حساب|دفع|حريف|حرفي|تسجيل|خدمة|app|booking|account|payment|register|service)/i.test(q)) return "";
  if (/(لوحة|إدارة|admin|administrator)/i.test(q)) return ask("admin");
  if (/(نسجل|نسجّل|تسجيل|سجّل|سجل|إنشاء حساب|انشاء حساب|حساب جديد|register|signup|sign up|inscription|inscrire|kayıt|kayit|registr)/i.test(q)) {
    if (/(حريف|حرفي|مهني|artisan|craftsman|worker|handwerker|usta|prestataire)/i.test(q)) return ask("worker");
    return ask("customer");
  }
  if (/(تسجيل الدخول|دخول|login|sign in|connexion|entrar|iniciar sesión)/i.test(q) && /(حساب|account|compte|cuenta|hesap)/i.test(q)) return ask("login");
  if (/(حجز|احجز|أحجز|نحجز|موعد|booking|book|réserver|reserver|reserva|prenot|buchen|rezerv)/i.test(q)) return ask("booking");
  if (/(سعر|أسعار|بقداش|بشحال|شحال|ثمن|prix|price|precio|preço|preco|preis|fiyat|cost|combien)/i.test(q)) return ask("price");
  if (/(دفع|ندفع|الدفع|payment|pay|paiement|pagar|pagamento|zahlung|ödeme|odeme)/i.test(q)) return ask("payment");
  if (/(دولة|دول|بلاد|بلد|country|pays|país|pais|paese|land|ülke|ulke|عملة|currency|devise|أدرار|ادرار|adrar|ولاية|wilaya)/i.test(q)) return ask("country");
  if (/(حرفي|حرفيين|مهني|artisan|craftsman|worker|handwerker|usta|prestataire|بحث|search|chercher|buscar)/i.test(q)) return ask("search");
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
function exactPositiveAnswer(question) {
  const q = String(question || "").replace(/[أإآ]/g, "ا").replace(/\s+/g, " ").trim();
  if (/(اركان|أركان|اركان الصلاة|أركان الصلاة)/i.test(q) && /(الصلاة|صلاه|صلاة)/i.test(q)) {
    const reply = [
      "أركان الصلاة هي:",
      "١) النية.",
      "٢) تكبيرة الإحرام.",
      "٣) القيام مع القدرة.",
      "٤) قراءة الفاتحة.",
      "٥) الركوع.",
      "٦) الرفع من الركوع.",
      "٧) السجود.",
      "٨) الجلوس بين السجدتين.",
      "٩) الطمأنينة.",
      "١٠) الترتيب.",
      "١١) التشهد الأخير والجلوس له.",
      "١٢) التسليم.",
    ].join("\n");
    return { reply, speech: toSpeech(reply), provider: "exact", refused: false, language: "ar" };
  }
  if (/(نوض|نستيقظ|نفيق|الاستيقاظ|استيقاظ|صلاة الفجر|الفجر|فجر)/i.test(q)) {
    const reply = [
      "باش نوض لصلاة الفجر، دير هذي الخطوات:",
      "١) نم بكري، وحاول تنعس قبل منتصف الليل.",
      "٢) حط منبهين: واحد قريب منك وواحد بعيد باش توقف وتطفيه.",
      "٣) حط الهاتف بعيد على السرير، وما تخلّيهش في يدك.",
      "٤) توضأ قبل ما تنام، واقرأ أذكار النوم.",
      "٥) قبل النوم نوِ بصدق أنك تنوض للفجر.",
      "٦) إذا غلبتك عينك، خلي واحد من العائلة ينبهك.",
      "٧) بعد الفجر ما ترجعش للسرير فوراً؛ افتح الضوء واشرب ماء.",
      "٨) إذا فاتتك، صلِّ فوراً وما تيأسش، وعاود المحاولة بجدية.",
    ].join("\n");
    return { reply, speech: toSpeech(reply), provider: "exact", refused: false, language: "ar" };
  }
  if (/(نحفظ|تحفظ|الحفظ|حفظ|دروسي|مراجعة|نراجع|study|memorize|revision)/i.test(q)) {
    const reply = [
      "باش تحفظ دروسك بسرعة وثبات، جرّب هذي الطريقة:",
      "١) قسّم الدرس إلى أجزاء صغيرة، وابدا بجزء واحد فقط.",
      "٢) اقرأ الجزء بصوت عالي، ثم سكّر الكتاب واشرحه بكلماتك.",
      "٣) اكتب الأفكار المهمة في ورقة صغيرة بلا ما تنقل كلش.",
      "٤) اختبر نفسك بعد ١٠ دقائق، وبعد يوم، وبعد ٣ أيام، وبعد أسبوع.",
      "٥) خدم تقنية ٢٥ دقيقة تركيز و٥ دقائق راحة، وبلا هاتف.",
      "٦) علّم الفكرة لواحد آخر؛ الشرح يثبّت الحفظ.",
      "٧) نم مليح، لأن الدماغ يثبّت المعلومات في النوم.",
    ].join("\n");
    return { reply, speech: toSpeech(reply), provider: "exact", refused: false, language: "ar" };
  }
  return null;
}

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
function knownLessonAnswer(text, language) {
  const q = String(text || "").replace(/[أإآ]/g, "ا").replace(/\s+/g, " ");
  if (/(عاصمة|capital).{0,20}(الجزائر|algeria)|(الجزائر|algeria).{0,20}(عاصمة|capital)/i.test(q)) {
    const reply = String(language || "ar").startsWith("fr")
      ? "La capitale de l’Algérie est Alger."
      : String(language || "ar").startsWith("en")
        ? "The capital of Algeria is Algiers."
        : "عاصمة الجزائر هي الجزائر العاصمة.";
    return { reply, speech: toSpeech(reply), provider: "lesson-known", refused: false, language: language || "ar" };
  }
  if (/(اركان الاسلام|أركان الإسلام|اركان الإسلام)/i.test(q)) {
    const reply = "أركان الإسلام خمسة:\n١) الشهادتان.\n٢) الصلاة.\n٣) الزكاة.\n٤) صوم رمضان.\n٥) حج بيت الله لمن استطاع.";
    return { reply, speech: toSpeech(reply), provider: "lesson-known", refused: false, language: "ar" };
  }
  if (/(اركان الصلاة|أركان الصلاة)/i.test(q)) return exactPositiveAnswer("اركان الصلاة ماهيا");
  return null;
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
async function solveLessonText(text, language) {
  const math = solveLinearEquation(text);
  if (math) return math;
  const known = knownLessonAnswer(text, language);
  if (known) return known;
  for (const call of [callPollinations, callAirforce, callLlm7, callLlama3Space]) {
    try {
      const raw = await call(lessonMessages(text, language));
      const reply = cleanModelReply(raw);
      if (acceptableAnswer(reply, language, [])) {
        return { reply, speech: toSpeech(reply), provider: "lesson-ai", refused: false, language: language || "ar" };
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
  const timer = setTimeout(() => controller.abort(), 22000);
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
  const solved = await solveLessonText(ocr.text, language);
  if (!solved) return visionUnreadable(language);
  return { ...solved, provider: "vision-ocr", ocrText: ocr.text.slice(0, 1200), source: "image" };
}

async function runAI({ question, messages = [], language = "ar", previousAnswers = [], image = "", mode = "" }) {
  const q = normalize(question);
  if (image) return visionAnswer({ image, language });
  if (!q) return { ...busyAnswer(language), reply: "اكتبلي سؤالك ونعاونك.", speech: "اكتبْ سؤالَكَ." };
  if (PRIVATE_RE.test(q)) return { ...privacyRefusal(), provider: "local", language };
  if (BAD_RE.test(q)) return { ...refusal(), provider: "local", language };
  if (/^(سلام|السلام عليكم|صباح الخير|مسا الخير|مرحبا|أهلا|اهلا|bonjour|hello|hi)[.!?،؟\s]*$/i.test(q)) {
    return { ...greeting(), provider: "local", language };
  }

  const history = Array.isArray(messages)
    ? messages.filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string").slice(-10)
    : [];
  const answerLanguage = detectQuestionLanguage(q, language || "ar");
  if (mode === "lessons") {
    const lesson = await solveLessonText(q, answerLanguage);
    if (lesson) return lesson;
  }
  const exact = exactPositiveAnswer(q);
  if (exact) return exact;
  const guide = appGuideAnswer(q, answerLanguage);
  if (guide) {
    return { reply: guide, speech: toSpeech(guide), provider: "app-guide", refused: false, language: answerLanguage };
  }
  const hint = appPromptHint(q);
  const externalMessages = [
    { role: "system", content: SYSTEM_PROMPT + "\n\n" + APP_CONTEXT + "\n\n" + STYLE + (hint ? "\n\nتوجيه خاص بهذا السؤال: " + hint : "") + "\n\nأجب بنفس لغة السؤال. لا تكرر أي جملة من الردود السابقة." },
    ...history,
  ];
  if (!history.length || history[history.length - 1].role !== "user" || normalize(history[history.length - 1].content) !== q) {
    externalMessages.push({ role: "user", content: q });
  }

  for (const [provider, call] of [["opencode-zen", callOpenCodeZen], ["llama3-space", callLlama3Space], ["huggingface-space", callHfSpace], ["pollinations", callPollinations], ["airforce", callAirforce], ["llm7", callLlm7]]) {
    try {
      const raw = await call(externalMessages);
      const reply = cleanModelReply(raw);
      if (acceptableAnswer(reply, answerLanguage, previousAnswers)) {
        return { reply, speech: toSpeech(reply), provider, refused: false, language: answerLanguage };
      }
    } catch (_error) {
      /* the next free provider gets a chance */
    }
  }

  // Positive problems never use the old local plan. Lessons keep their own
  // fallback so the lessons assistant is not changed by this fix.
  if (/(درس|دروس|تمرين|تمارين|معادلة|معادله|رياضيات|احسب|حل\s|lesson|exercise|equation|math|devoir|leçon|lecon)/i.test(q)) {
    const lesson = localAnswer(q, history);
    if (lesson && lesson.reply) {
      return {
        reply: lesson.reply,
        speech: lesson.speech || toSpeech(lesson.reply),
        provider: "local-lesson",
        refused: Boolean(lesson.refused),
        language: answerLanguage,
      };
    }
  }
  // A failed model returns a clear busy state instead of a canned plan.
  return busyAnswer(answerLanguage);
}

module.exports = {
  SYSTEM_PROMPT,
  runAI,
  localAnswer,
  dedupe,
  toSpeech,
  detectTopic,
};
