/* ==========================================================================
   Khadamati · legendary mobile layer
   Adds a first-screen service assistant, a polished chat sheet, a background
   picker, spoken answers (free Web Speech), and mobile self-healing.
   The original app, the lessons assistant, and the admin interface stay intact.
   ========================================================================== */
(() => {
  "use strict";

  const MUTED_KEY = "khadamati.muted";
  const HOME_SCROLL_KEY = "khadamati.homeScrolled.v1";
  const LOCALES = {
    ar: "ar-DZ", fr: "fr-FR", en: "en-US", es: "es-ES",
    de: "de-DE", it: "it-IT", tr: "tr-TR", pt: "pt-PT",
  };

  /* Exact, localized app knowledge. This is used only for app questions
     (registration, booking, prices, countries, payment, worker search, time,
     protection, language, shops, support). Lessons and personal problems stay
     with the real AI. */
  const GUIDE = {
    ar: {
      worker: "باش تسجّل كحرفي خطوة بخطوة: ١) من الرئيسية اضغط الزر الكبير «تسجيل كمهني». ٢) عمّر ٤ خانات فقط: الاسم، المهنة (اكتب أي مهنة تحبها)، الولاية، ورقم الهاتف. ٣) اضغط «التالي». ٤) اختار صورة تقدر تخفيها، ولا اضغط «تخطى الصورة». ٥) اضغط «سجلني». ٦) ملفك يبان للزبائن فوراً، والذكاء الاصطناعي يخدم معاك. ٧) التسجيل مجاني، ورقم هاتفك ما يبانش للناس. أول ما يوصلك أول طلب زبون حقيقي، تدفع مبلغ صغير مرة واحدة فقط باش يوصلك اسمه ورقمه؛ إذا ما خلصتوش يبقى ملفك مخفي بلا AI، والمسؤول يقدر يوقف الدفع كامل. ٨) تقدر تكمل الوصف والسعر من «حسابي» أو «ملفي المهني». أول ما يلقى لك زبون حقيقي مطابق نعلموك هنا. الزبون مجاني ١٠٠٪.",
      customer: "باش تسجّل كزبون: ١) من الرئيسية اضغط «أنا زبون». ٢) عمّر الاسم، الولاية، رقم الهاتف (والبريد اختياري). ٣) اضغط «التالي». ٤) اضغط «تخطى الصورة» ولا «سجلني». حسابك مجاني وما تحتاجش دفع. مرحبا بيك.",
      booking: "باش تحجز: ١) إذا ما عندكش حساب، اضغط «حسابي» ← «تسجيل الدخول» أو «إنشاء حساب» (مجاني للزبائن). ٢) افتح «الحرفيين» من الشريط السفلي أو استعمل البحث. ٣) اختار الخدمة والمدينة، واضغط على بطاقة الحرفي ثم «احجز الآن». ٤) اكتب اسمك، رقم هاتفك، العنوان، التاريخ والوقت، وملاحظات إذا حبيت. ٥) اضغط «تأكيد الحجز»، ويوصلك رقم متابعة. الحجز مجاني للزبون ١٠٠٪.",
      price: "السعر يحدده كل حرفي في ملفه، ويختلف حسب الخدمة والمدينة. الحجز مجاني للزبون، والسعر النهائي تتفق عليه مع الحرفي قبل الخدمة.",
      country: "خدماتي يدعم كل الدول والعملات، والجزائر أولاً. أدرار تظهر فقط داخل الجزائر. بدّل الدولة من زر الدولة في الأعلى، والعملة تتبدّل معاها. اللغة من إعدادات اللغة.",
      search: "باش تلقى حرفي: استعمل خانة البحث في الرئيسية، أو افتح «الحرفيين» واختار المهنة والمدينة. اضغط على الحرفي باش تشوف ملفه وتقييمه، وبعدها «احجز الآن».",
      payment: "التسجيل والظهور مجانيون. أول ما يوصلك أول طلب زبون حقيقي مطابق، نعلموك: «لقينا لك زبون، خلص مبلغ صغير مرة واحدة فقط باش نبعثولك اسمو ورقمو». اسم الزبون ورقمه وتفاصيل الطلب يبقاو مخفيين حتى تأكيد الدفع أو تأكيد المسؤول. إذا ما خلصتوش يبقى ملفك مخفي بلا AI. المسؤول يقدر يوقف الدفع كامل.",
      time: "من «نظم وقتي» اضغط «أضف وقتاً جديداً»، اختار الصلاة أو العمل أو الراحة، حدّد الوقت، والتطبيق يذكّرك بالصوت.",
      police: "من «نظام الحماية» تحقق من الحرفيين، اقرأ نصائح الأمان، وبلّغ على أي حساب مشبوه. النظام يرصد الحسابات المزيفة والمشابهة والدخول من مكان غريب.",
      language: "من إعدادات اللغة في الأعلى اختار لغتك. العربية هي الأولى، والتطبيق يدعم كل اللغات.",
      shops: "من الرئيسية اضغط «الحوانات» أو «تصفح الحوانات»، اختار الحانوت، وتواصل مباشرة وتفق معاه على التفاصيل.",
      app: "خدماتي تطبيق جزائري للخدمات: حرفيين، حجوزات، حوانات، نظم وقتي، ومساعد ذكي. التسجيل مفتوح، وملفك يبان للزبائن. أول ما يطلبك زبون نعلموك هنا.",
      support: "إذا عندك مشكل في التطبيق: افتح «مساعدة» أو «مساعد خدماتي» واكتب المشكل بالتفصيل، ولا تشارك كلمة مرور الإدارة.",
      serviceProblem: "إذا عندك مشكل مع حرفي: ١) افتح ملف الحرفي وتواصل معه من التطبيق ووضّح المشكل. ٢) إذا ما وصلتش لحل، افتح «نظام الحماية / Police AI» وقدّم بلاغاً باسم الحرفي ووصف المشكل. ٣) ما تدفعش أي مبلغ خارج التطبيق، وما تشاركش كلمة المرور ولا رمز التحقق. ٤) فريق المسؤول يراجع البلاغ ويتخذ الإجراء.",
      admin: "لوحة الإدارة منفصلة وآمنة، وما نكشفش كلمة مرورها.",
      login: "باش تدخل لحسابك: «حسابي» ← «تسجيل الدخول»، واكتب البريد وكلمة المرور. إذا نسيت كلمة المرور، استعمل خيار الاسترجاع."
    },
    fr: {
      worker: "Pour devenir artisan : 1) «حسابي» en bas. 2) «إنشاء حساب» : nom complet, e-mail et mot de passe. 3) Après connexion, ouvrez «حسابي» puis «ملفي المهني». 4) Choisissez «التسجيل كحرفي» / compte artisan. 5) Remplissez téléphone, pays, wilaya/ville, métier, prix, WhatsApp, description et photo si vous voulez. 6) Acceptez les conditions puis «تسجيل خدمتي». 7) L’inscription est gratuite et le le profil apparaît après paiement si l’admin active les frais d’entrée. 8) Votre profil est visible pour les clients, bienvenue.",
      customer: "Inscription client 100% gratuite : 1) «حسابي». 2) «إنشاء حساب». 3) Choisissez «زبون». 4) Nom et téléphone. 5) Confirmez. Bienvenue.",
      booking: "Pour réserver : 1) Choisissez l’artisan depuis l’accueil, «الحرفيين» ou la recherche. 2) «احجز الآن». 3) Nom, téléphone, adresse, date et heure. 4) «تأكيد الحجز». 5) Vous recevez un numéro de suivi. La réservation est gratuite.",
      price: "Chaque artisan fixe son prix dans son profil. Les exemples commencent à 1800 DA, et le prix final se confirme avant la prestation. Le client ne paie pas l’application.",
      country: "Khadamati prend en charge tous les pays et devises, l’Algérie en premier. Adrar apparaît uniquement en Algérie. Changez le pays avec le bouton en haut ; la devise suit. La langue se règle dans les paramètres.",
      search: "Pour trouver un artisan : utilisez la recherche de l’accueil, ou «الحرفيين» et filtrez par métier et ville. Ouvrez le profil et les avis, puis «احجز الآن».",
      payment: "Inscription, navigation et réservation gratuites. Le client ne paie pas l’application. L’artisan paie un petit montant une seule fois à sa première entrée si l’admin active le paiement ; avant le paiement son profil reste masqué et l’IA désactivée, après il devient visible et l’IA fonctionne. Aucun paiement répété.",
      time: "Dans «نظم وقتي», appuyez sur «أضف وقتاً جديداً», choisissez prière, travail ou repos, réglez l’heure : l’application vous rappelle par la voix.",
      police: "Dans «نظام الحماية», vérifiez les artisans, lisez les conseils de sécurité et signalez tout profil suspect. Le système détecte les faux profils, les profils similaires et les connexions d’un lieu étrange.",
      language: "Choisissez votre langue dans les paramètres en haut. L’arabe est la première langue, et l’application prend en charge toutes les langues.",
      shops: "Depuis l’accueil, ouvrez «الحوانات» ou «تصفح الحوانات», choisissez la boutique et contactez-la directement. Paiement à la livraison si disponible.",
      app: "Khadamati est une application algérienne de services : artisans, réservations, boutiques, organisation du temps et assistant intelligent. Le client est gratuit ; l’artisan s’inscrit gratuitement et paie un petit montant une seule fois à sa première entrée si l’admin active le paiement.",
      support: "En cas de problème dans l’application : ouvrez «مساعدة» ou «مساعد خدماتي», décrivez le problème, et ne partagez jamais le mot de passe admin.",
      serviceProblem: "Pour un problème de plomberie ou autre service : 1) Décrivez le problème (fuite, bouchon, électricité...) et la ville. 2) Ouvrez «الحرفيين» ou la recherche, choisissez le métier et la ville. 3) Ouvrez le profil et appuyez sur «احجز الآن», puis remplissez nom, téléphone, adresse et heure. 4) En cas de problème avec un artisan, ouvrez «نظام الحماية / Police AI» et signalez nom, numéro et description. Ne partagez jamais un mot de passe.",
      admin: "Le panneau d’administration est séparé et sécurisé ; son mot de passe n’est jamais révélé.",
      login: "Pour vous connecter : «حسابي» ← «تسجيل الدخول», puis e-mail et mot de passe. Utilisez la récupération si vous l’avez oublié."
    },
    en: {
      worker: "To register as a craftsman: 1) From Home tap «تسجيل كمهني». 2) Fill 4 fields: name, craft, wilaya and phone. 3) «التالي». 4) Add a photo or tap «تخطى الصورة». 5) «سجلني». 6) Your profile appears to customers immediately and AI works with you. 7) No payment at registration. 8) Complete your profile later from «حسابي». Customers are 100% free.",
      customer: "Customer registration is 100% free: 1) «حسابي». 2) «إنشاء حساب». 3) Choose «زبون». 4) Name and phone. 5) Confirm. Welcome.",
      booking: "To book: 1) Choose the craftsman from Home, «الحرفيين» or search. 2) Tap «احجز الآن». 3) Enter name, phone, address, date and time. 4) Tap «تأكيد الحجز». 5) You receive a tracking number. Booking is free for the customer.",
      price: "Each craftsman sets the price in his profile. Examples start from about 1800 DZD, and you agree the final price before the service. The customer does not pay the app.",
      country: "Khadamati supports all countries and currencies, Algeria first. Adrar appears inside Algeria only. Change the country from the top button; the currency follows. Language is in settings.",
      search: "To find a craftsman: use the Home search, or open «الحرفيين» and filter by craft and city. Open the profile and reviews, then tap «احجز الآن».",
      payment: "Registration, visibility and AI are free. There is no payment at registration. When a real matching customer request is found, we privately tell you: «لقينا لك زبون، خلص مبلغ صغير باش نبعثولك اسمو ورقمو». Customer name, number and details stay locked until payment or admin confirmation. The admin can turn payment off completely.",
      time: "In «نظم وقتي», tap «أضف وقتاً جديداً», choose prayer, work or rest, set the time, and the app reminds you by voice.",
      police: "In «نظام الحماية», verify craftsmen, read safety tips and report any suspicious profile. The system detects fake or similar profiles and logins from strange locations.",
      language: "Choose your language in the top settings. Arabic is first, and the app supports all languages.",
      shops: "From Home, open «الحوانات» or «تصفح الحوانات», choose a shop and contact it directly. Cash on delivery when available.",
      app: "Khadamati is an Algerian services app: craftsmen, bookings, shops, time organizer and a smart assistant. Registration, visibility and AI are free. There is no payment at registration. When a real matching customer request is found, we privately tell you: «لقينا لك زبون، خلص مبلغ صغير باش نبعثولك اسمو ورقمو». Customer name, number and details stay locked until payment or admin confirmation. The admin can turn payment off completely.",
      support: "If you have an app problem, open «مساعدة» or «مساعد خدماتي», describe it clearly, and never share the admin password.",
      serviceProblem: "For a plumbing or service problem: 1) Describe the problem (leak, blockage, electricity...) and your city. 2) Open «الحرفيين» or search, choose the trade and city. 3) Open the worker profile and tap «احجز الآن», then fill name, phone, address and time. 4) If the problem is with a worker, open «نظام الحماية / Police AI» and report name, phone and description. Never share a password.",
      admin: "The admin panel is separate and secure; its password is never revealed.",
      login: "To sign in: «حسابي» ← «تسجيل الدخول», then email and password. Use recovery if you forgot it."
    },
    es: {
      worker: "Para registrarte como artesano: 1) «حسابي» abajo. 2) «إنشاء حساب»: nombre, correo y contraseña. 3) Tras entrar, abre «حسابي» y luego «ملفي المهني». 4) Elige «التسجيل كحرفي» / cuenta de artesano. 5) Rellena teléfono, país, provincia/ciudad, oficio, precio, WhatsApp, descripción y foto opcional. 6) Acepta las condiciones y pulsa «تسجيل خدمتي». 7) El registro es gratis y el perfil aparece de inmediato. 8) Tu perfil es visible para los clientes, bienvenido.",
      customer: "Registro de cliente 100% gratis: 1) «حسابي». 2) «إنشاء حساب». 3) Elige «زبون». 4) Nombre y teléfono. 5) Confirma. Bienvenido.",
      booking: "Para reservar: 1) Elige al artesano en Inicio, «الحرفيين» o la búsqueda. 2) «احجز الآن». 3) Nombre, teléfono, dirección, fecha y hora. 4) «تأكيد الحجز». 5) Recibes un número de seguimiento. La reserva es gratis para el cliente.",
      price: "Cada artesano fija su precio en su perfil. Los ejemplos empiezan en unos 1800 DA, y el precio final se acuerda antes del servicio. El cliente no paga a la aplicación.",
      country: "Khadamati admite todos los países y monedas, Argelia primero. Adrar aparece solo dentro de Argelia. Cambia el país con el botón de arriba; la moneda cambia también. El idioma está en ajustes.",
      search: "Para encontrar un artesano: usa la búsqueda de Inicio o abre «الحرفيين» y filtra por oficio y ciudad. Abre el perfil y las reseñas, luego «احجز الآن».",
      payment: "El registro, la navegación y la reserva son gratis. El cliente no paga la app. El artesano paga un pequeño importe una sola vez al entrar por primera vez si el admin activa el pago; antes del pago su perfil queda oculto y la IA desactivada, después se muestra y la IA funciona. Sin pagos repetidos.",
      time: "En «نظم وقتي» pulsa «أضف وقتاً جديداً», elige oración, trabajo o descanso, fija la hora y la app te recuerda por voz.",
      police: "En «نظام الحماية» verifica artesanos, lee consejos de seguridad y denuncia perfiles sospechosos. El sistema detecta perfiles falsos o similares y accesos desde lugares extraños.",
      language: "Elige tu idioma en los ajustes de arriba. El árabe es el primero y la app admite todos los idiomas.",
      shops: "Desde Inicio abre «الحوانات» o «تصفح الحوانات», elige una tienda y contacta directamente. Pago contra reembolso si está disponible.",
      app: "Khadamati es una app argelina de servicios: artesanos, reservas, tiendas, organización del tiempo y asistente inteligente. El cliente es gratis; el artesano se registra gratis y paga un pequeño importe una sola vez al entrar por primera vez si el admin activa el pago.",
      support: "Si tienes un problema en la app: abre «مساعدة» o «مساعد خدماتي», describe el problema y nunca compartas la contraseña de administración.",
      admin: "El panel de administración es separado y seguro; su contraseña nunca se revela.",
      login: "Para entrar: «حسابي» ← «تسجيل الدخول», luego correo y contraseña. Usa la recuperación si la olvidaste."
    },
    de: {
      worker: "Als Handwerker registrieren: 1) «حسابي» unten. 2) «إنشاء حساب»: Name, E-Mail und Passwort. 3) Nach dem Login «حسابي» → «ملفي المهني». 4) «التسجيل كحرفي» / Handwerkerkonto wählen. 5) Telefon, Land, Provinz/Stadt, Beruf, Preis, WhatsApp, Beschreibung und optional Foto ausfüllen. 6) Bedingungen akzeptieren und «تسجيل خدمتي» drücken. 7) Die Registrierung ist kostenlos und das Profil erscheint nach der Zahlung, wenn der Admin die Gebühr aktiviert. 8) Ihr Profil ist für Kunden sichtbar, willkommen.",
      customer: "Kundenregistrierung 100% kostenlos: 1) «حسابي». 2) «إنشاء حساب». 3) «زبون» wählen. 4) Name und Telefon. 5) Bestätigen.",
      booking: "Buchen: 1) Handwerker auf Start, «الحرفيين» oder Suche wählen. 2) «احجز الآن». 3) Name, Telefon, Adresse, Datum und Uhrzeit. 4) «تأكيد الحجز». 5) Sie erhalten eine Tracking-Nummer. Die Buchung ist für Kunden gratis.",
      price: "Jeder Handwerker legt seinen Preis im Profil fest. Beispiele beginnen bei etwa 1800 DA; der Endpreis wird vor dem Service vereinbart. Der Kunde zahlt nichts an die App.",
      country: "Khadamati unterstützt alle Länder und Währungen, Algerien zuerst. Adrar erscheint nur in Algerien. Land oben ändern; die Währung folgt. Sprache in den Einstellungen.",
      search: "Handwerker finden: Suche auf Start nutzen oder «الحرفيين» öffnen und nach Beruf und Stadt filtern. Profil und Bewertungen öffnen, dann «احجز الآن».",
      payment: "Registrierung, Browsen und Buchen sind kostenlos. Kunden zahlen nichts an die App. Handwerker zahlen einmalig einen kleinen Betrag beim ersten Eintritt, wenn der Admin die Zahlung aktiviert; vor der Zahlung bleibt das Profil verborgen und die KI aus, danach wird es sichtbar und die KI läuft. Keine wiederholte Zahlung.",
      time: "In «نظم وقتي» auf «أضف وقتاً جديداً» tippen, Gebet, Arbeit oder Ruhe wählen, Zeit setzen; die App erinnert per Stimme.",
      police: "In «نظام الحماية» Handwerker prüfen, Sicherheitstipps lesen und verdächtige Profile melden. Das System erkennt falsche oder ähnliche Profile und Logins von fremden Orten.",
      language: "Sprache oben in den Einstellungen wählen. Arabisch ist zuerst; die App unterstützt alle Sprachen.",
      shops: "Auf Start «الحوانات» oder «تصفح الحوانات» öffnen, Shop wählen und direkt kontaktieren.",
      app: "Khadamati ist eine algerische Service-App: Handwerker, Buchungen, Shops, Zeitplanung und intelligenter Assistent. Kunden sind gratis; Handwerker registrieren sich kostenlos und zahlen einmalig einen kleinen Betrag beim ersten Eintritt, wenn der Admin die Zahlung aktiviert.",
      support: "Bei einem App-Problem: «مساعدة» oder «مساعد خدماتي» öffnen, das Problem beschreiben und nie das Admin-Passwort teilen.",
      admin: "Das Admin-Panel ist getrennt und sicher; sein Passwort wird nie veröffentlicht.",
      login: "Anmelden: «حسابي» ← «تسجيل الدخول», dann E-Mail und Passwort. Nutze die Wiederherstellung bei Vergessen."
    },
    it: {
      worker: "Per registrarti come artigiano: 1) «حسابي» in basso. 2) «إنشاء حساب»: nome, email e password. 3) Dopo l’accesso apri «حسابي» → «ملفي المهني». 4) Scegli «التسجيل كحرفي» / account artigiano. 5) Compila telefono, paese, provincia/città, mestiere, prezzo, WhatsApp, descrizione e foto opzionale. 6) Accetta i termini e premi «تسجيل خدمتي». 7) La registrazione è gratuita e il il profilo appare dopo il pagamento se l’admin attiva la quota. 8) Il tuo profilo è visibile ai clienti, benvenuto.",
      customer: "Registrazione cliente 100% gratuita: 1) «حسابي». 2) «إنشاء حساب». 3) Scegli «زبون». 4) Nome e telefono. 5) Conferma. Benvenuto.",
      booking: "Per prenotare: 1) Scegli l’artigiano da Home, «الحرفيين» o ricerca. 2) «احجز الآن». 3) Nome, telefono, indirizzo, data e ora. 4) «تأكيد الحجز». 5) Ricevi un numero di tracciamento. La prenotazione è gratuita per il cliente.",
      price: "Ogni artigiano fissa il prezzo nel suo profilo. Gli esempi partono da circa 1800 DA; il prezzo finale si concorda prima del servizio. Il cliente non paga l’app.",
      country: "Khadamati supporta tutti i paesi e le valute, l’Algeria per prima. Adrar appare solo in Algeria. Cambia il paese dal pulsante in alto; la valuta segue. La lingua è nelle impostazioni.",
      search: "Per trovare un artigiano: usa la ricerca in Home o apri «الحرفيين» e filtra per mestiere e città. Apri profilo e recensioni, poi «احجز الآن».",
      payment: "Registrazione, navigazione e prenotazione sono gratuite. Il cliente non paga l’app. L’artigiano paga un piccolo importo una sola volta al primo accesso se l’admin attiva il pagamento; prima del pagamento il profilo resta nascosto e l’IA è disattivata, dopo diventa visibile e l’IA funziona. Nessun pagamento ripetuto.",
      time: "In «نظم وقتي» premi «أضف وقتاً جديداً», scegli preghiera, lavoro o riposo, imposta l’ora e l’app ti ricorda a voce.",
      police: "In «نظام الحماية» verifica gli artigiani, leggi i consigli di sicurezza e segnala profili sospetti. Il sistema rileva profili falsi o simili e accessi da luoghi strani.",
      language: "Scegli la lingua nelle impostazioni in alto. L’arabo è la prima e l’app supporta tutte le lingue.",
      shops: "Da Home apri «الحوانات» o «تصفح الحوانات», scegli il negozio e contatta direttamente. Pagamento alla consegna se disponibile.",
      app: "Khadamati è un’app algerina di servizi: artigiani, prenotazioni, negozi, organizzazione del tempo e assistente intelligente. Il cliente è gratis; l’artigiano si registra gratis e paga un piccolo importo una sola volta al primo accesso se l’admin attiva il pagamento.",
      support: "Se hai un problema nell’app: apri «مساعدة» o «مساعد خدماتي», descrivi il problema e non condividere mai la password admin.",
      admin: "Il pannello admin è separato e sicuro; la sua password non viene mai rivelata.",
      login: "Per accedere: «حسابي» ← «تسجيل الدخول», poi email e password. Usa il recupero se l’hai dimenticata."
    },
    tr: {
      worker: "Usta olarak kaydolmak için: 1) Altta «حسابي». 2) «إنشاء حساب»: ad, e-posta ve şifre. 3) Girişten sonra «حسابي» → «ملفي المهني». 4) «التسجيل كحرفي» / usta hesabı seç. 5) Telefon, ülke, il/şehir, meslek, fiyat, WhatsApp, açıklama ve isteğe bağlı fotoğraf gir. 6) Koşulları kabul et ve «تسجيل خدمتي» bas. 7) Kayıt ücretsizdir ve profil hemen görünür. 8) Profiliniz müşterilere görünür, hoş geldiniz.",
      customer: "Müşteri kaydı %100 ücretsiz: 1) «حسابي». 2) «إنشاء حساب». 3) «زبون» seç. 4) Ad ve telefon. 5) Onayla. Hoş geldiniz.",
      booking: "Rezervasyon: 1) Ustayı Ana sayfa, «الحرفيين» veya aramadan seç. 2) «احجز الآن». 3) Ad, telefon, adres, tarih ve saat. 4) «تأكيد الحجز». 5) Takip numarası alırsın. Rezervasyon müşteri için ücretsiz.",
      price: "Her usta fiyatını profilinde yazar. Örnekler yaklaşık 1800 DA’dan başlar; son fiyat hizmetten önce anlaşılır. Son fiyat hizmetten önce anlaşılır.",
      country: "Khadamati tüm ülkeleri ve para birimlerini destekler, önce Cezayir. Adrar yalnızca Cezayir içinde görünür. Ülkeyi üstteki düğmeden değiştir; para birimi de değişir. Dil ayarlarda.",
      search: "Usta bulmak için: Ana sayfa aramasını kullan veya «الحرفيين» açıp meslek ve şehre göre filtrele. Profili ve yorumları aç, sonra «احجز الآن».",
      payment: "Kayıt, gezinme ve rezervasyon ücretsizdir. Müşteri uygulamaya ödeme yapmaz. Yönetici ödemeyi açarsa usta yalnızca ilk girişte küçük bir tutar öder; ödeme öncesi profili gizli kalır ve yapay zeka kapalıdır, ödeme sonrası görünür ve yapay zeka çalışır. Tekrarlanan ödeme yoktur.",
      time: "«نظم وقتي» içinde «أضف وقتاً جديداً» bas, namaz, iş veya dinlenme seç, saati ayarla; uygulama sesle hatırlatır.",
      police: "«نظام الحماية» içinde ustaları kontrol et, güvenlik ipuçlarını oku ve şüpheli profilleri bildir. Sistem sahte veya benzer profilleri ve yabancı konum girişlerini algılar.",
      language: "Dili üstteki ayarlardan seç. Arapça ilk sırada ve uygulama tüm dilleri destekler.",
      shops: "Ana sayfadan «الحوانات» veya «تصفح الحوانات» aç, dükkânı seç ve doğrudan iletişime geç. Dükkânla ayrıntıları konuş.",
      app: "Khadamati Cezayir hizmet uygulamasıdır: ustalar, rezervasyonlar, dükkânlar, zaman yönetimi ve akıllı asistan. Müşteri ücretsiz; usta ücretsiz kaydolur ve yalnızca gerçek bir iş bulunduğunda öder.",
      support: "Uygulamada sorun varsa: «مساعدة» veya «مساعد خدماتي» aç, sorunu anlat ve admin şifresini asla paylaşma.",
      admin: "Admin paneli ayrı ve güvenlidir; şifresi asla açıklanmaz.",
      login: "Giriş: «حسابي» ← «تسجيل الدخول», sonra e-posta ve şifre. Unuttuysan kurtarma kullan."
    },
    pt: {
      worker: "Para se registar como artesão: 1) «حسابي» em baixo. 2) «إنشاء حساب»: nome, e-mail e palavra-passe. 3) Depois de entrar, abra «حسابي» → «ملفي المهني». 4) Escolha «التسجيل كحرفي» / conta de artesão. 5) Preencha telefone, país, província/cidade, profissão, preço, WhatsApp, descrição e foto opcional. 6) Aceite os termos e toque em «تسجيل خدمتي». 7) O registo é grátis e o perfil aparece imediatamente. 8) O seu perfil está visível para os clientes, bem-vindo.",
      customer: "Registo de cliente 100% grátis: 1) «حسابي». 2) «إنشاء حساب». 3) Escolha «زبون». 4) Nome e telefone. 5) Confirme. Bem-vindo.",
      booking: "Para reservar: 1) Escolha o artesão no Início, «الحرفيين» ou na pesquisa. 2) «احجز الآن». 3) Nome, telefone, endereço, data e hora. 4) «تأكيد الحجز». 5) Recebe um número de acompanhamento. A reserva é grátis para o cliente.",
      price: "Cada artesão define o preço no perfil. Os exemplos começam em cerca de 1800 DA; o preço final combina-se antes do serviço. O cliente não paga à aplicação.",
      country: "Khadamati suporta todos os países e moedas, Argélia primeiro. Adrar aparece apenas dentro da Argélia. Mude o país no botão de cima; a moeda acompanha. O idioma está nas definições.",
      search: "Para encontrar um artesão: use a pesquisa do Início ou abra «الحرفيين» e filtre por profissão e cidade. Abra o perfil e as avaliações, depois «احجز الآن».",
      payment: "Registo, navegação e reserva são gratuitos. O cliente não paga a aplicação. O profissional paga um valor pequeno uma única vez no primeiro acesso se o admin ativar o pagamento; antes do pagamento o perfil fica oculto e a IA desligada, depois fica visível e a IA funciona. Sem pagamento repetido.",
      time: "Em «نظم وقتي» toque em «أضف وقتاً جديداً», escolha oração, trabalho ou descanso, defina a hora e a app lembra por voz.",
      police: "Em «نظام الحماية» verifique artesãos, leia dicas de segurança e denuncie perfis suspeitos. O sistema deteta perfis falsos ou semelhantes e acessos de locais estranhos.",
      language: "Escolha o idioma nas definições de cima. O árabe é o primeiro e a app suporta todos os idiomas.",
      shops: "No Início abra «الحوانات» ou «تصفح الحوانات», escolha a loja e contacte diretamente. Pagamento na entrega se disponível.",
      app: "Khadamati é uma app argelina de serviços: artesãos, reservas, lojas, organização do tempo e assistente inteligente. O cliente é grátis; o artesão regista-se grátis e paga apenas quando se encontra um trabalho real.",
      support: "Se tiver um problema na app: abra «مساعدة» ou «مساعد خدماتي», descreva o problema e nunca partilhe a palavra-passe de admin.",
      admin: "O painel de admin é separado e seguro; a palavra-passe nunca é revelada.",
      login: "Para entrar: «حسابي» ← «تسجيل الدخول», depois e-mail e palavra-passe. Use a recuperação se a esqueceu."
    }
  };

  Object.assign(GUIDE.ar, { workerProblem: "إذا عندك مشكل مع حرفي: ١) راسل الحرفي على واتساب ووضّح المشكل بالتفصيل. ٢) إذا ما وصلتش لحل، افتح «الحماية / Police AI» وقدّم بلاغاً: اسم الحرفي، رقمه، ووصف المشكل مع صورة إذا أمكن. ٣) اتفق مع الحرفي على كل التفاصيل قبل الخدمة. ٤) إذا كان الحرفي مزيّفاً أو حسابه مشابه، أبلغنا باش نحظروه وننبهو الحرفيين." });
  Object.assign(GUIDE.fr, { workerProblem: "En cas de problème avec un artisan : 1) Contactez-le sur WhatsApp et expliquez clairement. 2) Sans solution, ouvrez «الحماية / Police AI» et signalez : nom, numéro et description, avec photo si possible. 3) Convenez clairement des détails avant le début du service. 4) Si le profil est faux ou similaire, signalez-le pour le bloquer." });
  Object.assign(GUIDE.en, { workerProblem: "If you have a problem with a craftsman: 1) Message him on WhatsApp and explain clearly. 2) If that does not solve it, open «الحماية / Police AI» and report: name, phone, description and a photo if possible. 3) Agree the details clearly before the work starts. 4) If the profile is fake or duplicated, report it so we can block it." });
  Object.assign(GUIDE.es, { workerProblem: "Si tienes un problema con un profesional: 1) Escríbele por WhatsApp y explica bien. 2) Si no se resuelve, abre «الحماية / Police AI» y reporta: nombre, teléfono, descripción y foto si puedes. 3) Acuerda los detalles claramente antes de empezar. 4) Si el perfil es falso o duplicado, repórtalo para bloquearlo." });
  Object.assign(GUIDE.de, { workerProblem: "Bei einem Problem mit einem Handwerker: 1) Schreiben Sie ihm auf WhatsApp und erklären Sie es klar. 2) Wenn das nicht hilft, öffnen Sie «الحماية / Police AI» und melden Sie Name, Telefon, Beschreibung und möglichst ein Foto. 3) Klären Sie die Details vor Beginn der Arbeit. 4) Bei einem falschen oder doppelten Profil melden Sie es zum Sperren." });
  Object.assign(GUIDE.it, { workerProblem: "Se hai un problema con un artigiano: 1) Scrivigli su WhatsApp e spiega bene. 2) Se non si risolve, apri «الحماية / Police AI» e segnala nome, telefono, descrizione e foto se possibile. 3) Concorda i dettagli prima di iniziare il servizio. 4) Se il profilo è falso o duplicato, segnalalo per bloccarlo." });
  Object.assign(GUIDE.tr, { workerProblem: "Bir ustayla sorun yaşarsan: 1) WhatsApp’tan yaz ve durumu açıkça anlat. 2) Çözülmezse «الحماية / Police AI» bölümünü açıp ad, telefon, açıklama ve mümkünse fotoğrafla bildir. 3) İşten önce tüm ayrıntıları konuş. 4) Sahte veya benzer profil varsa engellememiz için bildir." });
  Object.assign(GUIDE.pt, { workerProblem: "Se tiver um problema com um profissional: 1) Fale com ele no WhatsApp e explique bem. 2) Se não resolver, abra «الحماية / Police AI» e denuncie: nome, telefone, descrição e foto se possível. 3) Combine os detalhes antes de começar o serviço. 4) Se o perfil for falso ou duplicado, denuncie para bloqueio." });

  function guideLang(text) {
    const s = String(text || "");
    if (/[\u0600-\u06FF]/.test(s)) return "ar";
    if (/(bonjour|merci|comment|pourquoi|combien|réserver|reserver|artisan|prix|pays|inscription|leçon|lecon|devoir|théorème|theoreme|svp|s'il vous plaît)/i.test(s)) return "fr";
    if (/(artesão|artesao|preço|preco|você|voce|obrigado|olá|lição|licao|registo|serviço|servico|\bum\b|\buma\b|não|nao)/i.test(s)) return "pt";
    if (/(hola|gracias|cómo|como|cuánto|cuanto|reservar|artesano|precio|país|pais|registro|lección|leccion|deber|teorema|por favor|¿)/i.test(s)) return "es";
    if (/(como|quanto|reserva|pais|profissional|prestação|prestacao)/i.test(s)) return "pt";
    if (/(hallo|danke|wie|bitte|handwerker|preis|land|buchung|registrierung|lektion|aufgabe|satz)/i.test(s)) return "de";
    if (/(ciao|grazie|come|quanto|artigiano|prezzo|paese|prenotazione|registrazione|lezione|compito|teorema)/i.test(s)) return "it";
    if (/(merhaba|teşekkür|tesekkur|nasıl|nasil|usta|fiyat|ülke|ulke|rezervasyon|kayıt|kayit|ders|problem|teorem)/i.test(s)) return "tr";
    if (/[A-Za-z]/.test(s)) return "en";
    return lang();
  }

  function appGuideAnswer(text) {
    const q = String(text || "").toLowerCase();
    const serviceProblem = /(مشكل|مشكلة|مشاكل|problem|bug|issue|problème|probleme|problema|sorun)/i.test(q)
      && /(سباكة|سباك|كهرباء|كهربائي|تكييف|نجارة|نجار|صباغة|صباغ|ميكانيك|قفل|صيدلية|طبيب|خدمة|حرفي|حريف|plomb|électric|electric|clim|menuiser|peinture|mécanic|mechanic|service|craftsman|worker)/i.test(q);
    if (serviceProblem) return (GUIDE[guideLang(text)] || GUIDE.en).serviceProblem || GUIDE.en.serviceProblem;
    const isApp = /(خدماتي|تطبيق|حسابي|حريف|حرفي|حرفيين|حارفي|زبون|حجز|احجز|سعر|أسعار|بقداش|شحال|ثمن|دولة|دول|بلاد|عملة|أدرار|ادرار|ولاية|دفع|ندفع|نخلص|خلص|خلّص|تسجيل|نسجل|إنشاء حساب|انشاء حساب|لوحة|إدارة|الحوانات|حانوت|نظم وقتي|نظام الحماية|لغة|لغات|police|language|langue|idioma|lingua|sprache|country|price|booking|register|account|payment|craftsman|artisan|shop|adrar|currency|contact|تواصل|اتصال|handwerker|buchung|registrieren|registrierung|anmelden|preis|land|rezervasyon|kayıt|kayit|fiyat|ülke|ulke|artesão|artesao|preço|preco|reserva|reservar|registro|precio|país|pais|artesano|lección|leccion|lezione|lektion|ders|profissional|artigiano|hizmet|servicio|serviço|servico|prenotazione|reservierung|randevu|buchen|suchen|buscar|cerca|trova|procurar)/i.test(q);
    if (!isApp) return "";
    const langCode = guideLang(text);
    const table = GUIDE[langCode] || GUIDE.en;
    const ask = (key) => table[key] || GUIDE.en[key];
    if (/(مشكل|مشكلة|مشاكل|problem|bug|issue|problème|probleme|problema|sorun)/i.test(q)
      && /(حرفي|حريف|حرفيين|حجز|خدمة|worker|craftsman|artisan|booking|service|prestataire)/i.test(q)) return ask("workerProblem");
    if (/(مشكل|مشكلة|مشاكل|problem|bug|issue|problème|probleme|problema|sorun)/i.test(q)) return ask("support");
    if (/(خلفية|خلفيات|background|fond|fondo)/i.test(q)) return "";
    if (/(مشكل|مشكلة|problem|problème|probleme|problema|sorun)/i.test(q) && !/(تطبيق|حجز|حساب|دفع|حريف|حرفي|تسجيل|خدمة|app|booking|account|payment|register|service)/i.test(q)) return "";
    if (/(لوحة|إدارة|admin|administrator)/i.test(q)) return ask("admin");
    if (/(نسجل|نسجّل|تسجيل|سجّل|سجل|إنشاء حساب|انشاء حساب|حساب جديد|register|signup|sign up|inscription|inscrire|kayıt|kayit|registr|devenir artisan|compte artisan|hacerme artesano|registrarme como artesano|handwerker werden|diventare artigiano|tornar-me profissional|usta olmak|registrieren|anmelden|registrarme|registrarse|iscriviti|registrati|inscrever|kaydol)/i.test(q)) {
      if (/(حريف|حرفي|حرفيين|حارفي|مهني|artisan|craftsman|worker|handwerker|usta|prestataire)/i.test(q)) return ask("worker");
      return ask("customer");
    }
    if (/(تسجيل الدخول|دخول|login|sign in|connexion|entrar|iniciar sesión)/i.test(q) && /(حساب|account|compte|cuenta|hesap)/i.test(q)) return ask("login");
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

  const ICON = {
    bot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="7" width="16" height="13" rx="4"/><path d="M12 3v4M8 12h.01M16 12h.01M9 16h6"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z"/><path d="M8 9h8M8 13h5"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    stop: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4Z"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    speaker: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18 6a8 8 0 0 1 0 12"/></svg>',
    palette: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a9 9 0 1 0 0 18h1.5a2.5 2.5 0 0 0 0-5H13a2 2 0 0 1 0-4h3a5 5 0 0 0 5-5 5 5 0 0 0-9-4Z"/><circle cx="7.5" cy="10.5" r="1"/><circle cx="9.5" cy="6.5" r="1"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7Z"/></svg>',
  };

  const COPY = {
    ar: {
      title: "مساعد خدماتي", sub: "يسمعك ويجاوبك بالصوت · بكل اللغات",
      stop: "أوقف الصوت", close: "إغلاق", mic: "تكلم", send: "إرسال",
      placeholder: "اكتب سؤالك هنا…",
      note: "ملفك يبان للزبائن فوراً بعد التسجيل، والذكاء الاصطناعي يخدم معاك. أول ما يلقى لك طلب زبون حقيقي مطابق نعلموك هنا.",
      askTitle: "مساعد خدماتي", askSub: "التسجيل، الحجز، الأسعار، والدول",
      askCta: "اسأل الآن", bgPill: "بدل الخلفية", bgQuick: "🎨 بدل الخلفية",
      welcome: "مرحبا بيك في خدماتي أنا مساعدك، كيفاش نقدر نعاونك اليوم؟ نجاوبك بالصوت وبكل اللغات، والعربية الأولى. اسألني على التسجيل، الحجز، الأسعار، الدول، ولا أي مشكل إيجابي.",
      welcomeShort: "مرحبا بيك في خدماتي، أنا مساعدك، كيفاش نقدر نعاونك اليوم؟",
      voice: "اسمع الرسالة",
      startChat: "بدء محادثة",
      quick: [
        { label: "كيفاش نسجل كحرفي؟", text: "كيفاش نسجل كحرفي؟" },
        { label: "كيفاش نحجز؟", text: "كيفاش نحجز حرفي؟" },
        { label: "بقداش السباك؟", text: "بقداش السباك؟" },
        { label: "عندي مشكل", text: "عندي مشكل في العمل" },
        { label: "واش هي خدماتي؟", text: "واش هي خدماتي؟" },
      ],
      bgTitle: "الخلفية", bgSub: "خلفيات جزائرية وعالمية مجانية ومدمجة",
      bgNote: "التبديل التلقائي كل 5 ثوانٍ. اختَر خلفية، أوقف التبديل، أو ارجع للأصلية — والاختيار يُسجَّل على جهازك.",
      bgAutoStop: "⏸ إيقاف التبديل التلقائي", bgAutoStart: "▶ تشغيل التبديل التلقائي",
      bgOn: "التبديل التلقائي شغّال كل 5 ثواني", bgOff: "التبديل التلقائي متوقف",
      bgReset: "↩ العودة للخلفية الأصلية", bgSaved: "تم حفظ الخلفية على جهازك ✅",
      bgChanged: "تم تبديل الخلفية إلى {name}. الخلفية محفوظة على جهازك، وتقدر ترجع للأصلية من «حسابي» ← «تغيير الخلفية».",
      localRegister: "باش تسجّل كحرفي خطوة بخطوة: ١) من الرئيسية اضغط الزر الكبير «تسجيل كمهني». ٢) عمّر ٤ خانات فقط: الاسم، المهنة (اكتب أي مهنة تحبها)، الولاية، ورقم الهاتف. ٣) اضغط «التالي». ٤) اختار صورة تقدر تخفيها، ولا اضغط «تخطى الصورة». ٥) اضغط «سجلني». ٦) ملفك يبان للزبائن فوراً، والذكاء الاصطناعي يخدم معاك. ٧) التسجيل مجاني، ورقم هاتفك ما يبانش للناس. أول ما يوصلك أول طلب زبون حقيقي، تدفع مبلغ صغير مرة واحدة فقط باش يوصلك اسمه ورقمه؛ إذا ما خلصتوش يبقى ملفك مخفي بلا AI، والمسؤول يقدر يوقف الدفع كامل. ٨) تقدر تكمل الوصف والسعر من «حسابي» أو «ملفي المهني». أول ما يلقى لك زبون حقيقي مطابق نعلموك هنا. الزبون مجاني ١٠٠٪.",
      localBooking: "باش تحجز: ١) إذا ما عندكش حساب، اضغط «حسابي» ← «تسجيل الدخول» أو «إنشاء حساب» (مجاني للزبائن). ٢) افتح «الحرفيين» من الشريط السفلي أو استعمل البحث. ٣) اختار الخدمة والمدينة، واضغط على بطاقة الحرفي ثم «احجز الآن». ٤) اكتب اسمك، رقم هاتفك، العنوان، التاريخ والوقت، وملاحظات إذا حبيت. ٥) اضغط «تأكيد الحجز»، ويوصلك رقم متابعة. الحجز مجاني للزبون ١٠٠٪.",
      localPrice: "السعر يحدده كل حرفي في ملفه، ويختلف حسب الخدمة والمدينة. الحجز مجاني للزبون، والسعر النهائي تتفق عليه مع الحرفي قبل الخدمة.",
      localCountry: "خدماتي يدعم 250 دولة و154 عملة. اضغط زر الدولة في الأعلى واختار دولتك، وتتبدّل العملة واللغة تلقائياً. أدرار متاحة داخل الجزائر فقط.",
      localProblem: "إذا عندك مشكل مع حرفي: ١) افتح ملف الحرفي وتواصل معه من التطبيق ووضّح المشكل. ٢) إذا ما وصلتش لحل، افتح «نظام الحماية / Police AI» وقدّم بلاغاً باسم الحرفي ووصف المشكل. ٣) ما تدفعش أي مبلغ خارج التطبيق، وما تشاركش كلمة المرور ولا رمز التحقق. ٤) فريق المسؤول يراجع البلاغ ويتخذ الإجراء.",
      localVoice: "باش توقف الصوت: اضغط «⏹ أوقف الصوت» في «حسابي» أو داخل مساعد خدماتي. الترحيب يتكلم مرة واحدة على أول ضغطة.",
      localBg: "باش تبدّل الخلفية: اضغط «🎨 بدل الخلفية» في الرئيسية واختار من الخلفيات. التبديل التلقائي كل 5 ثواني، وتقدر توقّفه وترجع للأصلية.",
      localBgStop: "تم إيقاف التبديل التلقائي ✅ تقدر تشغّله من جديد من «حسابي» ← «تغيير الخلفية»، أو تختار خلفية ثابتة.",
      localBgStopAgain: "التبديل التلقائي متوقف أصلاً ✅ تقدر تشغّله من «حسابي» ← «تغيير الخلفية»، أو تختار خلفية ثابتة.",
      localFallback: "أنا مساعد خدماتي. اسألني عن التسجيل، الحجز، الأسعار، الدول، أو أي مشكل إيجابي، ونعاونك خطوة بخطوة.",
      localRegisterSteps: "باش تسجّل كحرفي خطوة بخطوة: ١) من الرئيسية اضغط الزر الكبير «تسجيل كمهني». ٢) عمّر ٤ خانات فقط: الاسم، المهنة (اكتب أي مهنة تحبها)، الولاية، ورقم الهاتف. ٣) اضغط «التالي». ٤) اختار صورة تقدر تخفيها، ولا اضغط «تخطى الصورة». ٥) اضغط «سجلني». ٦) ملفك يبان للزبائن فوراً، والذكاء الاصطناعي يخدم معاك. ٧) التسجيل مجاني، ورقم هاتفك ما يبانش للناس. أول ما يوصلك أول طلب زبون حقيقي، تدفع مبلغ صغير مرة واحدة فقط باش يوصلك اسمه ورقمه؛ إذا ما خلصتوش يبقى ملفك مخفي بلا AI، والمسؤول يقدر يوقف الدفع كامل. ٨) تقدر تكمل الوصف والسعر من «حسابي» أو «ملفي المهني». أول ما يلقى لك زبون حقيقي مطابق نعلموك هنا. الزبون مجاني ١٠٠٪.",
      localRegisterAgain: "نكمل من نفس النقطة: افتح «حسابي» ← «ملفي المهني»، وكمّل الاسم، الهاتف، الدولة، المدينة، المهنة، السعر، وواتساب، ثم «تسجيل خدمتي». أي خطوة حبستك؟ قوليها ونركز عليها.",
      localCustomerSteps: "باش تسجّل كزبون: ١) اضغط «حسابي» في الشريط السفلي. ٢) اضغط «تسجيل الدخول» ثم «إنشاء حساب». ٣) اكتب اسمك الكامل، بريدك الإلكتروني، وكلمة مرور. ٤) أكّد الحساب، وولّي تقدر تحجز. مرحبا بيك.",
      localCustomerAgain: "التسجيل كزبون مجاني: من الرئيسية «أنا زبون» ← الاسم، الولاية، الهاتف، والبريد اختياري ← «التالي» ← «سجلني». واش تحب نعاونك في أي خانة؟",
      localBookingAgain: "نكمل الحجز: «الحرفيين» ← الخدمة والمدينة ← «احجز الآن» ← الاسم والهاتف والعنوان والتاريخ والوقت ← «تأكيد الحجز». وين وقفت؟",
      localPriceAgain: "السعر يختلف حسب الخدمة والمدينة. قولي الخدمة والمدينة (مثلاً كهربائي في وهران) ونعطيك السعر بالضبط.",
      localCountryAgain: "اختار الدولة من الزر فوق (علم الدولة/العملة)، وتتبدّل العملة واللغة. أي دولة تحب؟",
      localProblemAgain: "نكمل المشكل: قولي وين وصلت وواش حبسك، ونقسمه خطوة صغيرة واحدة.",
      localVoiceAgain: "الصوت يشتغل مع كل جواب. إذا حبست، اضغط «⏹ أوقف الصوت» أو أعد فتح المساعد.",
      localBgAgain: "الخلفية تتبدّل كل 5 ثواني. اضغط «🎨 بدل الخلفية» لاختيار خلفية، أو «⏸» لإيقاف التبديل.",
      localFallbackAgain: "نكمل من وين وقفت. قولي الخطوة اللي حبستك بالضبط ونعاونك فيها.",
      micUnsupported: "الميكروفون غير مدعوم في هذا المتصفح. اكتب سؤالك ونعاونك.",
      micError: "ما سمعتش مليح. عاود المحاولة ولا اكتب سؤالك.",
      thinking: "نفكر…",
    },
    fr: {
      title: "Assistant Khadamati", sub: "Vous écoute et répond à voix haute · toutes les langues",
      stop: "Arrêter la voix", close: "Fermer", mic: "Parler", send: "Envoyer",
      placeholder: "Écrivez votre question…",
      note: "Inscription, navigation et réservation gratuites. Le client ne paie pas l’application. L’artisan paie un petit montant une seule fois à sa première entrée si l’admin active le paiement ; avant le paiement son profil reste masqué et l’IA désactivée, après il devient visible et l’IA fonctionne. Aucun paiement répété.",
      askTitle: "Assistant Khadamati", askSub: "Inscription, réservation, prix et pays",
      askCta: "Demander", bgPill: "Changer le fond", bgQuick: "🎨 Changer le fond",
      welcome: "Bonjour je suis l’assistant Khadamati. Demandez-moi comment devenir artisan, réserver, les prix, les pays ou un problème positif. Je réponds à voix haute, dans toutes les langues, l’arabe en premier.",
      welcomeShort: "Bienvenue sur Khadamati je suis votre assistant. Comment puis-je vous aider aujourd’hui ?",
      voice: "Écouter",
      startChat: "Démarrer la conversation",
      quick: [
        { label: "Devenir artisan ?", text: "Comment s’inscrire comme artisan ?" },
        { label: "Réserver ?", text: "Comment réserver un artisan ?" },
        { label: "Prix plombier ?", text: "Quel est le prix d’un plombier ?" },
        { label: "J’ai un problème", text: "J’ai un problème au travail" },
        { label: "Khadamati ?", text: "Qu’est-ce que Khadamati ?" },
      ],
      bgTitle: "Fond d’écran", bgSub: "Fonds algériens et internationaux gratuits et intégrés",
      bgNote: "Changement automatique toutes les 5 secondes. Choisissez un fond, arrêtez le changement ou revenez à l’original — le choix est enregistré sur votre appareil.",
      bgAutoStop: "⏸ Arrêter le changement auto", bgAutoStart: "▶ Activer le changement auto",
      bgOn: "Changement automatique actif toutes les 5 secondes", bgOff: "Changement automatique arrêté",
      bgReset: "↩ Revenir au fond original", bgSaved: "Fond enregistré sur votre appareil ✅",
      bgChanged: "Le fond a été changé en « {name} ». Il est enregistré sur votre appareil ; revenez au fond original depuis «حسابي» ← «تغيير الخلفية».",
      localRegister: "Pour devenir artisan : ouvrez «حسابي» (ou «سجّل كمهني»), créez un compte, puis dans «حسابي» descendez à «ملفي المهني», remplissez le nom, le service, la ville, le prix et WhatsApp, acceptez les conditions et appuyez sur «تسجيل خدمتي». Les clients sont gratuits ; l’artisan paie un petit montant une seule fois à sa première entrée si l’admin active le paiement.",
      localBooking: "Pour réserver : ouvrez «الحرفيين», choisissez le service et la ville, appuyez sur «احجز الآن», entrez nom, téléphone, adresse, date et heure, puis «تأكيد الحجز». La réservation est gratuite pour le client.",
      localPrice: "Les prix commencent à 1800 DA et varient selon le service et la ville. La réservation est gratuite ; convenez des détails avec l’artisan.",
      localCountry: "Khadamati prend en charge 250 pays et 154 devises. Appuyez sur le bouton pays en haut, choisissez votre pays : devise et langue se mettent à jour. Adrar est disponible en Algérie uniquement.",
      localProblem: "Chaque problème a une solution : découpez-le, commencez par ce que vous pouvez faire aujourd’hui, demandez de l’aide à une personne de confiance, et avancez d’un petit pas chaque jour.",
      localVoice: "Pour arrêter la voix : appuyez sur «⏹ أوقف الصوت» dans «حسابي» ou dans l’assistant. L’accueil parle une seule fois au premier appui.",
      localBg: "Pour changer le fond : appuyez sur «🎨 بدل الخلفية» à l’accueil et choisissez. Le changement est automatique toutes les 5 secondes ; vous pouvez l’arrêter et revenir à l’original.",
      localBgStop: "Changement automatique arrêté ✅ Vous pouvez le relancer depuis «حسابي» ← «تغيير الخلفية», ou choisir un fond fixe.",
      localBgStopAgain: "Le changement automatique est déjà arrêté ✅ Relancez-le depuis «حسابي» ← «تغيير الخلفية», ou choisissez un fond fixe.",
      localFallback: "Je suis l’assistant Khadamati. Posez-moi une question sur l’inscription, la réservation, les prix, les pays ou un problème positif.",
      localRegisterSteps: "Pour devenir artisan, étape par étape : 1) Appuyez sur «حسابي» en bas, ou «سجّل كمهني» à l’accueil/services. 2) Sans compte, «تسجيل الدخول» puis «إنشاء حساب» : nom complet, e-mail et mot de passe. 3) Choisissez «Compte artisan» / «التسجيل كحرفي». 4) Dans «ملفي المهني», entrez le nom complet et le téléphone. 5) Choisissez le pays (Algérie ou autre) et la ville/zone (Adrar uniquement en Algérie). 6) Choisissez le métier/service (plombier, électricien, climatisation...) et entrez le prix de départ en dinars et WhatsApp. 7) Écrivez une description, ajoutez une photo si disponible (facultatif). 8) Acceptez les conditions et appuyez sur «تسجيل خدمتي». Clients gratuits à 100 %. Inscription, navigation et réservation gratuites. Le client ne paie pas l’application. L’artisan paie un petit montant une seule fois à sa première entrée si l’admin active le paiement ; avant le paiement son profil reste masqué et l’IA désactivée, après il devient visible et l’IA fonctionne. Aucun paiement répété.",
      localRegisterAgain: "On continue : «حسابي» ← «ملفي المهني», complétez nom, téléphone, pays, ville, métier, prix et WhatsApp, puis «تسجيل خدمتي». Quelle étape vous bloque ?",
      localCustomerSteps: "Inscription client (gratuite à 100 %) : 1) «حسابي» en bas. 2) «تسجيل الدخول» puis «إنشاء حساب». 3) Nom complet, e-mail et mot de passe. 4) Confirmez : vous pouvez réserver. Bienvenue.",
      localCustomerAgain: "Inscription client gratuite : «حسابي» ← «إنشاء حساب» ← nom, e-mail et mot de passe. Quelle étape vous bloque ?",
      localBookingAgain: "On continue la réservation : «الحرفيين» ← service et ville ← «احجز الآن» ← nom, téléphone, adresse, date et heure ← «تأكيد الحجز». Où êtes-vous bloqué ?",
      localPriceAgain: "Le prix dépend du service et de la ville. Donnez-moi le service et la ville et je vous donne le prix exact.",
      localCountryAgain: "Choisissez le pays via le bouton en haut (drapeau/devise) ; devise et langue changent. Quel pays ?",
      localProblemAgain: "On continue : dites-moi où vous êtes bloqué et je découpe le problème en une petite étape.",
      localVoiceAgain: "La voix accompagne chaque réponse. Si elle s’arrête, appuyez sur «⏹ أوقف الصوت» ou rouvrez l’assistant.",
      localBgAgain: "Le fond change toutes les 5 secondes. Appuyez sur «🎨 بدل الخلفية» pour choisir, ou «⏸» pour arrêter.",
      localFallbackAgain: "On reprend où vous êtes bloqué. Dites-moi l’étape exacte.",
      micUnsupported: "Le micro n’est pas pris en charge dans ce navigateur. Écrivez votre question.",
      micError: "Je n’ai pas bien entendu. Réessayez ou écrivez votre question.",
      thinking: "Je réfléchis…",
    },
    en: {
      title: "Khadamati assistant", sub: "Listens and answers out loud · all languages",
      stop: "Stop voice", close: "Close", mic: "Speak", send: "Send",
      placeholder: "Type your question…",
      note: "Registration, visibility and AI are free. There is no payment at registration. When a real matching customer request is found, we privately tell you: «لقينا لك زبون، خلص مبلغ صغير باش نبعثولك اسمو ورقمو». Customer name, number and details stay locked until payment or admin confirmation. The admin can turn payment off completely.",
      askTitle: "Khadamati assistant", askSub: "Registration, booking, prices and countries",
      askCta: "Ask now", bgPill: "Change background", bgQuick: "🎨 Change background",
      welcome: "Hello I am the Khadamati assistant. Ask me how to register as a craftsman, how to book, prices, countries, or any positive problem. I answer out loud in all languages, Arabic first.",
      welcomeShort: "Welcome to Khadamati I am your assistant. How can I help you today?",
      voice: "Listen",
      startChat: "Start chat",
      quick: [
        { label: "Register as craftsman", text: "How do I register as a craftsman?" },
        { label: "How to book", text: "How do I book a craftsman?" },
        { label: "Plumber price", text: "What is the price of a plumber?" },
        { label: "I have a problem", text: "I have a problem at work" },
        { label: "What is Khadamati?", text: "What is Khadamati?" },
      ],
      bgTitle: "Background", bgSub: "Free built-in Algerian and world scenes",
      bgNote: "It changes automatically every 5 seconds. Choose a background, stop the change, or restore the original — your choice is saved on this device.",
      bgAutoStop: "⏸ Stop automatic change", bgAutoStart: "▶ Start automatic change",
      bgOn: "Automatic change is on every 5 seconds", bgOff: "Automatic change is stopped",
      bgReset: "↩ Restore original background", bgSaved: "Background saved on your device ✅",
      bgChanged: "Background changed to {name}. It is saved on your device; restore the original from «حسابي» ← «تغيير الخلفية».",
      localRegister: "To register as a craftsman: open «حسابي» (or «سجّل كمهني»), create an account, then in «حسابي» scroll to «ملفي المهني», fill the name, service, city, price and WhatsApp, accept the terms and tap «تسجيل خدمتي». Registration, visibility and AI are free. There is no payment at registration. When a real matching customer request is found, we privately tell you: «لقينا لك زبون، خلص مبلغ صغير باش نبعثولك اسمو ورقمو». Customer name, number and details stay locked until payment or admin confirmation. The admin can turn payment off completely.",
      localBooking: "To book: open «الحرفيين», choose the service and city, tap «احجز الآن», enter your name, phone, address, date and time, then «تأكيد الحجز». Booking is free for the customer.",
      localPrice: "Prices start from 1800 DZD and vary by service and city. Booking is free; you pay the craftsman after you agree.",
      localCountry: "Khadamati supports 250 countries and 154 currencies. Tap the country button at the top, choose your country, and the currency and language update. Adrar is available inside Algeria only.",
      localProblem: "Every problem has a solution: break it into small parts, start with what you can do today, ask someone you trust for help, and take one small step every day.",
      localVoice: "To stop the voice: tap «⏹ أوقف الصوت» in «حسابي» or inside the assistant. The greeting speaks once on the first tap.",
      localBg: "To change the background: tap «🎨 بدل الخلفية» on Home and choose. It changes automatically every 5 seconds; you can stop it and restore the original.",
      localBgStop: "Automatic background change stopped ✅ You can restart it from «حسابي» ← «تغيير الخلفية», or pick a fixed background.",
      localBgStopAgain: "Automatic background change is already stopped ✅ Restart it from «حسابي» ← «تغيير الخلفية», or pick a fixed background.",
      localFallback: "I am the Khadamati assistant. Ask me about registration, booking, prices, countries, or a positive problem.",
      localRegisterSteps: "To register as a craftsman, step by step: 1) Tap «حسابي» in the bottom bar, or «سجّل كمهني» on Home/Services. 2) If you have no account, tap «تسجيل الدخول» then «إنشاء حساب», and enter your full name, email and password. 3) Choose «Craftsman account» / «التسجيل كحرفي». 4) In «ملفي المهني», enter your full name and phone. 5) Choose the country (Algeria or another) and the city/area (Adrar inside Algeria only). 6) Choose the profession/service (plumber, electrician, air conditioning...) and enter the starting price in dinars and WhatsApp. 7) Write a short description, add a photo if available (optional). 8) Accept the terms and tap «تسجيل خدمتي». Customers are 100% free. Registration, visibility and AI are free. There is no payment at registration. When a real matching customer request is found, we privately tell you: «لقينا لك زبون، خلص مبلغ صغير باش نبعثولك اسمو ورقمو». Customer name, number and details stay locked until payment or admin confirmation. The admin can turn payment off completely.",
      localRegisterAgain: "Let us continue: «حسابي» ← «ملفي المهني», complete name, phone, country, city, profession, price and WhatsApp, then «تسجيل خدمتي». Which step is blocking you?",
      localCustomerSteps: "Customer registration (100% free): 1) «حسابي» in the bottom bar. 2) «تسجيل الدخول» then «إنشاء حساب». 3) Full name, email and password. 4) Confirm: you can now book. Welcome.",
      localCustomerAgain: "Customer registration is free: «حسابي» ← «إنشاء حساب» ← name, email and password. Which step is blocking you?",
      localBookingAgain: "Let us continue the booking: «الحرفيين» ← service and city ← «احجز الآن» ← name, phone, address, date and time ← «تأكيد الحجز». Where are you stuck?",
      localPriceAgain: "The price depends on the service and city. Tell me the service and city and I will give you the exact price.",
      localCountryAgain: "Choose the country from the button at the top (flag/currency); currency and language change. Which country?",
      localProblemAgain: "Let us continue: tell me where you are stuck and we will split it into one small step.",
      localVoiceAgain: "Voice plays with every answer. If it stops, tap «⏹ أوقف الصوت» or reopen the assistant.",
      localBgAgain: "The background changes every 5 seconds. Tap «🎨 بدل الخلفية» to choose, or «⏸» to stop.",
      localFallbackAgain: "Let us resume where you stopped. Tell me the exact step that is blocking you.",
      micUnsupported: "The microphone is not supported in this browser. Please type your question.",
      micError: "I did not hear you well. Try again or type your question.",
      thinking: "Thinking…",
    },
    es: {
      title: "Asistente Khadamati", sub: "Te escucha y responde en voz alta · todos los idiomas",
      stop: "Parar voz", close: "Cerrar", mic: "Hablar", send: "Enviar",
      placeholder: "Escribe tu pregunta…",
      note: "El registro, la navegación y la reserva son gratis. El cliente no paga la app. El artesano paga un pequeño importe una sola vez al entrar por primera vez si el admin activa el pago; antes del pago su perfil queda oculto y la IA desactivada, después se muestra y la IA funciona. Sin pagos repetidos.",
      askTitle: "Asistente Khadamati", askSub: "Registro, reservas, precios y países",
      askCta: "Preguntar", bgPill: "Cambiar fondo", bgQuick: "🎨 Cambiar fondo",
      welcome: "Hola soy el asistente Khadamati. Pregúntame cómo registrarte como profesional, cómo reservar, precios, países o un problema positivo. Respondo en voz alta en todos los idiomas, el árabe primero.",
      welcomeShort: "Bienvenido a Khadamati soy tu asistente. ¿Cómo puedo ayudarte hoy?",
      voice: "Escuchar",
      startChat: "Iniciar chat",
      quick: [
        { label: "Registro profesional", text: "¿Cómo me registro como profesional?" },
        { label: "Cómo reservar", text: "¿Cómo reservo un profesional?" },
        { label: "Precio fontanero", text: "¿Cuál es el precio de un fontanero?" },
        { label: "Tengo un problema", text: "Tengo un problema en el trabajo" },
        { label: "¿Qué es Khadamati?", text: "¿Qué es Khadamati?" },
      ],
      bgTitle: "Fondo", bgSub: "Fondos argelinos y del mundo gratis e integrados",
      bgNote: "Cambia solo cada 5 segundos. Elige un fondo, detén el cambio o vuelve al original; la elección se guarda en tu dispositivo.",
      bgAutoStop: "⏸ Detener cambio automático", bgAutoStart: "▶ Activar cambio automático",
      bgOn: "Cambio automático activo cada 5 segundos", bgOff: "Cambio automático detenido",
      bgReset: "↩ Volver al fondo original", bgSaved: "Fondo guardado en tu dispositivo ✅",
      bgChanged: "Fondo cambiado a {name}. Se guardó en tu dispositivo; vuelve al original desde «حسابي» ← «تغيير الخلفية».",
      localRegister: "Para registrarte: abre «حسابي» (o «سجّل كمهني»), crea una cuenta y en «حسابي» baja a «ملفي المهني»; escribe nombre, servicio, ciudad, precio y WhatsApp, acepta las condiciones y toca «تسجيل خدمتي». Los clientes son gratis; el profesional paga un pequeño importe una sola vez al entrar por primera vez si el admin activa el pago.",
      localBooking: "Para reservar: abre «الحرفيين», elige servicio y ciudad, toca «احجز الآن», escribe nombre, teléfono, dirección, fecha y hora, y toca «تأكيد الحجز». La reserva es gratis.",
      localPrice: "Los precios empiezan en 1800 DZD y varían según servicio y ciudad. La reserva es gratis; pagas al profesional tras acordar.",
      localCountry: "Khadamati admite 250 países y 154 monedas. Toca el botón de país arriba, elige tu país y se actualizan moneda e idioma. Adrar solo está disponible en Argelia.",
      localProblem: "Todo problema tiene solución: divídelo, empieza por lo que puedes hoy, pide ayuda a alguien de confianza y da un paso pequeño cada día.",
      localVoice: "Para parar la voz: toca «⏹ أوقف الصوت» en «حسابي» o en el asistente. El saludo habla una vez al primer toque.",
      localBg: "Para cambiar el fondo: toca «🎨 بدل الخلفية» en Inicio y elige. Cambia solo cada 5 segundos; puedes pararlo y volver al original.",
      localBgStop: "Cambio automático detenido ✅ Puedes reactivarlo desde «حسابي» ← «تغيير الخلفية», o elegir un fondo fijo.",
      localFallback: "Soy el asistente Khadamati. Pregúntame por registro, reservas, precios, países o un problema positivo.",
      micUnsupported: "El micrófono no es compatible con este navegador. Escribe tu pregunta.",
      micError: "No te he oído bien. Inténtalo otra vez o escribe tu pregunta.",
      thinking: "Pensando…",
    },
    de: {
      title: "Khadamati-Assistent", sub: "Hört zu und antwortet laut · alle Sprachen",
      stop: "Stimme stoppen", close: "Schließen", mic: "Sprechen", send: "Senden",
      placeholder: "Schreiben Sie Ihre Frage…",
      note: "Registrierung, Browsen und Buchen sind kostenlos. Kunden zahlen nichts an die App. Handwerker zahlen einmalig einen kleinen Betrag beim ersten Eintritt, wenn der Admin die Zahlung aktiviert; vor der Zahlung bleibt das Profil verborgen und die KI aus, danach wird es sichtbar und die KI läuft. Keine wiederholte Zahlung.",
      askTitle: "Khadamati-Assistent", askSub: "Registrierung, Buchung, Preise und Länder",
      askCta: "Fragen", bgPill: "Hintergrund ändern", bgQuick: "🎨 Hintergrund ändern",
      welcome: "Hallo ich bin der Khadamati-Assistent. Fragen Sie mich zur Handwerker-Registrierung, Buchung, Preisen, Ländern oder einem positiven Problem. Ich antworte laut in allen Sprachen, Arabisch zuerst.",
      welcomeShort: "Willkommen bei Khadamati ich bin Ihr Assistent. Wie kann ich Ihnen heute helfen?",
      voice: "Anhören",
      startChat: "Chat starten",
      quick: [
        { label: "Handwerker werden", text: "Wie registriere ich mich als Handwerker?" },
        { label: "Buchen", text: "Wie buche ich einen Handwerker?" },
        { label: "Klempner-Preis", text: "Was kostet ein Klempner?" },
        { label: "Ich habe ein Problem", text: "Ich habe ein Problem bei der Arbeit" },
        { label: "Was ist Khadamati?", text: "Was ist Khadamati?" },
      ],
      bgTitle: "Hintergrund", bgSub: "Kostenlose integrierte Motive aus Algerien und der Welt",
      bgNote: "Automatischer Wechsel alle 5 Sekunden. Wählen Sie ein Motiv, stoppen Sie den Wechsel oder kehren Sie zum Original zurück — die Auswahl wird auf Ihrem Gerät gespeichert.",
      bgAutoStop: "⏸ Automatischen Wechsel stoppen", bgAutoStart: "▶ Automatischen Wechsel starten",
      bgOn: "Automatischer Wechsel alle 5 Sekunden aktiv", bgOff: "Automatischer Wechsel gestoppt",
      bgReset: "↩ Originalhintergrund wiederherstellen", bgSaved: "Hintergrund auf Ihrem Gerät gespeichert ✅",
      bgChanged: "Hintergrund geändert zu {name}. Er ist auf Ihrem Gerät gespeichert; zum Original zurück über «حسابي» ← «تغيير الخلفية».",
      localRegister: "So werden Sie Handwerker: Öffnen Sie «حسابي» (oder «سجّل كمهني»), erstellen Sie ein Konto, dann in «حسابي» zu «ملفي المهني» scrollen, Name, Service, Stadt, Preis und WhatsApp ausfüllen, Bedingungen akzeptieren und «تسجيل خدمتي» tippen. Kunden sind kostenlos; Handwerker zahlen einmalig einen kleinen Betrag beim ersten Eintritt, wenn der Admin die Zahlung aktiviert.",
      localBooking: "So buchen Sie: «الحرفيين» öffnen, Service und Stadt wählen, «احجز الآن» tippen, Name, Telefon, Adresse, Datum und Uhrzeit eingeben, dann «تأكيد الحجز». Die Buchung ist kostenlos.",
      localPrice: "Preise ab 1800 DZD, je nach Service und Stadt. Die Buchung ist kostenlos; Sie zahlen den Handwerker nach der Einigung.",
      localCountry: "Khadamati unterstützt 250 Länder und 154 Währungen. Tippen Sie oben auf das Land, wählen Sie Ihr Land; Währung und Sprache werden aktualisiert. Adrar gibt es nur in Algerien.",
      localProblem: "Jedes Problem hat eine Lösung: teilen Sie es, beginnen Sie mit dem, was heute geht, bitten Sie eine vertraute Person um Hilfe und machen Sie täglich einen kleinen Schritt.",
      localVoice: "Stimme stoppen: «⏹ أوقف الصوت» in «حسابي» oder im Assistenten tippen. Die Begrüßung spricht einmal beim ersten Tippen.",
      localBg: "Hintergrund ändern: «🎨 بدل الخلفية» auf Start tippen und wählen. Der Wechsel erfolgt alle 5 Sekunden; Sie können ihn stoppen und das Original wiederherstellen.",
      localBgStop: "Automatischer Wechsel gestoppt ✅ Sie können ihn über «حسابي» ← «تغيير الخلفية» neu starten oder ein festes Hintergrundbild wählen.",
      localFallback: "Ich bin der Khadamati-Assistent. Fragen Sie zu Registrierung, Buchung, Preisen, Ländern oder einem positiven Problem.",
      micUnsupported: "Das Mikrofon wird in diesem Browser nicht unterstützt. Bitte schreiben Sie Ihre Frage.",
      micError: "Ich habe Sie nicht gut gehört. Versuchen Sie es erneut oder schreiben Sie.",
      thinking: "Denke nach…",
    },
    it: {
      title: "Assistente Khadamati", sub: "Ti ascolta e risponde a voce · tutte le lingue",
      stop: "Ferma voce", close: "Chiudi", mic: "Parla", send: "Invia",
      placeholder: "Scrivi la tua domanda…",
      note: "I clienti sono gratuiti al 100%. L’artigiano si registra gratis; il piccolo importo si paga un piccolo importo una sola volta al primo accesso se l’admin attiva il pagamento.",
      askTitle: "Assistente Khadamati", askSub: "Registrazione, prenotazioni, prezzi e paesi",
      askCta: "Chiedi", bgPill: "Cambia sfondo", bgQuick: "🎨 Cambia sfondo",
      welcome: "Ciao sono l’assistente Khadamati. Chiedimi come registrarti come artigiano, come prenotare, i prezzi, i paesi o un problema positivo. Rispondo a voce in tutte le lingue, l’arabo per primo.",
      welcomeShort: "Benvenuto in Khadamati sono il tuo assistente. Come posso aiutarti oggi?",
      voice: "Ascolta",
      startChat: "Avvia chat",
      quick: [
        { label: "Diventa artigiano", text: "Come mi registro come artigiano?" },
        { label: "Come prenotare", text: "Come prenoto un artigiano?" },
        { label: "Prezzo idraulico", text: "Qual è il prezzo di un idraulico?" },
        { label: "Ho un problema", text: "Ho un problema al lavoro" },
        { label: "Cos’è Khadamati?", text: "Cos’è Khadamati?" },
      ],
      bgTitle: "Sfondo", bgSub: "Sfondi algerini e mondiali gratuiti e integrati",
      bgNote: "Cambia da solo ogni 5 secondi. Scegli uno sfondo, ferma il cambio o torna all’originale — la scelta è salvata sul dispositivo.",
      bgAutoStop: "⏸ Ferma cambio automatico", bgAutoStart: "▶ Avvia cambio automatico",
      bgOn: "Cambio automatico attivo ogni 5 secondi", bgOff: "Cambio automatico fermo",
      bgReset: "↩ Torna allo sfondo originale", bgSaved: "Sfondo salvato sul dispositivo ✅",
      bgChanged: "Sfondo cambiato in {name}. È salvato sul dispositivo; torna all’originale da «حسابي» ← «تغيير الخلفية».",
      localRegister: "Per registrarti: apri «حسابي» (o «سجّل كمهني»), crea un account, poi in «حسابي» vai a «ملفي المهني»; inserisci nome, servizio, città, prezzo e WhatsApp, accetta i termini e tocca «تسجيل خدمتي». I clienti sono gratis; l’artigiano paga un piccolo importo una sola volta al primo accesso se l’admin attiva il pagamento.",
      localBooking: "Per prenotare: apri «الحرفيين», scegli servizio e città, tocca «احجز الآن», inserisci nome, telefono, indirizzo, data e ora, poi «تأكيد الحجز». La prenotazione è gratis.",
      localPrice: "I prezzi partono da 1800 DZD e variano per servizio e città. La prenotazione è gratis; paghi l’artigiano dopo l’accordo.",
      localCountry: "Khadamati supporta 250 paesi e 154 valute. Tocca il pulsante paese in alto, scegli il paese e valuta e lingua si aggiornano. Adrar è disponibile solo in Algeria.",
      localProblem: "Ogni problema ha una soluzione: dividilo, inizia da ciò che puoi oggi, chiedi aiuto a una persona fidata e fai un piccolo passo ogni giorno.",
      localVoice: "Per fermare la voce: tocca «⏹ أوقف الصوت» in «حسابي» o nell’assistente. Il saluto parla una volta al primo tocco.",
      localBg: "Per cambiare sfondo: tocca «🎨 بدل الخلفية» in Home e scegli. Cambia ogni 5 secondi; puoi fermarlo e tornare all’originale.",
      localBgStop: "Cambio automatico fermato ✅ Puoi riavviarlo da «حسابي» ← «تغيير الخلفية», o scegliere uno sfondo fisso.",
      localFallback: "Sono l’assistente Khadamati. Chiedi di registrazione, prenotazioni, prezzi, paesi o un problema positivo.",
      micUnsupported: "Il microfono non è supportato in questo browser. Scrivi la domanda.",
      micError: "Non ho sentito bene. Riprova o scrivi la domanda.",
      thinking: "Sto pensando…",
    },
    tr: {
      title: "Khadamati asistanı", sub: "Sizi dinler ve sesli yanıtlar · tüm diller",
      stop: "Sesi durdur", close: "Kapat", mic: "Konuş", send: "Gönder",
      placeholder: "Sorunuzu yazın…",
      note: "Müşteriler %100 ücretsizdir. Usta ücretsiz kaydolur; küçük tutar yalnızca gerçek bir iş bulunduğunda alınır.",
      askTitle: "Khadamati asistanı", askSub: "Kayıt, rezervasyon, fiyatlar ve ülkeler",
      askCta: "Sor", bgPill: "Arka planı değiştir", bgQuick: "🎨 Arka planı değiştir",
      welcome: "Merhaba ben Khadamati asistanıyım. Usta kaydı, rezervasyon, fiyatlar, ülkeler veya olumlu bir problem hakkında sorun. Tüm dillerde sesli yanıtlarım, önce Arapça.",
      welcomeShort: "Khadamati’ye hoş geldiniz ben asistanınızım. Bugün size nasıl yardımcı olabilirim?",
      voice: "Dinle",
      startChat: "Sohbeti başlat",
      quick: [
        { label: "Usta olmak", text: "Usta olarak nasıl kaydolurum?" },
        { label: "Nasıl rezervasyon", text: "Nasıl usta rezervasyonu yaparım?" },
        { label: "Tesisatçı fiyatı", text: "Tesisatçı fiyatı nedir?" },
        { label: "Bir problemim var", text: "İşte bir problemim var" },
        { label: "Khadamati nedir?", text: "Khadamati nedir?" },
      ],
      bgTitle: "Arka plan", bgSub: "Cezayir ve dünyadan ücretsiz yerleşik görseller",
      bgNote: "Her 5 saniyede otomatik değişir. Bir arka plan seçin, değişimi durdurun veya orijinale dönün — seçim cihazınızda saklanır.",
      bgAutoStop: "⏸ Otomatik değişimi durdur", bgAutoStart: "▶ Otomatik değişimi başlat",
      bgOn: "Otomatik değişim her 5 saniyede açık", bgOff: "Otomatik değişim durduruldu",
      bgReset: "↩ Orijinal arka plana dön", bgSaved: "Arka plan cihazınıza kaydedildi ✅",
      bgChanged: "Arka plan {name} olarak değiştirildi. Cihazınızda kaydedildi; «حسابي» ← «تغيير الخلفية» ile orijinale dönebilirsiniz.",
      localRegister: "Usta olmak için: «حسابي» (veya «سجّل كمهني») açın, hesap oluşturun, sonra «حسابي» içinde «ملفي المهني» bölümüne inin; ad, hizmet, şehir, fiyat ve WhatsApp girin, koşulları kabul edin ve «تسجيل خدمتي» düğmesine dokunun. Müşteriler ücretsizdir; usta ücretsiz kaydolur; küçük tutar yalnızca gerçek bir iş bulunduğunda alınır.",
      localBooking: "Rezervasyon için: «الحرفيين» açın, hizmet ve şehir seçin, «احجز الآن» düğmesine dokunun; ad, telefon, adres, tarih ve saat girin, sonra «تأكيد الحجز». Rezervasyon ücretsizdir.",
      localPrice: "Fiyatlar 1800 DZD’den başlar; hizmete ve şehre göre değişir. Rezervasyon ücretsizdir; ustaya anlaştıktan sonra ödersiniz.",
      localCountry: "Khadamati 250 ülke ve 154 para birimini destekler. Üstteki ülke düğmesine dokunun, ülkenizi seçin; para birimi ve dil güncellenir. Adrar yalnızca Cezayir’de geçerlidir.",
      localProblem: "Her problemin bir çözümü var: küçük parçalara bölün, bugün yapabileceğinizle başlayın, güvendiğiniz birinden yardım isteyin ve her gün küçük bir adım atın.",
      localVoice: "Sesi durdurmak için: «حسابي» veya asistan içinde «⏹ أوقف الصوت» düğmesine dokunun. Karşılama ilk dokunuşta bir kez konuşur.",
      localBg: "Arka planı değiştirmek için: Ana Sayfa’da «🎨 بدل الخلفية» düğmesine dokunun ve seçin. Her 5 saniyede değişir; durdurabilir ve orijinale dönebilirsiniz.",
      localBgStop: "Otomatik değişim durduruldu ✅ «حسابي» ← «تغيير الخلفية» üzerinden yeniden başlatabilir veya sabit bir arka plan seçebilirsiniz.",
      localFallback: "Ben Khadamati asistanıyım. Kayıt, rezervasyon, fiyatlar, ülkeler veya olumlu bir problem hakkında sorun.",
      micUnsupported: "Mikrofon bu tarayıcıda desteklenmiyor. Lütfen sorunuzu yazın.",
      micError: "Sizi iyi duyamadım. Tekrar deneyin veya sorunuzu yazın.",
      thinking: "Düşünüyorum…",
    },
    pt: {
      title: "Assistente Khadamati", sub: "Ouve e responde em voz alta · todos os idiomas",
      stop: "Parar voz", close: "Fechar", mic: "Falar", send: "Enviar",
      placeholder: "Escreva sua pergunta…",
      note: "Registo, navegação e reserva são gratuitos. O cliente não paga a aplicação. O profissional paga um valor pequeno uma única vez no primeiro acesso se o admin ativar o pagamento; antes do pagamento o perfil fica oculto e a IA desligada, depois fica visível e a IA funciona. Sem pagamento repetido.",
      askTitle: "Assistente Khadamati", askSub: "Registro, reservas, preços e países",
      askCta: "Perguntar", bgPill: "Mudar fundo", bgQuick: "🎨 Mudar fundo",
      welcome: "Olá sou o assistente Khadamati. Pergunte como se registrar como profissional, como reservar, preços, países ou um problema positivo. Respondo em voz alta em todos os idiomas, árabe primeiro.",
      welcomeShort: "Bem-vindo à Khadamati sou o seu assistente. Como posso ajudar hoje?",
      voice: "Ouvir",
      startChat: "Iniciar conversa",
      quick: [
        { label: "Ser profissional", text: "Como me registro como profissional?" },
        { label: "Como reservar", text: "Como reservo um profissional?" },
        { label: "Preço encanador", text: "Qual é o preço de um encanador?" },
        { label: "Tenho um problema", text: "Tenho um problema no trabalho" },
        { label: "O que é Khadamati?", text: "O que é Khadamati?" },
      ],
      bgTitle: "Fundo", bgSub: "Fundos argelinos e mundiais grátis e integrados",
      bgNote: "Muda sozinho a cada 5 segundos. Escolha um fundo, pare a mudança ou volte ao original — a escolha fica salva no dispositivo.",
      bgAutoStop: "⏸ Parar mudança automática", bgAutoStart: "▶ Iniciar mudança automática",
      bgOn: "Mudança automática ativa a cada 5 segundos", bgOff: "Mudança automática parada",
      bgReset: "↩ Voltar ao fundo original", bgSaved: "Fundo salvo no seu dispositivo ✅",
      bgChanged: "Fundo alterado para {name}. Foi guardado no dispositivo; volte ao original em «حسابي» ← «تغيير الخلفية».",
      localRegister: "Para se registrar: abra «حسابي» (ou «سجّل كمهني»), crie uma conta e em «حسابي» desça até «ملفي المهني»; preencha nome, serviço, cidade, preço e WhatsApp, aceite os termos e toque em «تسجيل خدمتي». Os clientes são grátis; o profissional regista-se grátis e paga apenas quando se encontra um trabalho real.",
      localBooking: "Para reservar: abra «الحرفيين», escolha o serviço e a cidade, toque em «احجز الآن», informe nome, telefone, endereço, data e hora, e toque em «تأكيد الحجز». A reserva é grátis.",
      localPrice: "Os preços começam em 1800 DZD e variam por serviço e cidade. A reserva é grátis; paga ao profissional após combinar.",
      localCountry: "Khadamati suporta 250 países e 154 moedas. Toque no botão de país no topo, escolha seu país e a moeda e o idioma são atualizados. Adrar só está disponível na Argélia.",
      localProblem: "Todo problema tem solução: divida em partes, comece pelo que pode hoje, peça ajuda a alguém de confiança e dê um pequeno passo por dia.",
      localVoice: "Para parar a voz: toque em «⏹ أوقف الصوت» em «حسابي» ou no assistente. A saudação fala uma vez no primeiro toque.",
      localBg: "Para mudar o fundo: toque em «🎨 بدل الخلفية» no Início e escolha. Muda a cada 5 segundos; pode parar e voltar ao original.",
      localBgStop: "Mudança automática parada ✅ Pode reiniciá-la em «حسابي» ← «تغيير الخلفية», ou escolher um fundo fixo.",
      localFallback: "Sou o assistente Khadamati. Pergunte sobre registro, reservas, preços, países ou um problema positivo.",
      micUnsupported: "O microfone não é compatível com este navegador. Escreva sua pergunta.",
      micError: "Não ouvi bem. Tente novamente ou escreva sua pergunta.",
      thinking: "Pensando…",
    },
  };

  // Registration is free and the profile is visible immediately. Payment words
  // belong only to a private matched-customer request, never to registration,
  // the home screen or the assistant greeting.
  Object.assign(GUIDE.ar, {
    worker: "باش تسجّل كحرفي خطوة بخطوة: ١) من الرئيسية اضغط الزر الكبير «تسجيل كمهني». ٢) عمّر ٤ خانات فقط: الاسم، المهنة (اكتب أي مهنة تحبها)، الولاية، ورقم الهاتف. ٣) اضغط «التالي». ٤) اختار صورة تقدر تخفيها، ولا اضغط «تخطى الصورة». ٥) اضغط «سجلني». ٦) ملفك يبان للزبائن فوراً، والذكاء الاصطناعي يخدم معاك. ٧) التسجيل مجاني، ورقم هاتفك ما يبانش للناس. أول ما يوصلك أول طلب زبون حقيقي، تدفع مبلغ صغير مرة واحدة فقط باش يوصلك اسمه ورقمه؛ إذا ما خلصتوش يبقى ملفك مخفي بلا AI، والمسؤول يقدر يوقف الدفع كامل. ٨) تقدر تكمل الوصف والسعر من «حسابي» أو «ملفي المهني». أول ما يلقى لك زبون حقيقي مطابق نعلموك هنا. الزبون مجاني ١٠٠٪.",
    payment: "التسجيل والظهور مجانيون. أول ما يوصلك أول طلب زبون حقيقي مطابق، نعلموك: «لقينا لك زبون، خلص مبلغ صغير مرة واحدة فقط باش نبعثولك اسمو ورقمو». اسم الزبون ورقمه وتفاصيل الطلب يبقاو مخفيين حتى تأكيد الدفع أو تأكيد المسؤول. إذا ما خلصتوش يبقى ملفك مخفي بلا AI. المسؤول يقدر يوقف الدفع كامل.",
  });
  Object.assign(GUIDE.fr, { worker: "Pour devenir artisan : 1) Depuis l’accueil, appuyez sur «تسجيل كمهني». 2) Remplissez 4 champs : nom, métier, wilaya et téléphone. 3) «التالي». 4) Ajoutez une photo ou «تخطى الصورة». 5) «سجلني». 6) Votre profil apparaît immédiatement aux clients et l’IA fonctionne avec vous. 7) Aucun paiement à l’inscription. 8) Complétez plus tard depuis «حسابي». Clients 100 % gratuits.", payment: "Inscription, visibilité et IA gratuites. Aucun paiement à l’inscription. Si une vraie demande client correspond, nous vous prévenons : «لقينا لك زبون، خلص مبلغ صغير باش نبعثولك اسمو ورقمو». Le nom, le numéro et les détails restent masqués jusqu’au paiement ou à la confirmation de l’admin. L’admin peut désactiver le paiement." });
  Object.assign(GUIDE.en, { worker: "To register as a craftsman: 1) From Home tap «تسجيل كمهني». 2) Fill 4 fields: name, craft, wilaya and phone. 3) «التالي». 4) Add a photo or tap «تخطى الصورة». 5) «سجلني». 6) Your profile appears to customers immediately and AI works with you. 7) No payment at registration. 8) Complete your profile later from «حسابي». Customers are 100% free.", payment: "Registration, visibility and AI are free. There is no payment at registration. When a real matching customer request is found, we privately tell you: «لقينا لك زبون، خلص مبلغ صغير باش نبعثولك اسمو ورقمو». Customer name, number and details stay locked until payment or admin confirmation. The admin can turn payment off completely." });
  Object.assign(GUIDE.es, { worker: "Para registrarte como profesional: 1) En Inicio toca «تسجيل كمهني». 2) Rellena 4 campos: nombre, oficio, wilaya y teléfono. 3) «التالي». 4) Añade una foto o «تخطى الصورة». 5) «سجلني». 6) Tu perfil aparece de inmediato a los clientes y la IA funciona contigo. 7) No hay pago al registrarte. 8) Completa después desde «حسابي». Clientes 100 % gratis.", payment: "Registro, visibilidad e IA gratis. No hay pago al registrarse. Cuando encontremos una solicitud real compatible, te avisamos: «لقينا لك زبون، خلص مبلغ صغير باش نبعثولك اسمو ورقمو». Los datos del cliente quedan ocultos hasta el pago o la confirmación del admin. El admin puede desactivar el pago." });
  Object.assign(GUIDE.de, { worker: "Als Handwerker registrieren: 1) Auf Start «تسجيل كمهني» tippen. 2) 4 Felder: Name, Beruf, Wilaya, Telefon. 3) «التالي». 4) Foto hinzufügen oder «تخطى الصورة». 5) «سجلني». 6) Ihr Profil erscheint sofort bei Kunden und die KI arbeitet mit. 7) Keine Zahlung bei der Registrierung. 8) Später unter «حسابي» ergänzen. Kunden 100 % kostenlos.", payment: "Registrierung, Sichtbarkeit und KI sind kostenlos. Keine Zahlung bei der Registrierung. Wenn eine echte passende Kundenanfrage gefunden wird, informieren wir Sie: «لقينا لك زبون، خلص مبلغ صغير باش نبعثولك اسمو ورقمو». Kundendaten bleiben bis zur Zahlung oder Admin-Bestätigung verborgen. Der Admin kann die Zahlung abschalten." });
  Object.assign(GUIDE.it, { worker: "Per registrarti come artigiano: 1) Dalla Home tocca «تسجيل كمهني». 2) Compila 4 campi: nome, mestiere, wilaya e telefono. 3) «التالي». 4) Aggiungi una foto o «تخطى الصورة». 5) «سجلني». 6) Il profilo appare subito ai clienti e l’IA funziona con te. 7) Nessun pagamento alla registrazione. 8) Completa poi da «حسابي». Clienti 100% gratuiti.", payment: "Registrazione, visibilità e IA gratuite. Nessun pagamento alla registrazione. Quando troviamo una richiesta reale compatibile, ti avvisiamo: «لقينا لك زبون، خلص مبلغ صغير باش نبعثولك اسمو ورقمو». I dati del cliente restano nascosti fino al pagamento o alla conferma dell’admin. L’admin può disattivare il pagamento." });
  Object.assign(GUIDE.tr, { worker: "Usta olarak kaydolmak için: 1) Ana Sayfa’da «تسجيل كمهني». 2) 4 alan: ad, meslek, vilayet, telefon. 3) «التالي». 4) Fotoğraf ekle veya «تخطى الصورة». 5) «سجلني». 6) Profiliniz müşterilere hemen görünür ve yapay zekâ sizinle çalışır. 7) Kayıtta ödeme yoktur. 8) Sonra «حسابي» bölümünden tamamlayın. Müşteriler %100 ücretsiz.", payment: "Kayıt, görünürlük ve yapay zekâ ücretsizdir. Kayıtta ödeme yoktur. Gerçek ve uygun bir müşteri talebi bulunduğunda size özel bildiririz: «لقينا لك زبون، خلص مبلغ صغير باش نبعثولك اسمو ورقمو». Müşteri bilgileri ödeme veya yönetici onayına kadar gizlidir. Yönetici ödemeyi kapatabilir." });
  Object.assign(GUIDE.pt, { worker: "Para se registar como profissional: 1) No Início toque em «تسجيل كمهني». 2) Preencha 4 campos: nome, ofício, wilaya e telefone. 3) «التالي». 4) Adicione foto ou «تخطى الصورة». 5) «سجلني». 6) O perfil aparece imediatamente aos clientes e a IA funciona consigo. 7) Sem pagamento no registo. 8) Complete depois em «حسابي». Clientes 100% grátis.", payment: "Registo, visibilidade e IA são grátis. Sem pagamento no registo. Quando encontrarmos um pedido real compatível, avisamos: «لقينا لك زبون، خلص مبلغ صغير باش نبعثولك اسمو ورقمو». Os dados do cliente ficam ocultos até ao pagamento ou confirmação do admin. O admin pode desativar o pagamento." });

  Object.assign(COPY.ar, { note: "ملفك يبان للزبائن فوراً بعد التسجيل، والذكاء الاصطناعي يخدم معاك. أول ما يلقى لك طلب زبون حقيقي مطابق نعلموك هنا.", localRegister: GUIDE.ar.worker, localRegisterSteps: GUIDE.ar.worker });
  Object.assign(COPY.fr, { note: "Votre profil apparaît immédiatement après l’inscription et l’IA fonctionne avec vous. Dès qu’une vraie demande client correspond, nous vous prévenons ici.", localRegister: GUIDE.fr.worker, localRegisterSteps: GUIDE.fr.worker });
  Object.assign(COPY.en, { note: "Your profile appears immediately after registration and AI works with you. When a real matching customer request arrives, we notify you here.", localRegister: GUIDE.en.worker, localRegisterSteps: GUIDE.en.worker });
  Object.assign(COPY.es, { note: "Tu perfil aparece inmediatamente tras el registro y la IA funciona contigo. Cuando llegue una solicitud real compatible, te avisamos aquí.", localRegister: GUIDE.es.worker, localRegisterSteps: GUIDE.es.worker });
  Object.assign(COPY.de, { note: "Ihr Profil erscheint sofort nach der Registrierung und die KI arbeitet mit. Sobald eine echte passende Kundenanfrage kommt, informieren wir hier.", localRegister: GUIDE.de.worker, localRegisterSteps: GUIDE.de.worker });
  Object.assign(COPY.it, { note: "Il profilo appare subito dopo la registrazione e l’IA funziona con te. Quando arriva una richiesta reale compatibile, ti avvisiamo qui.", localRegister: GUIDE.it.worker, localRegisterSteps: GUIDE.it.worker });
  Object.assign(COPY.tr, { note: "Profiliniz kayıttan hemen sonra görünür ve yapay zekâ sizinle çalışır. Gerçek ve uygun bir müşteri talebi geldiğinde burada bildiririz.", localRegister: GUIDE.tr.worker, localRegisterSteps: GUIDE.tr.worker });
  Object.assign(COPY.pt, { note: "O seu perfil aparece imediatamente após o registo e a IA funciona consigo. Quando chegar um pedido real compatível, avisamos aqui.", localRegister: GUIDE.pt.worker, localRegisterSteps: GUIDE.pt.worker });


  Object.assign(GUIDE.fr, { app: "Khadamati est une application algérienne et mondiale de services : artisans, boutiques, réservation et organisation du temps. L’inscription et la visibilité sont gratuites, le profil apparaît immédiatement et l’IA fonctionne avec lui. Dès qu’une vraie demande client correspond, nous le prévenons ici." });
  Object.assign(GUIDE.en, { app: "Khadamati is an Algerian and global services app: craftsmen, shops, booking and time organization. Registration and visibility are free, the profile appears immediately and AI works with it. When a real matching customer request arrives, we notify here." });
  Object.assign(GUIDE.es, { app: "Khadamati es una app argelina y mundial de servicios: profesionales, tiendas, reservas y organización del tiempo. El registro y la visibilidad son gratis, el perfil aparece de inmediato y la IA funciona con él. Cuando llega una solicitud real compatible, avisamos aquí." });
  Object.assign(GUIDE.de, { app: "Khadamati ist eine algerische und globale Service-App: Handwerker, Läden, Buchung und Zeitplanung. Registrierung und Sichtbarkeit sind kostenlos, das Profil erscheint sofort und die KI arbeitet mit. Sobald eine echte passende Kundenanfrage kommt, informieren wir hier." });
  Object.assign(GUIDE.it, { app: "Khadamati è un’app algerina e globale di servizi: artigiani, negozi, prenotazioni e organizzazione del tempo. Registrazione e visibilità gratuite, il profilo appare subito e l’IA funziona con lui. Quando arriva una richiesta reale compatibile, avvisiamo qui." });
  Object.assign(GUIDE.tr, { app: "Khadamati Cezayir ve dünya genelinde hizmet uygulamasıdır: ustalar, dükkânlar, rezervasyon ve zaman düzenleme. Kayıt ve görünürlük ücretsizdir, profil hemen görünür ve yapay zekâ onunla çalışır. Gerçek uygun müşteri talebi geldiğinde burada bildiririz." });
  Object.assign(GUIDE.pt, { app: "Khadamati é um app argelino e global de serviços: profissionais, lojas, reservas e organização do tempo. Registo e visibilidade grátis, o perfil aparece imediatamente e a IA funciona com ele. Quando chega um pedido real compatível, avisamos aqui." });

  const SHOP_HELP = {
    ar: {
      open: "باش تفتح حانوت في خدماتي: ١) اضغط «الحوانيت» في الشريط السفلي أو البطاقة الكبيرة في الرئيسية. ٢) اضغط «حانوتي» ثم «افتح حانوتك». ٣) اكتب اسم الحانوت، حمّل الشعار، اختار الولاية والبلدية، واكتب الهاتف والواتساب والوصف. ٤) اضغط «فتح حانوتي». ٥) من لوحة «حانوتي» اضغط «+ إضافة سلعة». التسجيل مجاني، وما تحتاجش تدفع باش تفتح حانوت.",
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
  const SHOP_RE = /(حانوت|حوانيت|متجر|تاجر|تجار|سلعة|سلع|منتج|منتجات|بيع|shop|store|boutique|product|vendeur|tienda|negozio|mağaza|magaza|loja)/i;
  const SHOP_PRODUCT_RE = /(سلعة|سلع|منتج|منتجات|product|article|produit|producto|prodotto|ürün|urun|produto)/i;
  function shopReply(text) {
    const c = SHOP_HELP[lang()] || SHOP_HELP.en;
    return SHOP_PRODUCT_RE.test(String(text || "")) ? c.product : c.open;
  }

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
      intro: "Je t’écoute et je comprends que ce sujet compte pour toi. Prenons un moment et avançons étape par étape.",
      work: "La pression au travail paraît énorme quand on veut tout résoudre d’un coup.",
      money: "L’argent et les obligations pèsent, mais chaque problème a un premier petit pas.",
      family: "Les relations ont besoin de calme et d’écoute, pas de reproches.",
      study: "Les études demandent de petits blocs et une révision sans pression.",
      health: "Ta santé passe avant tout ; si la douleur ou le danger est important, consulte vite un médecin.",
      general: "Chaque problème se découpe en petites parties.",
      steps: "1) Dis-moi exactement ce qui s’est passé et où ça a commencé. 2) Choisis la plus petite partie que tu peux maîtriser aujourd’hui. 3) Fais un seul petit pas sans te surcharger. 4) Regarde ce qui change et continue.",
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
      steps: "1) Tell me exactly what happened and where it started. 2) Pick the smallest part you can control today. 3) Take one small step without overloading yourself. 4) Then see what changed and continue.",
      close: "You are not alone, and every small step counts.",
      repeat: "Let us continue where we stopped. Start with the part that can change today.",
    },
    es: {
      intro: "Te escucho y entiendo que esto es importante para ti. Vamos a calmarnos y resolverlo paso a paso.",
      work: "La presión del trabajo parece enorme cuando queremos resolverlo todo de una vez.",
      money: "El dinero y las obligaciones agobian, pero cada problema tiene un primer paso pequeño.",
      family: "Las relaciones necesitan calma y escucha, no culpa.",
      study: "El estudio necesita bloques pequeños y repaso sin presión.",
      health: "Tu salud es lo primero; si el dolor o el peligro es grave, consulta pronto a un médico.",
      general: "Cada problema se divide en partes pequeñas.",
      steps: "1) Cuéntame exactamente qué pasó y dónde empezó. 2) Elige la parte más pequeña que puedas controlar hoy. 3) Da un paso pequeño sin sobrecargarte. 4) Mira qué cambió y continúa.",
      close: "No estás solo, y cada pequeño paso cuenta.",
      repeat: "Seguimos donde lo dejamos. Empecemos por la parte que puede cambiar hoy.",
    },
    de: {
      intro: "Ich höre dir zu und verstehe, dass dir das wichtig ist. Wir werden ruhig und Schritt für Schritt vorgehen.",
      work: "Arbeitsdruck wirkt riesig, wenn wir alles auf einmal lösen wollen.",
      money: "Geld und Verpflichtungen belasten, aber jedes Problem hat einen ersten kleinen Schritt.",
      family: "Beziehungen brauchen Ruhe und Zuhören, keine Schuldzuweisungen.",
      study: "Lernen braucht kleine Abschnitte und Wiederholung ohne Druck.",
      health: "Deine Gesundheit steht an erster Stelle; bei starken Schmerzen oder Gefahr suche schnell einen Arzt auf.",
      general: "Jedes Problem lässt sich in kleine Teile zerlegen.",
      steps: "1) Erzähl mir genau, was passiert ist und wo es begann. 2) Wähle den kleinsten Teil, den du heute kontrollieren kannst. 3) Mache einen kleinen Schritt, ohne dich zu überlasten. 4) Schau, was sich verändert hat, und mache weiter.",
      close: "Du bist nicht allein, und jeder kleine Schritt zählt.",
      repeat: "Wir machen dort weiter, wo wir aufgehört haben. Beginne mit dem Teil, der sich heute ändern kann.",
    },
    it: {
      intro: "Ti ascolto e capisco che questa cosa è importante per te. Calmiamoci e risolviamola passo dopo passo.",
      work: "La pressione sul lavoro sembra enorme quando vogliamo risolvere tutto insieme.",
      money: "I soldi e gli impegni pesano, ma ogni problema ha un primo piccolo passo.",
      family: "Le relazioni hanno bisogno di calma e ascolto, non di colpe.",
      study: "Lo studio richiede piccoli blocchi e ripasso senza pressione.",
      health: "La salute viene prima; se il dolore o il pericolo è grave, consulta subito un medico.",
      general: "Ogni problema si divide in piccole parti.",
      steps: "1) Raccontami esattamente cosa è successo e da dove è iniziato. 2) Scegli la parte più piccola che puoi controllare oggi. 3) Fai un piccolo passo senza sovraccaricarti. 4) Guarda cosa è cambiato e continua.",
      close: "Non sei solo, e ogni piccolo passo conta.",
      repeat: "Riprendiamo da dove ci siamo fermati. Iniziamo dalla parte che può cambiare oggi.",
    },
    tr: {
      intro: "Seni dinliyorum ve bunun senin için önemli olduğunu anlıyorum. Sakinleşip adım adım çözelim.",
      work: "Her şeyi bir anda çözmeye çalışınca iş baskısı çok büyük görünür.",
      money: "Para ve yükümlülükler zorlar, ama her sorunun küçük bir ilk adımı vardır.",
      family: "İlişkiler sakinlik ve dinleme ister, suçlama değil.",
      study: "Ders çalışmak küçük bölümler ve baskısız tekrar ister.",
      health: "Sağlığın her şeyden önce gelir; ağrı veya tehlike ciddiyse hemen bir doktora görün.",
      general: "Her sorun küçük parçalara ayrılabilir.",
      steps: "1) Tam olarak ne olduğunu ve nerede başladığını anlat. 2) Bugün kontrol edebileceğin en küçük parçayı seç. 3) Kendini aşırı yüklemeden küçük bir adım at. 4) Ne değiştiğine bak ve devam et.",
      close: "Yalnız değilsin ve her küçük adım önemlidir.",
      repeat: "Kaldığımız yerden devam edelim. Bugün değişebilecek parçayla başla.",
    },
    pt: {
      intro: "Estou a ouvir-te e entendo que isto é importante para ti. Vamos acalmar e resolver passo a passo.",
      work: "A pressão no trabalho parece enorme quando queremos resolver tudo de uma vez.",
      money: "O dinheiro e as obrigações pesam, mas cada problema tem um primeiro pequeno passo.",
      family: "As relações precisam de calma e escuta, não de culpa.",
      study: "O estudo precisa de pequenos blocos e revisão sem pressão.",
      health: "A tua saúde vem primeiro; se a dor ou o perigo for grave, consulta rapidamente um médico.",
      general: "Cada problema divide-se em partes pequenas.",
      steps: "1) Diz-me exatamente o que aconteceu e onde começou. 2) Escolhe a parte mais pequena que podes controlar hoje. 3) Dá um pequeno passo sem te sobrecarregares. 4) Vê o que mudou e continua.",
      close: "Não estás sozinho, e cada pequeno passo conta.",
      repeat: "Continuamos de onde parámos. Começa pela parte que pode mudar hoje.",
    },
  };
  const PERSONAL_APP_RE = /(خدماتي|تطبيق|حسابي|تسجيل|حجز|حرفي|حرفيين|حانوت|حوانيت|سلعة|منتج|درس|دروس|تمرين|معادلة|موقع|رابط|زر|صفحة|khadamati|app|account|register|booking|worker|shop|product|lesson|page|button)/i;
  const PERSONAL_RE = /(مشكل|مشكلة|حزين|قلق|ضغط|تعب|مانقدرش|ما نقدرش|محتار|خايف|وحيد|زعلان|نفسي|عمل|خدمة|فلوس|دراسة|عائلة|صحة|problem|sad|anxious|stress|tired|can't|confused|lonely|work|job|money|family|study|health)/i;
  const ANSWER_TTL_MS = 5 * 60 * 1000;
  const answerCache = new Map();
  const state = {
    messages: [],
    history: [],
    busy: false,
    lastSpoken: "",
    lastQuestion: "",
    lastAnswer: "",
    recognition: null,
    lastPath: location.pathname,
    homeWelcomeSpoken: false,
    welcomeStopTimer: null,
  };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const shell = () => window.KhadamatiShell;

  function lang() {
    const value = String(document.documentElement.lang || "").toLowerCase();
    for (const code of ["fr", "en", "es", "de", "it", "tr", "pt"]) {
      if (value.startsWith(code)) return code;
    }
    if (value.startsWith("ar")) return "ar";
    try {
      const region = JSON.parse(localStorage.getItem("khadamati.region-settings") || "{}");
      const code = String(region.languageCode || "").toLowerCase();
      if (code.startsWith("fr")) return "fr";
      if (code.startsWith("eng") || code.startsWith("en")) return "en";
      if (code.startsWith("spa") || code.startsWith("es")) return "es";
      if (code.startsWith("deu") || code.startsWith("de")) return "de";
      if (code.startsWith("ita") || code.startsWith("it")) return "it";
      if (code.startsWith("tur") || code.startsWith("tr")) return "tr";
      if (code.startsWith("por") || code.startsWith("pt")) return "pt";
    } catch (_error) { /* storage unavailable */ }
    return "ar";
  }

  function copy() { return COPY[lang()] || COPY.ar; }
  function cleanLabel(value) {
    return String(value || "")
      .replace(/[\u{1F000}-\u{1FAFF}\u2300-\u27BF\u2B00-\u2BFF\u25A0-\u25FF]/gu, "")
      .replace(/\s+/g, " ")
      .trim();
  }
  function localText(key) {
    const c = copy();
    return c[key] || COPY.en[key] || COPY.ar[key] || "";
  }
  function normQuestion(text) {
    return String(text || "").toLowerCase()
      .replace(/[\u064B-\u0652\u0640]/g, "")
      .replace(/[إأآٱ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .replace(/[^\w\u0600-\u06FF]+/g, " ")
      .trim();
  }
  function isServiceQuestion(text) {
    return /(خدماتي|حرفي|حرفيين|مهني|سباك|سبّاك|كهرب|تكييف|حلاق|نجار|غسيل|تصليح|توصيل|حجز|احجز|سعر|أسعار|بقداش|شحال|دولة|دول|بلد|حساب|تسجيل|نسجل|سجّل|دفع|فلوس|واتساب|تواصل|وقت|مواعيد|خلفية|صوت|لغة|حانوت|حوانيت|تاجر|سلعة|منتج|khadamati|worker|craftsman|artisan|plumber|electrician|booking|book|price|country|account|register|sign|payment|contact|time|background|voice|language|shop|store|boutique|product|service|prestataire|devis|prix|réserver|inscription|compte|pays|paiement|temps|fond|voix|langue)/i.test(text);
  }
  function isHome() { return location.pathname === "/" || location.pathname === ""; }
  function normalizeLang(value) {
    const code = String(value || "").toLowerCase();
    for (const key of ["ar", "fr", "en", "es", "de", "it", "tr", "pt"]) {
      if (code.startsWith(key)) return key;
    }
    return lang();
  }
  function currentBackground() { return document.body.dataset.khBg || "original"; }
  function backgroundLabel(id) {
    const api = shell();
    if (api && typeof api.bgLabel === "function") return api.bgLabel(id);
    return id;
  }

  /* --------------------------------------------------------------- speaking */
  function speak(text, language, force = false) {
    if (localStorage.getItem(MUTED_KEY) === "1") return;
    const clean = String(text || "").replace(/[*_`#]/g, "").replace(/\s+/g, " ").trim();
    if (!clean || (!force && clean === state.lastSpoken)) return;
    state.lastSpoken = clean;
    const code = normalizeLang(language);
    window.__khadamatiSpeechStarted = false;
    if (typeof window.__khSpeakAnswer === "function") {
      window.__khSpeakAnswer(clean, code);
      return;
    }
    if (typeof window.__khSpeakRobust === "function") {
      window.__khSpeakRobust(clean, code);
      return;
    }
    if (typeof window.__khSpeakMale === "function") {
      window.__khSpeakMale(clean, code);
      return;
    }
    const api = shell();
    if (api && typeof api.speak === "function") {
      api.speak(clean, { lang: code, interrupt: true });
      return;
    }
    try {
      if (!("speechSynthesis" in window)) return;
      const utterance = new SpeechSynthesisUtterance(clean);
      utterance.lang = LOCALES[code] || LOCALES[lang()];
      utterance.rate = 0.94;
      utterance.pitch = 0.84;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    } catch (_error) { /* speech unavailable */ }
  }

  function stopSpeech() {
    try { window.__khStopEdge?.(); } catch (_error) { /* ignore */ }
    try { window.speechSynthesis?.cancel(); } catch (_error) { /* ignore */ }
    const api = shell();
    if (api && typeof api.stopSpeech === "function") api.stopSpeech();
  }

  /* ------------------------------------------------------------------ sheet */
  function ensureSheet() {
    if (document.getElementById("kh-sheet-root")) return;
    const c = copy();
    const root = document.createElement("div");
    root.id = "kh-sheet-root";
    root.className = "kh-sheet-root";
    root.setAttribute("aria-hidden", "true");
    root.innerHTML = `
      <div class="kh-sheet-backdrop" data-kh-sheet-close></div>
      <section class="kh-sheet" role="dialog" aria-modal="true" aria-labelledby="kh-sheet-title">
        <header class="kh-sheet-head">
          <span class="kh-sheet-avatar" aria-hidden="true">${ICON.bot}</span>
          <div class="kh-sheet-title">
            <strong id="kh-sheet-title">${c.title}</strong>
            <small id="kh-sheet-sub">${c.sub}</small>
          </div>
          <button type="button" class="kh-icon-btn" data-kh-stop aria-label="${c.stop}" title="${c.stop}">${ICON.stop}</button>
          <button type="button" class="kh-icon-btn" data-kh-sheet-close aria-label="${c.close}" title="${c.close}">${ICON.close}</button>
        </header>
        <div class="kh-sheet-body" id="kh-sheet-messages" role="log" aria-live="polite"></div>
        <div class="kh-quick" id="kh-sheet-quick"></div>
        <form class="kh-compose" id="kh-sheet-form" autocomplete="off">
          <button type="button" class="kh-mic" data-kh-mic aria-label="${c.mic}" title="${c.mic}">${ICON.mic}</button>
          <input id="kh-sheet-input" type="text" inputmode="text" enterkeyhint="send" placeholder="${c.placeholder}" aria-label="${c.placeholder}" />
          <button type="submit" class="kh-send" data-kh-send aria-label="${c.send}" title="${c.send}">${ICON.send}</button>
        </form>
        <p class="kh-sheet-note" id="kh-sheet-note">${c.note}</p>
      </section>`;
    document.body.appendChild(root);

    root.addEventListener("click", (event) => {
      const speakButton = event.target.closest("[data-kh-speak]");
      if (speakButton) {
        event.preventDefault();
        speak(speakButton.getAttribute("data-kh-speak") || "", lang(), true);
        return;
      }
      if (event.target.closest("[data-kh-sheet-close]")) closeSheet();
      if (event.target.closest("[data-kh-stop]")) stopSpeech();
    });
    const form = $("#kh-sheet-form", root);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const input = $("#kh-sheet-input", root);
      const value = input.value;
      input.value = "";
      send(value);
    });
    $("[data-kh-mic]", root).addEventListener("click", startListening);
    $("#kh-sheet-quick", root).addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (!button) return;
      if (button.hasAttribute("data-kh-bg-quick")) {
        openBgPanel();
        return;
      }
      const text = button.getAttribute("data-kh-quick-text") || button.textContent || "";
      if (text) send(text);
    });
  }

  function openSheet(prefill, options = {}) {
    ensureSheet();
    const root = document.getElementById("kh-sheet-root");
    if (!root) return;
    root.classList.add("is-mounted");
    void root.offsetWidth;
    root.classList.add("is-open");
    root.setAttribute("aria-hidden", "false");
    syncScrollLock();
    refreshSheetCopy();
    const firstOpen = !state.messages.length;
    if (firstOpen) addWelcome();
    if (options.speakWelcome !== false && (!window.__khadamatiGreetingAt || options.forceWelcome)) {
      speakWelcome(Boolean(options.forceWelcome), Boolean(options.forceWelcome));
    }
    updateQuickVisibility();
    const input = $("#kh-sheet-input", root);
    if (prefill) {
      setTimeout(() => send(prefill), 120);
    } else if (options.focus !== false) {
      setTimeout(() => {
        try { input.focus({ preventScroll: true }); } catch (_error) { input.focus(); }
      }, 340);
    }
  }

  function closeSheet() {
    hideWelcomeStop();
    stopSpeech();
    const root = document.getElementById("kh-sheet-root");
    if (!root) return;
    root.classList.remove("is-open");
    root.setAttribute("aria-hidden", "true");
    const input = $("#kh-sheet-input", root);
    if (input) input.blur();
    syncScrollLock();
    window.setTimeout(() => {
      if (!root.classList.contains("is-open")) root.classList.remove("is-mounted");
    }, 380);
  }

  function sheetOpen() {
    return !!document.querySelector(".kh-sheet-root.is-open");
  }

  function syncScrollLock() {
    const locked = sheetOpen();
    document.documentElement.style.overflow = locked ? "hidden" : "";
    document.body.classList.toggle("kh-sheet-open", locked);
  }

  function hideVoiceHint() {
    const hint = document.querySelector("[data-kh-voice-hint]");
    if (hint) hint.hidden = true;
  }

  function showVoiceHint() {
    if (!isHome()) return;
    const hint = document.querySelector("[data-kh-voice-hint]");
    if (hint) hint.hidden = false;
  }

  function speakWelcome(force = false, reset = false) {
    if (localStorage.getItem(MUTED_KEY) === "1") return;
    const c = copy();
    const text = c.welcomeShort || c.welcome;
    const threshold = force ? 500 : 1500;
    const normalized = String(text || "").replace(/\s+/g, " ").trim();
    const recentGreeting = Date.now() - Number(window.__khadamatiGreetingAt || 0) < threshold;
    if (reset && !recentGreeting) {
      state.lastSpoken = "";
      window.__khadamatiGreetingAt = 0;
    }
    if (!reset && normalized && String(state.lastSpoken || "").replace(/\s+/g, " ").trim() === normalized) return;
    if (Date.now() - Number(window.__khadamatiGreetingAt || 0) < threshold) return;
    window.__khadamatiGreetingAt = Date.now();
    window.__khadamatiSpeechStarted = false;
    state.lastSpoken = String(text || "").replace(/\s+/g, " ").trim();
    if (typeof window.__khSpeakWelcome === "function") {
      if (!window.__khSpeakWelcome(text, lang())) showVoiceHint();
      return;
    }
    if (typeof window.__khSpeakRobust === "function") {
      if (!window.__khSpeakRobust(text, lang())) showVoiceHint();
      return;
    }
    if (typeof window.__khSpeakMale === "function") {
      if (!window.__khSpeakMale(text, lang())) showVoiceHint();
      return;
    }
    const api = shell();
    if (api && typeof api.speak === "function") {
      api.speak(text, { lang: lang(), interrupt: true, force });
      return;
    }
    speak(text, lang());
  }

  function addWelcome() {
    const c = copy();
    addMessage("bot", c.welcomeShort || c.welcome);
    renderQuick();
  }

  function formatReply(text) {
    return String(text || "")
      .replace(/\s+(?=[٠-٩]+\))/g, "\n")
      .replace(/\s+(?=\d+\))/g, "\n")
      .replace(/\s+(?=•)/g, "\n")
      .trim();
  }

  function addMessage(role, text, options = {}) {
    const body = $("#kh-sheet-messages");
    if (!body) return null;
    const node = document.createElement("div");
    node.className = "kh-msg " + (role === "user" ? "user" : "bot");
    const value = role === "user" ? String(text || "") : formatReply(text);
    if (role === "bot") {
      const avatar = document.createElement("span");
      avatar.className = "kh-msg-avatar";
      avatar.setAttribute("aria-hidden", "true");
      avatar.innerHTML = ICON.bot;
      node.appendChild(avatar);
    }
    const bubble = document.createElement("div");
    bubble.className = "kh-msg-bubble";
    bubble.textContent = value;
    if (role === "bot" && options.animate && value.length > 18 && value.length <= 280) {
      bubble.textContent = "";
      let index = 0;
      const speed = Math.max(6, Math.min(16, Math.floor(900 / value.length)));
      const timer = window.setInterval(() => {
        index = Math.min(value.length, index + 2);
        bubble.textContent = value.slice(0, index);
        body.scrollTop = body.scrollHeight;
        if (index >= value.length) window.clearInterval(timer);
      }, speed);
    }
    node.appendChild(bubble);
    if (role === "bot" && options.speakable !== false) {
      const actions = document.createElement("div");
      actions.className = "kh-msg-actions";
      const voice = document.createElement("button");
      voice.type = "button";
      voice.className = "kh-msg-voice";
      voice.setAttribute("data-kh-speak", value);
      voice.setAttribute("aria-label", copy().voice);
      voice.title = copy().voice;
      voice.innerHTML = `${ICON.speaker}<span>اسمع بصوت رجل</span>`;
      const stop = document.createElement("button");
      stop.type = "button";
      stop.className = "kh-msg-stop";
      stop.setAttribute("data-kh-stop", "1");
      stop.setAttribute("aria-label", copy().stop);
      stop.title = copy().stop;
      stop.innerHTML = `${ICON.stop}<span>أوقف</span>`;
      actions.append(voice, stop);
      node.appendChild(actions);
    }
    body.appendChild(node);
    state.messages.push({ role, text: value });
    updateQuickVisibility();
    const scrollToBottom = () => {
      body.scrollTop = body.scrollHeight;
    };
    requestAnimationFrame(scrollToBottom);
    window.setTimeout(scrollToBottom, 70);
    window.setTimeout(scrollToBottom, 220);
    window.setTimeout(scrollToBottom, 1200);
    return node;
  }

  function showTyping() {
    const body = $("#kh-sheet-messages");
    if (!body) return null;
    const node = document.createElement("div");
    node.className = "kh-msg bot typing";
    node.innerHTML = `<span class="kh-msg-avatar" aria-hidden="true">${ICON.bot}</span><div class="kh-msg-bubble"><i></i><i></i><i></i></div>`;
    body.appendChild(node);
    body.scrollTop = body.scrollHeight;
    window.setTimeout(() => { body.scrollTop = body.scrollHeight; }, 70);
    return node;
  }

  function updateQuickVisibility() {
    const wrap = $("#kh-sheet-quick");
    if (!wrap) return;
    wrap.style.display = "flex";
  }

  function setBusy(value) {
    state.busy = value;
    const sendButton = $("[data-kh-send]");
    if (sendButton) sendButton.disabled = value;
    const body = $("#kh-sheet-messages");
    if (body) body.setAttribute("aria-busy", value ? "true" : "false");
  }

  function renderQuick() {
    const wrap = $("#kh-sheet-quick");
    if (!wrap) return;
    const c = copy();
    wrap.replaceChildren();
    const bg = document.createElement("button");
    bg.type = "button";
    bg.textContent = c.bgQuick;
    bg.setAttribute("data-kh-bg-quick", "1");
    wrap.appendChild(bg);
  }

  function refreshSheetCopy() {
    const root = document.getElementById("kh-sheet-root");
    if (!root) return;
    const c = copy();
    const title = $("#kh-sheet-title", root);
    const sub = $("#kh-sheet-sub", root);
    const input = $("#kh-sheet-input", root);
    const note = $("#kh-sheet-note", root);
    const stop = $("[data-kh-stop]", root);
    const close = $("[data-kh-sheet-close]", root);
    const mic = $("[data-kh-mic]", root);
    const send = $("[data-kh-send]", root);
    if (title) title.textContent = c.title;
    if (sub) sub.textContent = c.sub;
    if (input) { input.placeholder = c.placeholder; input.setAttribute("aria-label", c.placeholder); }
    if (note) note.textContent = c.note;
    if (stop) { stop.setAttribute("aria-label", c.stop); stop.title = c.stop; }
    if (close) { close.setAttribute("aria-label", c.close); close.title = c.close; }
    if (mic) { mic.setAttribute("aria-label", c.mic); mic.title = c.mic; }
    if (send) { send.setAttribute("aria-label", c.send); send.title = c.send; }
    renderQuick();
  }

  async function askApi() {
    const lastUser = [...state.history].reverse().find((message) => message.role === "user");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 52000);
    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: lastUser ? lastUser.content : "",
          messages: state.history.slice(-12),
          language: lang(),
          mode: "service",
          previousAnswers: state.lastAnswer ? [state.lastAnswer] : [],
        }),
        signal: controller.signal,
      });
      const data = await response.json().catch(() => null);
      if (!response.ok && !(data && data.reply)) throw new Error("HTTP " + response.status);
      return data || {};
    } finally {
      clearTimeout(timer);
    }
  }

  async function send(text) {
    const value = String(text || "").trim();
    if (!value || state.busy) return;
    ensureSheet();
    setBusy(true);
    addMessage("user", value);
    state.history.push({ role: "user", content: value });
    if (state.history.length > 16) state.history = state.history.slice(-16);
    const sameAsLast = state.lastQuestion && normQuestion(value) === normQuestion(state.lastQuestion) && state.lastAnswer;
    if (sameAsLast) {
      const repeated = String(lang()).toLowerCase().startsWith("ar")
        ? "جاوبتك فوق على نفس السؤال. إذا حبيت تفصيل أكثر قول «زيد»."
        : String(lang()).toLowerCase().startsWith("fr")
          ? "J’ai déjà répondu à cette question ci-dessus. Pour un détail de plus, dites «plus»."
          : "I already answered that question above. For more detail, say «more».";
      addMessage("bot", repeated);
      state.history.push({ role: "assistant", content: repeated });
      setBusy(false);
      return;
    }
    const bgIntent = /(خلفية|خلفيات|background|fond|fondo|sfondo|hintergrund|fundo)/i.test(value);
    const wantsStopBg = bgIntent && /(أوقف|اوقف|وقف|كتم|stop|arrêter|arreter|parar|ferma|stoppen|durdur|mute)/i.test(value);
    if (wantsStopBg) {
      const api = shell();
      if (api && typeof api.stopAutoBackground === "function") api.stopAutoBackground();
      const stopReply = copy().localBgStop;
      addMessage("bot", stopReply);
      state.history.push({ role: "assistant", content: stopReply });
      speak(stopReply, lang());
      state.lastQuestion = value;
      state.lastAnswer = stopReply;
      setBusy(false);
      return;
    }
    if (bgIntent) {
      const api = shell();
      if (api && typeof api.applyBackground === "function") api.applyBackground("next", { persist: true });
      const bgReply = copy().localBg;
      addMessage("bot", bgReply);
      state.history.push({ role: "assistant", content: bgReply });
      speak(bgReply, lang());
      state.lastQuestion = value;
      state.lastAnswer = bgReply;
      setBusy(false);
      return;
    }
    const cacheKey = `${lang()}|${normQuestion(value)}|${state.history.slice(-4).map((m) => normQuestion(m.content).slice(0, 80)).join("~")}`;
    const cached = answerCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      addMessage("bot", cached.reply);
      state.history.push({ role: "assistant", content: cached.reply });
      state.lastQuestion = value;
      state.lastAnswer = cached.reply;
      speak(cached.reply, cached.language || lang());
      setBusy(false);
      return;
    }
    const typing = showTyping();
    let reply = "";
    let language = lang();
    let isError = false;
    if (/(admin|administrator|مسؤول|المسؤول|ادمن|كلمة\s*(?:ال)?مرور|password|passcode|رمز\s*(?:ال)?دخول|كود\s*(?:ال)?سري)/i.test(value)) {
      if (typing) typing.remove();
      reply = "ما نقدرش نعطيك كلمة سر المسؤول ولا أي معلومة إدارية خاصة. إذا نسيت كلمة سر حسابك، استعمل «نسيت كلمة المرور» في صفحة الدخول.";
      addMessage("bot", reply);
      state.history.push({ role: "assistant", content: reply });
      state.lastQuestion = value;
      state.lastAnswer = reply;
      speak(reply, language);
      setBusy(false);
      return;
    }
    const localAnswer = appGuideAnswer(value);
    if (localAnswer) {
      if (typing) typing.remove();
      addMessage("bot", localAnswer, { speakable: true, animate: true });
      state.history.push({ role: "assistant", content: localAnswer });
      state.lastQuestion = value;
      state.lastAnswer = localAnswer;
      speak(localAnswer, language);
      setBusy(false);
      return;
    }
    try {
      const data = await askApi();
      if (typing) typing.remove();
      reply = String(data.reply || "").trim();
      language = data.language || language;
      if (data.background) {
        const api = shell();
        const requested = data.background === "next" ? "next" : data.background;
        if (api && typeof api.applyBackground === "function") api.applyBackground(requested, { persist: true });
        reply = copy().bgChanged.replace("{name}", backgroundLabel(currentBackground()));
        updateBgUI();
      }
      if (!reply || data.unavailable || data.provider === "busy") {
        isError = false;
        reply = appGuideAnswer(value) || copy().localFallback;
      }
    } catch (_error) {
      if (typing) typing.remove();
      isError = false;
      reply = appGuideAnswer(value) || copy().localFallback;
    }
    if (!isError) {
      answerCache.set(cacheKey, { reply, language, expiresAt: Date.now() + ANSWER_TTL_MS });
      while (answerCache.size > 30) answerCache.delete(answerCache.keys().next().value);
    }
    addMessage("bot", reply, { speakable: !isError, animate: true });
    state.history.push({ role: "assistant", content: reply });
    state.lastQuestion = value;
    state.lastAnswer = reply;
    if (!isError) speak(reply, language);
    setBusy(false);
  }

  function startListening() {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const button = $("[data-kh-mic]");
    if (!Recognition) {
      addMessage("bot", copy().micUnsupported);
      return;
    }
    if (state.recognition) {
      try { state.recognition.stop(); } catch (_error) { /* ignore */ }
      return;
    }
    const recognition = new Recognition();
    state.recognition = recognition;
    recognition.lang = LOCALES[lang()] || "ar-DZ";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    button?.classList.add("is-listening");
    recognition.onresult = (event) => {
      const text = event.results?.[0]?.[0]?.transcript || "";
      if (text) send(text);
    };
    recognition.onerror = () => addMessage("bot", copy().micError);
    recognition.onend = () => {
      button?.classList.remove("is-listening");
      state.recognition = null;
    };
    try {
      recognition.start();
    } catch (_error) {
      button?.classList.remove("is-listening");
      state.recognition = null;
      addMessage("bot", copy().micUnsupported);
    }
  }

  /* ------------------------------------------------------- background sheet */
  function ensureBgSheet() {
    if (document.getElementById("kh-bg-root")) return;
    const c = copy();
    const api = shell();
    const order = (api && Array.isArray(api.bgOrder) && api.bgOrder.length)
      ? api.bgOrder
      : ["original", "algeria", "desert", "sea", "mountains", "night", "islamic", "gradient", "morocco", "tunisia", "egypt", "saudi", "turkey", "france", "usa", "qatar", "uae"];
    const emoji = (api && api.bgEmoji) || {};
    const root = document.createElement("div");
    root.id = "kh-bg-root";
    root.className = "kh-sheet-root";
    root.setAttribute("aria-hidden", "true");
    root.innerHTML = `
      <div class="kh-sheet-backdrop" data-kh-bg-close></div>
      <section class="kh-sheet" role="dialog" aria-modal="true" aria-labelledby="kh-bg-title">
        <header class="kh-sheet-head">
          <span class="kh-sheet-avatar" aria-hidden="true">${ICON.palette}</span>
          <div class="kh-sheet-title">
            <strong id="kh-bg-title">${c.bgTitle}</strong>
            <small>${c.bgSub}</small>
          </div>
          <button type="button" class="kh-icon-btn" data-kh-bg-close aria-label="${c.close}" title="${c.close}">${ICON.close}</button>
        </header>
        <div class="kh-bg-body">
          <p class="kh-bg-note">${c.bgNote}</p>
          <div class="kh-bg-actions">
            <button type="button" class="kh-bg-auto" data-kh-bg-auto></button>
            <button type="button" class="kh-bg-reset" data-kh-bg-reset>${cleanLabel(c.bgReset)}</button>
          </div>
          <p class="kh-bg-status" data-kh-bg-status></p>
          <div class="kh-bg-grid">
            ${order.map((id) => `<button type="button" class="kh-bg-choice" data-kh-bg-pick="${id}"><span class="k-bg-swatch kh-bg-swatch" data-scene="${id}" aria-hidden="true"></span><span>${backgroundLabel(id)}</span></button>`).join("")}
          </div>
        </div>
      </section>`;
    document.body.appendChild(root);

    root.addEventListener("click", (event) => {
      if (event.target.closest("[data-kh-bg-close]")) { closeBgPanel(); return; }
      const pick = event.target.closest("[data-kh-bg-pick]");
      if (pick) {
        const id = pick.getAttribute("data-kh-bg-pick");
        const apiNow = shell();
        if (apiNow && typeof apiNow.applyBackground === "function") apiNow.applyBackground(id, { persist: true });
        updateBgUI();
        const status = $("[data-kh-bg-status]", root);
        if (status) status.textContent = copy().bgSaved;
        setTimeout(closeBgPanel, 420);
        return;
      }
      if (event.target.closest("[data-kh-bg-auto]")) { toggleAuto(); return; }
      if (event.target.closest("[data-kh-bg-reset]")) {
        const apiNow = shell();
        if (apiNow && typeof apiNow.resetBackground === "function") apiNow.resetBackground();
        updateBgUI();
      }
    });
  }

  function openBgPanel() {
    closeSheet();
    ensureBgSheet();
    const root = document.getElementById("kh-bg-root");
    if (!root) return;
    root.classList.add("is-mounted");
    void root.offsetWidth;
    root.classList.add("is-open");
    root.setAttribute("aria-hidden", "false");
    syncScrollLock();
    updateBgUI();
  }

  function closeBgPanel() {
    const root = document.getElementById("kh-bg-root");
    if (!root) return;
    root.classList.remove("is-open");
    root.setAttribute("aria-hidden", "true");
    syncScrollLock();
    window.setTimeout(() => {
      if (!root.classList.contains("is-open")) root.classList.remove("is-mounted");
    }, 380);
  }

  function toggleAuto() {
    const api = shell();
    if (!api) return;
    if (typeof api.autoStopped === "function" && api.autoStopped()) {
      if (typeof api.resumeAutoBackground === "function") api.resumeAutoBackground();
    } else if (typeof api.stopAutoBackground === "function") {
      api.stopAutoBackground();
    }
    updateBgUI();
  }

  function updateBgUI() {
    const api = shell();
    const current = currentBackground();
    const stopped = api && typeof api.autoStopped === "function" ? api.autoStopped() : false;
    const c = copy();
    $$("[data-kh-bg-pick]").forEach((button) => {
      const active = button.getAttribute("data-kh-bg-pick") === current;
      if (button.classList.contains("is-active") !== active) button.classList.toggle("is-active", active);
    });
    const autoButton = $("[data-kh-bg-auto]");
    if (autoButton) {
      const label = cleanLabel(stopped ? c.bgAutoStart : c.bgAutoStop);
      if (autoButton.textContent !== label) autoButton.textContent = label;
      if (autoButton.classList.contains("kh-bg-auto-on") === stopped) autoButton.classList.toggle("kh-bg-auto-on", !stopped);
    }
    const status = $("[data-kh-bg-status]");
    if (status) {
      const text = stopped ? c.bgOff : c.bgOn;
      if (status.textContent !== text) status.textContent = text;
    }
    const pillName = $("[data-kh-bg-name]");
    if (pillName) {
      const text = backgroundLabel(current);
      if (pillName.textContent !== text) pillName.textContent = text;
    }
    const mini = $("[data-kh-bg-auto-mini]");
    if (mini) {
      const state = stopped ? "off" : "on";
      if (mini.dataset.state !== state) {
        mini.dataset.state = state;
        mini.innerHTML = stopped ? ICON.play : ICON.pause;
        mini.setAttribute("aria-label", stopped ? c.bgAutoStart : c.bgAutoStop);
        mini.title = stopped ? c.bgAutoStart : c.bgAutoStop;
      }
    }
  }

  /* --------------------------------------------------- first-screen ask bar */
  function ensureAsk() {
    let section = document.getElementById("khadamati-ask");
    const main = $("main");
    if (!isHome() || !main) {
      if (section) section.remove();
      return;
    }
    if (section && section.dataset.lang !== lang()) {
      section.remove();
      section = null;
    }
    if (!section) {
      const c = copy();
      section = document.createElement("section");
      section.id = "khadamati-ask";
      section.dataset.lang = lang();
      section.setAttribute("aria-label", c.askTitle);
      section.innerHTML = `
        <button type="button" class="kh-ask" data-kh-open-assistant>
          <span class="kh-ask-icon" aria-hidden="true">${ICON.chat}</span>
          <span class="kh-ask-copy"><strong>${c.askTitle}</strong><small>${c.askSub}</small></span>
          <span class="kh-ask-cta">${c.askCta}</span>
        </button>
        <div class="kh-welcome" data-kh-welcome>
          <span class="kh-welcome-avatar" aria-hidden="true">${ICON.bot}</span>
          <div class="kh-welcome-body">
            <p class="kh-welcome-text">${c.welcomeShort || c.welcome}</p>
            <div class="kh-welcome-actions">
              <button type="button" class="kh-welcome-listen" data-kh-listen-welcome aria-label="اسمع الترحيب">${ICON.speaker}<span>${c.listenWelcome || (lang() === "ar" ? "اسمع الترحيب" : (c.voice || "Listen"))}</span></button>
              <button type="button" class="kh-welcome-start" data-kh-open-assistant data-kh-start-chat>${c.startChat || "بدء محادثة"}</button>
              <button type="button" class="kh-welcome-stop" data-kh-welcome-stop hidden>${c.stop || "أوقف الصوت"}</button>
            </div>
            <p class="kh-voice-hint" data-kh-voice-hint hidden>ما قدرتش نشغّل الصوت. اعفس «اسمع الترحيب» مرة أخرى.</p>
          </div>
        </div>
        <div class="kh-ask-foot">
          <button type="button" class="kh-bg-pill" data-kh-bg-open><span class="kh-pill-icon" aria-hidden="true">${ICON.palette}</span><span>${c.bgPill}</span><strong data-kh-bg-name>${backgroundLabel(currentBackground())}</strong></button>
          <button type="button" class="kh-bg-auto-mini" data-kh-bg-auto-mini aria-label="${c.bgAutoStop}">${ICON.pause}</button>
        </div>`;
    }
    // Keep the ask bar first. Never reinsert it when it is already first:
    // the old self-reinsertion caused a visible remove/add flicker every tick.
    const ask = document.getElementById("khadamati-ask");
    if (ask && ask.parentElement === main) {
      if (main.firstElementChild !== ask) main.prepend(ask);
    } else if (main.firstElementChild !== section) {
      main.prepend(section);
    }
    updateBgUI();
  }

  function showWelcomeStop() {
    const stop = document.querySelector("[data-kh-welcome-stop]");
    if (!stop) return;
    stop.hidden = false;
    window.clearInterval(state.welcomeStopTimer);
    const started = Date.now();
    state.welcomeStopTimer = window.setInterval(() => {
      const synth = window.speechSynthesis;
      const media = window.__khAudioElement?.();
      const mediaPlaying = !!media && !media.paused && !media.ended && media.currentTime > 0;
      const speaking = !!synth?.speaking || !!synth?.pending || mediaPlaying;
      if ((!speaking && Date.now() - started > 3500) || Date.now() - started > 20000) {
        window.clearInterval(state.welcomeStopTimer);
        state.welcomeStopTimer = null;
        stop.hidden = true;
      }
    }, 300);
  }

  function hideWelcomeStop() {
    window.clearInterval(state.welcomeStopTimer);
    state.welcomeStopTimer = null;
    const stop = document.querySelector("[data-kh-welcome-stop]");
    if (stop) stop.hidden = true;
  }

  function speakHomeWelcome(force = false) {
    if (!isHome()) return;
    if (force) {
      // The button is allowed to replay, but not to cancel the greeting that
      // the same tap already started via pointerdown.
      if (Date.now() - Number(window.__khadamatiGreetingAt || 0) < 900) {
        return;
      }
      state.lastSpoken = "";
    }
    if (!force && state.homeWelcomeSpoken) return;
    state.homeWelcomeSpoken = true;
    window.__khadamatiSpeechStarted = false;
    speakWelcome(true, force);
    window.setTimeout(() => {
      if (!window.__khadamatiSpeechStarted) showVoiceHint();
    }, 2600);
  }

  /* ------------------------------------------------------------- interaction */
  function onClick(event) {
    const listen = event.target.closest("[data-kh-listen-welcome]");
    if (listen) {
      event.preventDefault();
      event.stopPropagation();
      // A pointerdown on the same button already started the greeting. Do not
      // cancel it just because the browser sends the click a few milliseconds
      // later.
      if (Date.now() - Number(window.__khadamatiGreetingAt || 0) < 900) {
        return;
      }
      // The home greeting is heard once. The explicit replay lives in «حسابي».
      if (state.homeWelcomeSpoken && window.__khadamatiSpeechStarted) return;
      stopSpeech();
      state.lastSpoken = "";
      speakHomeWelcome(true);
      return;
    }
    if (event.target.closest("[data-kh-welcome-stop]")) {
      event.preventDefault();
      event.stopPropagation();
      stopSpeech();
      hideWelcomeStop();
      hideVoiceHint();
      return;
    }
    const open = event.target.closest("[data-kh-open-assistant]");
    if (open) {
      event.preventDefault();
      event.stopPropagation();
      openSheet(undefined, { speakWelcome: true, forceWelcome: open.hasAttribute("data-kh-start-chat") });
      return;
    }
    const service = event.target.closest("#khadamati-home-assistants a.k-service");
    if (service && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      event.stopPropagation();
      window.location.assign("/support");
      return;
    }
    const bgOpen = event.target.closest("[data-kh-bg-open]");
    if (bgOpen) {
      event.preventDefault();
      event.stopPropagation();
      openBgPanel();
      return;
    }
    const bgMini = event.target.closest("[data-kh-bg-auto-mini]");
    if (bgMini) {
      event.preventDefault();
      event.stopPropagation();
      toggleAuto();
    }
  }

  function extractApiQuestion(init) {
    try {
      let body = init && init.body;
      if (typeof body === "string") body = JSON.parse(body);
      if (!body || typeof body !== "object") return "";
      if (Array.isArray(body.messages)) {
        const last = [...body.messages].reverse().find((m) => m && m.role === "user");
        return String(last?.content || last?.text || "");
      }
      return String(body.message || body.question || body.prompt || body.q || "");
    } catch (_error) {
      return "";
    }
  }

  function routeTick() {
    if (location.pathname !== state.lastPath) {
      state.lastPath = location.pathname;
      state.homeWelcomeSpoken = false;
      hideWelcomeStop();
      closeSheet();
      closeBgPanel();
      if (isHome()) window.scrollTo(0, 0);
    }
    ensureAsk();
  }

  function boot() {
    ensureAsk();
    document.addEventListener("click", onClick, true);
    document.addEventListener("pointerdown", (event) => {
      if (event.target.closest?.("[data-kh-welcome-stop]")) return;
      speakHomeWelcome();
    }, { capture: true, passive: true });
    document.addEventListener("click", (event) => {
      if (event.target.closest?.("[data-kh-welcome-stop]")) return;
      speakHomeWelcome();
    }, true);
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        closeSheet();
        closeBgPanel();
      }
    });
    document.addEventListener("khadamati:backgroundchange", updateBgUI);
    window.addEventListener("khadamati:speechstart", () => {
      hideVoiceHint();
      if (isHome()) showWelcomeStop();
    });
    window.addEventListener("khadamati:voicesilent", showVoiceHint);
    window.addEventListener("khadamati:speechend", hideWelcomeStop);

    new MutationObserver(() => {
      refreshSheetCopy();
      ensureAsk();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang", "dir"] });

    let scheduled = 0;
    new MutationObserver(() => {
      if (scheduled) return;
      scheduled = window.setTimeout(() => {
        scheduled = 0;
        ensureAsk();
      }, 120);
    }).observe(document.body, { childList: true, subtree: true });

    setInterval(routeTick, 700);

    if (new URLSearchParams(location.search).get("assistant") === "1") {
      setTimeout(() => openSheet(), 900);
    }

    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    if (isHome()) {
      window.scrollTo(0, 0);
      setTimeout(() => window.scrollTo(0, 0), 350);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
