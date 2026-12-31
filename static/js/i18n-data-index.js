/* Tłumaczenia strony głównej (index.html) na angielski.
   Polski jest już w HTML-u — ten plik dopisuje tylko wersję angielską,
   pod kluczami z atrybutów data-i18n / data-i18n-attr.
   Sekcja Khaled (#khaled) jest z założenia zawsze po angielsku — nie ma
   tu dla niej wpisów, bo nie ma czego tłumaczyć. */
window.I18N = {
  /* --- Tytuł i opisy dla wyszukiwarek — używa ich narzedzia/generuj-en.mjs
     przy budowaniu en.html (__tytul także i18n.js) --- */
  '__tytul': 'Driving Lessons in English, Warsaw (Wawer) – Refresher Lessons | LajtELka',
  '__opis':
    'Refresher driving lessons (category B) in Warsaw – Wawer, Mokotów and nearby – also in ' +
    'English. Get back behind the wheel after a break or practise WORD exam routes. 170 zł/h. ' +
    'Call: +48 690 360 164.',
  '__og-obraz': 'Instructor and student during a refresher driving lesson in Warsaw',
  '__og-opis':
    'Refresher driving lessons in Warsaw, also in English. Getting back behind the wheel after a ' +
    'break and WORD exam route practice. 170 zł/h. Call: +48 690 360 164.',

  /* --- Nawigacja --- */
  'nav-oferta': 'Offer',
  'nav-grafik': 'Schedule',
  'nav-omnie': 'About me',
  'nav-egzaminy': 'Theory',
  'nav-cennik': 'Pricing',
  'nav-opinie': 'Reviews',
  'nav-galeria': 'Gallery',
  'nav-kontakt': 'Contact',
  'nav-toggle-label': 'Open menu',
  'nav-cta': 'Book a lesson',

  /* --- Hero --- */
  'hero-kicker': 'Warsaw · Wawer, Mokotów and the surrounding area',
  'hero-h1': '<span class="h1-glowne">Get back behind the wheel with confidence</span> <span class="h1-dopisek">Refresher driving lessons for licensed drivers</span>',
  'hero-lead':
    'Brush up your skills after a break, prepare for your exam on the exact WORD routes, or book ' +
    'an individual lesson built around what you need.',
  'hero-trust-label': 'Key facts',
  'hero-trust-google': 'on Google',
  'hero-trust-kat': 'Category B instructor',
  'hero-trust-teren': 'Wawer, Mokotów and the surrounding area',
  'hero-cta': 'See available times',

  /* --- Oferta / Offer --- */
  'oferta-kicker': 'Refresher lessons',
  'oferta-title': 'Offer',
  'oferta-lead': 'Three ways to feel confident on the road.',
  'oferta-1-h': 'Back behind the wheel',
  'oferta-1-p':
    'For people who already hold a licence but haven’t driven in a long time. A calm pace, ' +
    'getting used to the car, city traffic and current rules again — no stress, no judgement. ' +
    'You drive a car without an “L” sign on the roof, like any other driver.',
  'oferta-1-link': 'More about lessons after a break (in Polish) →',
  'oferta-2-h': 'WORD exam preparation',
  'oferta-2-p':
    'Driving the actual exam routes, so exam day isn’t the first time you see them. ' +
    'Lessons for learner drivers with a PKK number (candidate driver profile) are run ' +
    'in cooperation with a licensed driver training centre.',
  'oferta-2-badges-label': 'WORD exam routes',
  'oferta-3-h': 'Individual lessons',
  'oferta-3-p':
    'Parallel and perpendicular parking, fast-traffic roads, night driving, difficult conditions — ' +
    'a programme built around whatever you need right now.',
  /* Własna, początkująca oferta Michaela po angielsku — celowo osobny
     zestaw kluczy od oferta-alp-* (Khaled) tuż niżej. Nie łączyć treści.
     UWAGA: link do #khaled jest wpisany na sztywno w tej wartości (nie
     jako osobny data-i18n na <a> w HTML-u) — data-i18n na elemencie
     zagnieżdżonym w innym data-i18n nigdy się nie wykona, bo rodzic
     i tak nadpisuje cały swój innerHTML. Ta sama zasada co w polityce
     prywatności (patrz i18n-data-polityka.js, punkt p4). */
  'oferta-en-note':
    'I also run refresher driving lessons in English, at the same price as in Polish. This is my ' +
    'start in teaching in a foreign language, so I treat it as a shared experience — if you’re ' +
    'looking for someone with years of practice in English, also check out ' +
    '<a href="#khaled">Instructor Khaled’s offer</a>.',
  'oferta-alp-note':
    'Courses and lessons in English and Arabic are taught by instructor Khaled as part of ALP. ' +
    'He has his own pricing, different from mine — currently 200 zł/h.',
  'oferta-alp-btn': 'See the ALP offer ↓',

  /* --- Grafik / Schedule --- */
  'grafik-kicker': 'Available slots',
  'grafik-title': 'Schedule',
  'grafik-lead': 'Available times for the coming weeks. Choose a meeting point, the lesson length and a time, then send a short form — the time will be provisionally reserved for you straight away.',
  'grafik-umow-note':
    'We usually meet around Wawer, but if the commute doesn’t suit you, just message me and we’ll ' +
    'agree on another spot. Message or call to arrange a time and details – the longer you put it off, ' +
    'the longer the stress waits for „someday”.',
  'grafik-wczytywanie': 'Loading available times…',
  'grafik-call-btn': 'Call: 690 360 164',
  'grafik-email-btn': 'Send an e-mail',
  'dlugosc-2h': '2 hours',
  'dlugosc-3h': '3 hours',
  'dlugosc-4h': '4 hours',

  /* --- O mnie / About me --- */
  'omnie-kicker': 'Category B instructor',
  'omnie-title': 'About me',
  'omnie-intro-1':
    'Hi, I’m Michael. I’ve been driving since I was 18 – my father was also a driving instructor, ' +
    'so in a way I grew up „behind the wheel”. Before becoming an instructor I built up broad experience ' +
    'driving all kinds of vehicles: taxis, box vans, refuse trucks, gritter-snowplows, street sweepers, ' +
    'excavator-loaders, and category C+E trucks – rigid trucks with drawbar trailers and articulated ' +
    'combinations. Since 2026 I’ve also added motorcycle riding to my licences and experience.',
  'omnie-intro-2':
    'I’ve been working as a category B driving instructor for almost two years. I know the exam ' +
    'routes at Odlewnicza, Bemowo and Grójec very well, and I’m currently getting to know the ' +
    'Garwolin routes as I go.',
  'omnie-b1-h': 'I teach so you understand the rules, not just repeat them',
  'omnie-b1-p':
    'I try to explain all the rules and exam techniques exactly as they’re written in the actual laws ' +
    'and their annexes, so you understand not just how to pass the exam, but precisely what the examiner ' +
    'is looking at when assessing your driving – so you know exactly what the exam rules are, what earns ' +
    'a pass, what counts as a minor fault, and what causes an instant fail. I like this angle, because it ' +
    'teaches you a bit from the examiner’s side rather than just as a candidate – you know your rights ' +
    'during the exam.',
  'omnie-b2-h': 'Exam routes',
  'omnie-b2-p':
    'I know the exam routes very well, especially at Odlewnicza – students sometimes take their actual ' +
    'exam on the exact route we practised, doing the manoeuvres in the exact same spots. Then Bemowo and ' +
    'Grójec, and finally Garwolin – the one I’ve had the least chance to drive so far.',
  'omnie-routes-label': 'Familiarity with exam routes',
  'omnie-route-1': 'know best',
  'omnie-route-2': 'know very well',
  'omnie-route-3': 'know well',
  'omnie-route-4': 'still getting to know',
  'omnie-b3-h': 'Coming back to driving after a break?',
  'omnie-b3-p':
    'If you already hold a licence but haven’t sat behind the wheel in a while – you don’t need an exam ' +
    'on the horizon to practise with me. Many of my students come back to driving after years away – after ' +
    'having a child, moving city, or simply not having had the opportunity – and start out feeling unsure ' +
    'or stressed at the very thought of heading out onto the street. Together we rebuild your confidence at ' +
    'your own pace: from quiet residential streets, through parking and manoeuvres, up to busier traffic if ' +
    'that’s what you need. No judgement, no rush – just real practice to help you feel at ease behind the ' +
    'wheel again.',
  'omnie-b4-h': 'Atmosphere during lessons',
  'omnie-b4-p':
    'With me, lessons run in a friendly, relaxed atmosphere, while staying professional about the actual ' +
    'teaching. I don’t like rudeness, so I’m not artificially nice either – I try to just be myself. ' +
    'I have experience working at Babska Autoszkoła with all kinds of students – the vast majority were ' +
    'happy with how I taught them. I try to keep things friendly, because we do spend a good few hours – ' +
    'sometimes dozens of them – behind the wheel together, talking about more than just driving – for some ' +
    'people it even turns into a bit of therapy, once they trust me enough to open up.',
  /* Własna, początkująca oferta Michaela po angielsku — patrz uwaga przy
     oferta-en-note wyżej (osobne od sekcji Khaleda). */
  'omnie-en-h': 'I also teach in English',
  'omnie-en-p':
    'I’ve recently started running refresher lessons in English too. I’m right at the beginning ' +
    'of this, so don’t expect perfect fluency from me — I see it as a shared experience with the ' +
    'student. If you’d like to practise the language along the way, with no pressure and no ' +
    'judgement, you’re welcome to book.',
  'omnie-reviews-link': 'See student reviews ↑',
  'omnie-closing':
    'Best wishes to all my students – those who’ve already passed, those still preparing for their exam, ' +
    'and those who simply came to brush up their skills. I hope you all have a long, safe road ahead.',

  /* --- LajtELka Egzaminy / Theory test --- */
  'egz-kicker': 'Category B theory test online',
  'egz-title': 'LajtELka Egzaminy',
  'egz-lead':
    'Get ready for the category B driving theory test. Category B questions from the official question bank ' +
    'of the Polish Ministry of Infrastructure, with photos and videos. The service is currently in Polish.',
  'egz-p1': 'Study questions from the official Ministry of Infrastructure question bank, with photos and videos',
  'egz-p2': 'A practice test that follows the rules set out in the Minister of Infrastructure’s regulation',
  'egz-p3': '<strong>My results</strong>: your progress and reviews of the questions you find difficult',
  'egz-p4': 'Some questions for free, no account needed',
  'egz-dostep': 'Full access is included with refresher driving lessons at LajtELka.',
  'egz-btn-1': 'Try it for free',
  'egz-btn-2': 'Create an account',
  'egz-zrzut-alt': 'The LajtELka Egzaminy service on a phone — category B driving theory, step by step',

  /* --- Cennik / Pricing --- */
  'cennik-kicker': 'Clear pricing',
  'cennik-title': 'Pricing',
  'cennik-lead': 'Prices for refresher lessons with me, Michael. One hourly rate, no hidden costs.',
  'cennik-za-godzine': 'per hour',
  'cennik-pakiet-badge': 'Package',
  'cennik-pakiet-godzin': '10 hours',
  'cennik-pakiet-note': '160 zł/h — 10 zł cheaper per hour',
  'cennik-kurs-badge': 'Babska Autoszkoła',
  'cennik-kurs-nazwa': 'Category B course',
  'cennik-kurs-note':
    'I run courses at Babska Autoszkoła, ul. Wałbrzyska 48 (Mokotów). You buy and pay for the course at the driving school — ' +
    '<strong>I don’t accept payments for courses</strong>. When signing up, ask for lessons with instructor Michael. <strong>Limited availability.</strong>',
  'cennik-kurs-link': 'Course prices',
  'cennik-en':
    'Lessons with me in English cost the same. <strong>Instructor Khaled has his own pricing, different from ' +
    'the prices on this site</strong> — currently 200 zł/h, subject to change (<a href="#khaled">see his section</a>).',
  'cennik-note':
    'A single lesson is 2 to 4 hours — the 10-hour package is split across several sessions, arranged ' +
    'when you get in touch.',

  /* --- Opinie / Reviews --- */
  'opinie-kicker': 'Google reviews',
  'opinie-title': 'Reviews',
  'opinie-lead': 'Real student reviews — straight from the Google listing and messages after passed exams.',
  'opinie-w-google': 'on Google',
  'opinie-wystaw': 'Leave a Google review',
  'opinie-filtruj-label': 'Filter reviews',
  'opinie-filtr-wszystkie': 'All',
  'opinie-jezyk-nota':
    'The reviews below are screenshots, shown exactly as they were left — most are in Polish, since that’s ' +
    'the language most students write in. A few are already in English or Arabic.',

  /* Zdjęcia opinii — same rzrzuty ekranu zostają po polsku (screenshots),
     tłumaczymy tylko opis (alt/caption). Numery 11-13 są już po angielsku
     w treści zrzutu, więc świadomie nie mają tu wpisu (patrz index.html). */
  'rev-g01': 'Google review from student Kinga — 5 stars for exam preparation and confidence behind the wheel',
  'rev-g02': 'Google review from student Robert — 5 stars for professionalism and attitude towards the student',
  'rev-g03': 'Google review from Andrzej — back to driving after an 8-year break, passed the exam on the first try',
  'rev-g04': 'Google review from Robert — passed the exam after three refresher lessons',
  'rev-g05': 'Google review — passed the exam without a single fault',
  'rev-g06': 'Google review from Paweł — a demanding but patient instructor',
  'rev-g07': 'Google review from Weronika — refresher lessons after a long break from driving',
  'rev-g08': 'Google review — best instructor, 5-star rating',
  'rev-g09': 'Google review — passed the exam after previous unsuccessful attempts',
  'rev-g10': 'Google review from Zosia — passed the exam flawlessly',
  'rev-g14': 'Google review in Arabic — driving lessons with an Arabic-speaking instructor',
  'rev-g15': 'Google review in Arabic — professional approach and stress-free learning',
  'rev-m01': 'Message from a student — passed the exam in Garwolin on the first try',
  'rev-m02': 'Message from student Maja — passed exam, exam sheet',
  'rev-m03': 'Message from student Jan — passed the practical exam',
  'rev-m04': 'Message from a student — passed the exam at Odlewnicza',
  'rev-m05': 'Message from student Oliwia — passed the exam almost flawlessly',
  'rev-m06': 'Message from student Andrzej — passed the practical exam',
  'rev-m07': 'Message from a student — passed the exam through sheer persistence',
  'rev-m08': 'Message from student Sylwia — passed on the first attempt at Odlewnicza',
  'rev-m09': 'Message from student Julia — passed the exam',
  'rev-m10': 'Message from student Marta — passed the exam with one fault',
  'rev-m11': 'Message from student Antoni — words of praise from the examiner for the instructor',
  'rev-m12': 'Message from a student — passed on the first try, no stress during the exam',
  'rev-m13': 'Message from student Konrad — the examiner praised his good preparation',
  'rev-m14': 'Message from student Paweł — passed the exam on the first try',
  'rev-m15': 'Message from student Bartek — passed the exam in pouring rain',
  'rev-m16': 'Student review from the time the instructor worked at Babska Autoszkoła',
  'rev-m17': 'Message from student Zuzia — passed the driving exam on the first try',

  /* --- Galeria / Gallery --- */
  'galeria-kicker': 'Photos & videos',
  'pasek-opinie-prev': 'Previous reviews',
  'pasek-opinie-next': 'Next reviews',
  'pasek-galeria-prev': 'Previous photos and videos',
  'pasek-galeria-next': 'Next photos and videos',
  'pasek-stop': 'Stop the slideshow',
  'hero-stop': 'Stop the background motion',
  'galeria-title': 'Gallery',
  'galeria-lead': 'Students who agreed to have their photo published, plus footage from the manoeuvring yard.',

  'gal-v1': 'Practising driving around a curve on the manoeuvring yard',
  'gal-v1-alt': 'Practising driving around a curve on the manoeuvring yard — video',
  'gal-v2': 'Manoeuvring exercises during a refresher driving lesson',
  'gal-v2-alt': 'Manoeuvring exercises during a refresher driving lesson — video',
  'gal-v3': 'A student’s review of refresher driving lessons in Warsaw',
  'gal-v3-alt': 'A driving-school car with a lit-up L-plate in the evening — video with a student review',

  'gal-01': 'Instructor with a student during a category B refresher driving lesson in Warsaw',
  'gal-02': 'A happy student after a refresher driving lesson in Warsaw’s Wawer district',
  'gal-03': 'Passed driving exam on the WORD Odlewnicza route',
  'gal-04': 'Passed driving exam on the WORD Bemowo route',
  'gal-05': 'Instructor and student after a successful refresher driving lesson',
  'gal-06': 'Happy students of the driving school in Warsaw’s Wawer district',
  'gal-07': 'Driving instructor in Warsaw with a student',
  'gal-08': 'Refresher driving lesson ahead of a driving exam in Warsaw',
  'gal-09': 'Stress-free driving lessons with an instructor in Warsaw',
  'gal-10': 'Student with a passed category B exam sheet',
  'gal-12': 'Refresher driving instructor by the car in Warsaw',
  'gal-13': 'Practice run ahead of the WORD exam',
  'gal-15': 'Car used for refresher driving lessons in Warsaw',
  'gal-17': 'Exam preparation on the WORD Odlewnicza route in Warsaw',
  'gal-19': 'Happy students of refresher driving lessons in Warsaw',
  'gal-20': 'Refresher driving lessons for women in Warsaw',
  'gal-20-alt': 'Student with the instructor in the car during a refresher driving lesson in Warsaw',
  'gal-21': 'Instructor and student during a refresher driving lesson in Warsaw',
  'gal-21-alt': 'Instructor and student in the car during a refresher driving lesson in Warsaw',
  'gal-22': 'A happy student after a refresher driving lesson in Warsaw',
  'gal-22-alt': 'Student giving a thumbs up after a refresher driving lesson in Warsaw',
  'gal-23': 'Instructor with a student before a refresher driving lesson in Warsaw Wawer',
  'gal-23-alt': 'Refresher driving instructor with a student in the car in Warsaw Wawer',
  'gal-24': 'A smiling student after a refresher driving lesson in Warsaw',
  'gal-24-alt': 'Smiling student with the instructor after a refresher driving lesson in Warsaw',
  'gal-25': 'A happy student after a category B driving lesson in Warsaw',
  'gal-25-alt': 'Student giving a thumbs up after a category B driving lesson with the instructor in Warsaw',
  'gal-26': 'A student with the instructor before a category B driving lesson in Wawer',
  'gal-26-alt': 'Student with the instructor in the car before a category B refresher driving lesson in Warsaw Wawer',
  'gal-27': 'A happy student during a refresher driving lesson in Warsaw',
  'gal-27-alt': 'Smiling student at the wheel with the instructor during a refresher driving lesson in Warsaw',
  'gal-28': 'A student after a driving lesson with the instructor in Warsaw Wawer',
  'gal-28-alt': 'Smiling student and the instructor after a refresher driving lesson in Warsaw Wawer',
  'gal-29': 'Refresher driving lessons for women with the instructor in Wawer',
  'gal-29-alt': 'Student with the instructor in the learner car — refresher driving lessons for women in Wawer',
  'gal-30': 'A smiling student on an evening refresher driving lesson in Warsaw',
  'gal-30-alt': 'Smiling student and the instructor in the car during an evening refresher driving lesson in Warsaw',
  'gal-31': 'A student at the wheel — learning to drive after dark in Warsaw',
  'gal-31-alt': 'Student at the wheel with her seat belt on and the instructor beside her, learning to drive after dark in Warsaw',
  'gal-32': 'Evening refresher driving lessons — student with the instructor in Warsaw',
  'gal-32-alt': 'Student at the wheel and the instructor in the passenger seat during evening refresher driving lessons in Warsaw',
  'gal-33': 'The driving instructor with a student on a lesson after dark in Warsaw',
  'gal-33-alt': 'Smiling driving instructor and a student in the car after dark in Warsaw',
  'gal-34': 'A happy student with the instructor on a category B lesson in Warsaw',
  'gal-34-alt': 'Laughing student and the instructor in the car during a category B refresher driving lesson in Warsaw',
  'gal-35': 'Stress-free refresher driving lessons — student and instructor in Warsaw',
  'gal-35-alt': 'Smiling student in the driver’s seat with the instructor beside her — stress-free refresher driving lessons in Warsaw',
  'gal-36': 'A refresher driving lesson in the rain — student with the instructor in Warsaw',
  'gal-36-alt': 'Student wearing glasses and the instructor in the car on a rainy day during a refresher driving lesson in Warsaw',
  'gal-37': 'Handmade bracelet — a gift from Weronika',
  'gal-37-alt': 'Handmade bracelet with a stone on a wrist, with an inset photo of the instructor and his student Weronika in the car — a gift after driving lessons in Warsaw',
  'gal-38': 'Hand embroidery on a hoodie — a gift from Zuzia',
  'gal-38-alt': 'Black hoodie with a hand-embroidered red dragon on the back, with an inset photo of the instructor and his student Zuzia in the car — a gift after driving lessons in Warsaw',

  /* --- Kontakt / Contact --- */
  'kontakt-kicker': 'Book a lesson',
  'kontakt-title': 'Contact',
  'kontakt-instruktor-label': 'Instructor:',
  'kontakt-telefon-label': 'Phone:',
  'kontakt-obszar-label': 'Service area:',
  'kontakt-obszar-tekst': 'Wawer, Mokotów and the surrounding Warsaw area — other districts by arrangement.',

  /* --- Miejsca spotkań / Meeting points --- */
  'miejsca-tytul':
    'Meeting points — tap a pin to see the price and how to get there by public transport.',
  'miejsca-inne':
    '<strong>Somewhere else nearby?</strong> A meeting point not on the map can be arranged by phone: <a href="tel:+48690360164">690&nbsp;360&nbsp;164</a>.',
  'mapa-alt': 'Satellite map of southern Warsaw with 10 meeting points for refresher driving lessons — from Łopuszańska to Wawer',
  'mapa-przybliz': 'Zoom in on Google Maps',
  'mapa-wroc': 'Previous view',
  'mapa-nota': 'the Google map loads only after you click “Zoom in” — Google may then set its own cookies.',
  'mapy-atrybucja': 'Satellite imagery and labels:',
  'mapa-legenda-1': '170 zł/h — free travel, any day',
  'mapa-legenda-2': '185 zł/h — to be agreed: WhatsApp, SMS or a phone call (170 zł/h if I’m already nearby that day)',
  'mapa-dymek-zamknij': 'Close',
  'miejsce-gratis': 'Free travel · 170 zł/h',
  'miejsce-uzg': 'To be agreed · 185 zł/h',
  'miejsce-trasa': 'Public transport',
  'mo-1': 'K&amp;M Park Radość shopping centre, ul. Patriotów 193',
  'md-1': 'SKM/KM train: Warszawa Radość — 1 min on foot · buses: PKP Radość, Tomaszowska — 1–2 min',
  'mo-2': 'DoubleTree by Hilton hotel car park, ul. Skalnicowa 21',
  'md-2': 'Buses: Ośrodek Szkoleniowy — 2 min on foot',
  'mo-3': 'Ferio shopping centre (Kaufland, Carrefour), ul. Szpotańskiego 4',
  'md-3': 'SKM/KM train: Warszawa Międzylesie — 5 min on foot · buses: PKP Międzylesie — 2 min',
  'mo-4': 'Bricoman DIY store car park',
  'md-4': 'Buses: Powsinek — 2 min on foot',
  'mo-5': 'Ursynów shopping centre (Auchan, OBI)',
  'md-5': 'Buses: CH Ursynów — 2 min on foot · Imielin metro approx. 1.7 km',
  'mo-6': 'Next to Westfield Mokotów (formerly Galeria Mokotów)',
  'md-6': 'Buses: Instytut Fizyki — 1 min on foot · Wilanowska metro approx. 1.2 km',
  'mo-7': 'Next to the Mazda Bołtowicz dealership',
  'md-7': 'Buses: Cynamonowa — right next to it · Imielin metro — 10 min on foot',
  'mo-8': 'Shopping centre car park, ul. Łopuszańska 22 (Włochy)',
  'md-8': 'Buses: Orzechowa — 2 min · trams: Hynka — 8 min on foot',
  'mk-9': 'National Library',
  'mo-9': 'Car park by the National Library',
  'md-9': 'Trams and buses: Biblioteka Narodowa — 2 min · Pole Mokotowskie metro — 10 min on foot',
  'mo-10': 'By the Hangar 646 trampoline park, Wał Miedzeszyński 646 (Gocław)',
  'md-10': 'Buses: Algierska — 2 min, Os. Jantar — 3 min on foot',
  'miejsce-mapa': 'Map',
  // Nazwy własne zostają jak są; tłumaczymy tylko opisowe dopiski
  'm1-1': 'Będzińska / K&amp;M Park',
  'm1-2': 'Zerzeń / DoubleTree by Hilton',
  'm1-3': 'Ferio Wawer',
  'm2-1': 'Bricoman Warszawa Wilanów',
  'm2-2': 'Auchan Puławska 427',
  'm2-3': 'Shell station by Westfield Mokotów',
  'm2-4': 'Car park at Cynamonowa 4',
  'm2-5': 'Centrum Łopuszańska 22',
  'm2-6': 'al. Niepodległości 213',
  'm2-7': 'Hangar 646',

  /* --- Najczęstsze pytania / FAQ --- */
  'faq-kicker': 'Questions and answers',
  'faq-title': 'Frequently asked questions',
  'faq-1-q': 'How much does a refresher lesson cost?',
  'faq-1-a':
    '<p>170 zł per hour: 2 hours is 340 zł, 3 hours – 510 zł, 4 hours – 680 zł. A 10-hour package ' +
    'costs 1600 zł (160 zł/h). At the additional meeting spots I add 15 zł/h for travel — the ' +
    'schedule shows the exact price next to every time slot.</p>',
  'faq-2-q': 'How long is one lesson?',
  'faq-2-a':
    '<p>Between 2 and 4 hours. The 10-hour package is split across several sessions — we agree the ' +
    'dates when you get in touch.</p>',
  'faq-3-q': 'Do I need a driving licence?',
  'faq-3-a':
    '<p>Yes — refresher lessons are for people with a valid category B licence, which you show me ' +
    'before the lesson. You don’t need an exam coming up: it’s enough that you want to brush up ' +
    'your skills or get back behind the wheel after a break.</p>',
  'faq-4-q': 'Where do we start the lesson?',
  'faq-4-a':
    '<p>Usually in Wawer. At the main meeting spots there’s no travel charge: Będzińska / K&amp;M ' +
    'Park, Zerzeń / DoubleTree by Hilton and Ferio Wawer. There are also additional spots in other ' +
    'parts of Warsaw (see the <a href="#miejsca-spotkan">meeting point map</a> next to the prices), and another place can ' +
    'be agreed by phone.</p>',
  'faq-pokaz-wiecej': 'Show more questions',
  'faq-pokaz-mniej': 'Show less',
  'omnie-pokaz-wiecej': 'Read more about me',
  'miejsca-pokaz': 'Show the meeting point map',
  'miejsca-zwin': 'Hide the map',
  'omnie-pokaz-mniej': 'Show less',
  'faq-6-q': 'How do I book a lesson?',
  'faq-6-a':
    '<p>In the <a href="#grafik">schedule</a>, sign in with a code from your e-mail (no password), pick a meeting point, ' +
    'the lesson length and a time, then send your booking — the slot is provisionally booked, and I confirm it by e-mail, text or phone. You can ' +
    'also just call: <a href="tel:+48690360164">+48 690 360 164</a>.</p>',
  'faq-7-q': 'How does payment work?',
  'faq-7-a':
    '<p>Once we agree the date, you pay an 80 zł deposit by BLIK to 690 360 164 (or a regular bank ' +
    'transfer if you prefer), and the rest before or after the lesson. There are no online ' +
    'payments on the site.</p>',
  'faq-8-q': 'Can I cancel or reschedule?',
  'faq-8-a':
    '<p>Yes, free of charge up to 24 hours before the lesson — the deposit moves to the new date or ' +
    'I refund it. If you cancel later, the deposit may be forfeited. Details in the ' +
    '<a href="regulamin.html">Terms of Service</a>.</p>',
  'faq-9-q': 'Do you teach in English?',
  'faq-9-a':
    '<p>Yes, at the same price as in Polish — I’m just starting out teaching in English. If you’re ' +
    'looking for an instructor with many years of experience in English or Arabic, see ' +
    '<a href="#khaled">Instructor Khaled’s offer (ALP)</a> — he has his own pricing.</p>',
  'faq-10-q': 'Do you run a full category B driving course?',
  'faq-10-a':
    '<p>Yes, but only at Babska Autoszkoła — ul. Wałbrzyska 48 in Mokotów. You buy and pay for the course directly at the ' +
    'driving school (<a href="https://babska.pl/cennik/" target="_blank" rel="noopener">course prices at babska.pl</a>) and, when signing up, ' +
    'ask for lessons with instructor Michael. I don’t accept payments for courses. Availability is limited.</p>' +
    '<p>Refresher lessons on their own are not a driving school course, so I don’t issue certificates for them — ' +
    'a receipt is available on request.</p>',

  /* --- Stopka / Footer --- */
  'footer-prawa': '© 2026 LajtELka – Jazdy doszkalające. All rights reserved.',
  'footer-dokumenty': 'Documents',
  'footer-regulamin': 'Terms of Service',
  'footer-polityka': 'Privacy Policy',
  'footer-area': 'Refresher driving lessons Warsaw · Wawer',

  /* --- Pływający przycisk / Floating button --- */
  'fab-label': 'Call',
  'whatsapp-fab-label': 'Message on WhatsApp',

  /* --- Lightbox --- */
  'konwoj-tytul': 'I\'ve driven all of these',
  'konwoj-motocykl': 'Motorcycle',
  'konwoj-taxi': 'Taxi',
  'konwoj-bus': 'Box van',
  'konwoj-zamiatarka': 'Street sweeper',
  'konwoj-koparka': 'Backhoe loader',
  'konwoj-smieciarka': 'Refuse truck',
  'konwoj-plug': 'Snowplough and gritter',
  'konwoj-solowka': 'Rigid truck with trailer',
  'konwoj-zestaw': 'Articulated lorry',
  'konwoj-leopard': 'Leopard 2A5 tank (in the army)',
  'konwoj-elka': 'Learner car',
  'lightbox-label': 'Preview',
  'lightbox-close-label': 'Close preview',
  'podglad-dzwiek-wlacz': 'Unmute',
  'podglad-dzwiek-wylacz': 'Mute',
  'lightbox-prev-label': 'Previous',
  'lightbox-next-label': 'Next',
};
