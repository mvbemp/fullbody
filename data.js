// Har bir mushak uchun ikki guruh mashq: a = asosiy harakat, b = uni to‘ldiruvchi harakat.
// Ilova har mashg‘ulotda ikkalasidan bittadan tavsiya qiladi. Yangi mashqni ro‘yxat OXIRIGA qo‘shing
// (tarix tartib raqamiga tayanadi) va src/exercises.js ga shu tartibda harakatini yozing.
// [nomi, jihoz, [boshlanish, harakat, maslahat], inglizcha nomi (video qidirish uchun)]
const PARTS = {
  oyoq: { name: "Oyoq", a: [
    ["Oyoq pressi", "Trenajor", ["Orqangizni suyanchiqqa bosib o‘tiring, oyoqni platformaga yelka kengligida qo‘ying.", "Platformani tovon bilan itaring, keyin tizza 90 gradus bukilguncha sekin qaytaring.", "Tizzani oxirigacha qulflamang, tovonni platformadan uzmang."], "leg press"],
    ["Shtanga bilan o‘tirib-turish", "Shtanga", ["Shtangani yelka orqasiga qo‘ying, oyoqni yelkadan sal keng oching.", "Tosni orqaga surib, son polga parallel bo‘lguncha o‘tiring va tovon bilan turing.", "Bel tekis, tizza oyoq uchi yo‘nalishida. Sherigingiz orqada tursin."], "barbell squat"],
    ["Smit mashinasida o‘tirib-turish", "Smit", ["Grif yelka orqasida, oyoqni gavdadan bir qadam oldinga qo‘ying.", "Ilgakni bo‘shatib, orqani tik tutgan holda pastga tushing va turing.", "Tovon polda qolsin, tizza ichkariga qulamasin."], "smith machine squat"],
    ["Gantel bilan qadam tashlash", "Gantel", ["Gantellarni yonda ushlab, bir oyoqni katta qadam bilan oldinga qo‘ying.", "Orqa tizza polga yaqinlashguncha tik tushing, oldingi tovon bilan ko‘tariling.", "Gavda tik tursin. Setni ikkala oyoqda ham bajaring."], "dumbbell lunge"],
    ["Gantelni ko‘krakda ushlab o‘tirish", "Gantel", ["Bitta gantelni tik holatda ko‘krak oldida ikki qo‘llab ushlang.", "Tirsak tizzalar orasiga tushguncha o‘tiring, keyin turing.", "Gantel ko‘krakdan uzoqlashmasin."], "goblet squat"] ], b: [
    ["Yotib oyoqni bukish", "Trenajor", ["Yuzingiz bilan yoting, valik tovondan sal yuqorida tursin.", "Tovonni dumbaga torting, yuqorida bir soniya ushlab, sekin tushiring.", "Tosni skameykadan ko‘tarmang."], "lying leg curl"],
    ["O‘tirib oyoqni yozish", "Trenajor", ["Orqani suyanchiqqa bosing, valik to‘piq ustida tursin.", "Oyoqni to‘liq yozing, yuqorida bir soniya sonni siqing.", "Silkitmang, pastga sekin tushiring."], "leg extension"],
    ["Rumincha tortish", "Shtanga", ["Shtangani son oldida ushlab turing, tizza sal bukik.", "Tosni orqaga surib, shtangani oyoq bo‘ylab boldirgacha tushiring va qayting.", "Bel butun harakatda tekis qolsin."], "romanian deadlift"],
    ["O‘tirib oyoqni bukish", "Trenajor", ["Son ustidagi yostiqni mahkamlang, oyoqni to‘g‘ri uzating.", "Tovonni o‘rindiq ostiga torting, keyin sekin qaytaring.", "Orqangiz suyanchiqdan uzilmasin."], "seated leg curl"] ] },
  kokrak: { name: "Ko‘krak", a: [
    ["Ko‘krak pressi", "Trenajor", ["O‘rindiqni tutqich ko‘krak o‘rtasiga to‘g‘ri keladigan qilib sozlang.", "Tutqichni oldinga itaring, keyin ko‘krak cho‘zilguncha qaytaring.", "Kurak yig‘ilgan, yelka ko‘tarilmasin."], "chest press machine"],
    ["Yotib shtanga ko‘tarish", "Shtanga", ["Kurakni yig‘ib yoting, shtangani yelkadan sal keng ushlang.", "Shtangani ko‘krak pastiga tushiring va yuqoriga itaring.", "Oyoq polda. Sherigingiz straxovka qilsin."], "barbell bench press"],
    ["Qiya skameykada gantel pressi", "Gantel", ["Skameykani taxminan 30 gradusga qo‘ying, gantellar ko‘krak yonida.", "Gantellarni yuqoriga itarib yaqinlashtiring, sekin tushiring.", "Tirsak gavdaga 45 gradus burchakda yursin."], "incline dumbbell press"],
    ["Smitda qiya press", "Smit", ["Qiya skameykani grif o‘mrov suyagi ostiga tushadigan qilib qo‘ying.", "Grifni ko‘krak tepasiga tushiring va yuqoriga itaring.", "Bilak tik tursin, pastda sakratmang."], "incline smith machine press"],
    ["Brusda ko‘krakka tushish", "Brus", ["Brusda qo‘lni to‘g‘rilab turing, gavdani oldinga eging.", "Yelka tirsak balandligiga kelguncha tushing va ko‘tariling.", "Yelka og‘risa, chuqurligini kamaytiring yoki to‘xtating."], "chest dips"] ], b: [
    ["Kapalak trenajori", "Trenajor", ["Orqani suyanchiqqa bosing, tutqichlar ko‘krak balandligida.", "Qo‘llarni quchoqlagandek oldinda birlashtiring, sekin oching.", "Tirsak sal bukik qolsin, yelkadan orqaga o‘tkazmang."], "pec deck fly"],
    ["Krossoverda qo‘l yig‘ish", "Tros", ["Bloklarni yuqoriga qo‘ying, o‘rtada bir qadam oldinga chiqing.", "Qo‘llarni yoy bo‘ylab pastda, tos oldida birlashtiring.", "Harakat yelkadan, tirsak burchagi o‘zgarmasin."], "cable crossover"],
    ["Yotib gantel yoyish", "Gantel", ["Yotib, gantellarni ko‘krak ustida kaftlar ichkariga qaratib ushlang.", "Qo‘llarni yon tomonga keng oching, quchoqlagandek yig‘ing.", "Yengil vazn oling, tirsak yelkadan pastga tushmasin."], "dumbbell fly"],
    ["Pastdan yuqoriga tros yig‘ish", "Tros", ["Bloklarni pastga qo‘ying, tutqichlarni yonda ushlang.", "Qo‘llarni oldinga va ko‘krak tepasi balandligiga olib chiqib birlashtiring.", "Gavdani orqaga tashlamang."], "low to high cable fly"] ] },
  orqa: { name: "Orqa, qanot", a: [
    ["Yuqori blokni ko‘krakka tortish", "Tros", ["Sonni yostiq ostiga mahkamlang, tutqichni yelkadan keng ushlang.", "Tirsakni pastga yo‘naltirib, tutqichni ko‘krak tepasiga torting.", "Gavdani silkitmang, yuqoriga sekin qaytaring."], "lat pulldown"],
    ["Turnikda tortilish", "Turnik", ["Turnikni yelkadan keng ushlab osiling.", "Avval kurakni tushiring, keyin iyak turnikdan o‘tguncha tortiling.", "Pastda qo‘lni to‘liq yozing, tebranmang."], "pull up"],
    ["Yuqori blok, tor ushlash", "Tros", ["V-tutqichni kaftlar bir-biriga qaragan holda ushlang.", "Tutqichni ko‘krak tepasiga torting, tirsak gavda yonidan o‘tsin.", "Yuqorida qanot cho‘zilishini his qiling."], "close grip lat pulldown"],
    ["To‘g‘ri qo‘l bilan tros tortish", "Tros", ["Blokka qarab turing, gavdani sal eging, qo‘llar oldinda.", "Tutqichni yoy bo‘ylab songacha torting.", "Tirsak deyarli to‘g‘ri, faqat yelka bo‘g‘imi harakatlansin."], "straight arm pulldown"] ], b: [
    ["O‘tirib trosni belga tortish", "Tros", ["Oyoqni tayanchga qo‘ying, tizza sal bukik, qo‘llar oldinda.", "Tutqichni qoringa torting va kuraklarni yig‘ing.", "Gavda tik qolsin, orqaga yiqilib tortmang."], "seated cable row"],
    ["Gantelni bir qo‘lda tortish", "Gantel", ["Bir qo‘lingiz bilan skameykaga tayaning, bel polga deyarli parallel.", "Gantelni tirsak bilan tosga qarab torting, sekin tushiring.", "Gavdani burmang. Keyin ikkinchi qo‘lda bajaring."], "one arm dumbbell row"],
    ["Trenajorda gorizontal tortish", "Trenajor", ["Ko‘krakni yostiqqa bosing, tutqichni qo‘l to‘g‘ri holatda ushlang.", "Tirsakni orqaga torting va kuraklarni yig‘ing.", "Ko‘krakni yostiqdan uzmang."], "machine row"],
    ["Egilib shtanga tortish", "Shtanga", ["Tizzani sal bukib, gavdani tosdan oldinga eging.", "Shtangani kindikka torting, yuqorida kurakni yig‘ing.", "Bel tekis. Bel charchasa, vaznni kamaytiring."], "barbell bent over row"] ] },
  yelka: { name: "Yelka", a: [
    ["Yelka pressi", "Trenajor", ["Orqani suyanchiqqa bosing, tutqich yelka balandligida.", "Tutqichni yuqoriga itaring va boshlang‘ich holatga sekin qaytaring.", "Belni suyanchiqdan uzmang."], "shoulder press machine"],
    ["O‘tirib gantel pressi", "Gantel", ["Gantellarni quloq yonida, kaftni oldinga qaratib ushlang.", "Gantellarni bosh ustiga itaring va nazorat bilan tushiring.", "Yuqorida gantellarni urishtirmang."], "seated dumbbell shoulder press"],
    ["Smitda yelka pressi", "Smit", ["Skameykani grif yuz oldidan o‘tadigan qilib qo‘ying.", "Grifni iyak balandligigacha tushiring va yuqoriga itaring.", "Bilak tik, bel suyanchiqda."], "smith machine shoulder press"],
    ["Tik turib shtanga pressi", "Shtanga", ["Shtangani yelka oldida ushlang, oyoq tos kengligida.", "Shtangani bosh ustiga itaring, bosh sal oldinga o‘tsin.", "Qorin va dumbani taranglang, belni bukmang."], "overhead press"] ], b: [
    ["Gantelni yon tomonga ko‘tarish", "Gantel", ["Gantellarni yonda ushlang, tirsak sal bukik.", "Qo‘llarni yon tomonga yelka balandligigacha ko‘taring.", "Silkitmang, pastga ikki soniyada tushiring."], "dumbbell lateral raise"],
    ["Teskari kapalak", "Trenajor", ["Trenajorga yuz bilan o‘tiring, ko‘krak yostiqda.", "Tutqichlarni ikki yonga va orqaga keng oching.", "Yelka quloqqa ko‘tarilmasin."], "reverse pec deck"],
    ["Trosni yuzga tortish", "Tros", ["Blokni yuz balandligiga qo‘ying, arqonni ikki uchidan ushlang.", "Arqonni yuzga torting va uchlarini ikki yonga oching.", "Tirsak yelka balandligida tursin."], "face pull"],
    ["Trosda yon tomonga ko‘tarish", "Tros", ["Pastki blokka yon turing, tutqichni uzoq qo‘lda ushlang.", "Qo‘lni yon tomonga yelka balandligigacha ko‘taring.", "Gavdani qiyshaytirmang. Keyin ikkinchi qo‘lda bajaring."], "cable lateral raise"] ] },
  biceps: { name: "Qo‘l oldi", a: [
    ["Shtanga bilan bitseps", "Shtanga", ["Shtangani pastdan, yelka kengligida ushlang.", "Tirsakni qimirlatmay, shtangani yelkagacha buking.", "Gavdani orqaga tashlamang."], "barbell curl"],
    ["Pastki blokda bitseps", "Tros", ["Pastki blokka qarab turing, tutqichni pastdan ushlang.", "Tutqichni yelkaga qarab buking, yuqorida bir soniya siqing.", "Tirsak gavda yonida qolsin."], "cable curl"],
    ["Gantelni navbatma-navbat bukish", "Gantel", ["Gantellarni yonda, kaft ichkariga qaragan holda ushlang.", "Bir qo‘lni bukib, kaftni yuqoriga buring. Keyin ikkinchisi.", "Pastda qo‘lni to‘liq yozing."], "alternating dumbbell curl"],
    ["Skott skameykasida bukish", "Trenajor", ["Yelka orqasini qiya yostiqqa to‘liq qo‘ying.", "Grifni yuzga qarab buking va sekin tushiring.", "Pastda tirsakni keskin yozmang."], "preacher curl"] ], b: [
    ["Bolg‘acha bukish", "Gantel", ["Gantellarni kaftlar bir-biriga qaragan holda ushlang.", "Kaftni burmay, ikkala gantelni yelkagacha buking.", "Tirsak oldinga chiqib ketmasin."], "hammer curl"],
    ["Arqon bilan bukish", "Tros", ["Pastki blokka arqon ulang, uchlarini tik ushlang.", "Arqonni yelkaga qarab buking, sekin qaytaring.", "Bilak tik holatini saqlang."], "rope hammer curl"],
    ["Qiya skameykada bukish", "Gantel", ["Qiya skameykaga suyaning, qo‘llar tik osilsin.", "Tirsakni joyidan qo‘zg‘atmay gantellarni buking.", "Yelkani suyanchiqdan uzmang, yengil vazn oling."], "incline dumbbell curl"],
    ["Tirsakni songa tirab bukish", "Gantel", ["O‘tirib oldinga eging, tirsakni sonning ichiga tirang.", "Gantelni yelkaga qarab buking, yuqorida siqing.", "Faqat bilak harakatlansin. Keyin ikkinchi qo‘lda bajaring."], "concentration curl"] ] },
  triceps: { name: "Qo‘l orqasi", a: [
    ["Blokda pastga bosish", "Tros", ["Tutqichni ustidan ushlang, tirsak qovurg‘a yonida.", "Qo‘lni to‘liq yozguncha pastga bosing, sekin qaytaring.", "Tirsak oldinga siljimasin."], "triceps pushdown"],
    ["Arqon bilan pastga bosish", "Tros", ["Arqonni kaftlar bir-biriga qaragan holda ushlang.", "Pastga bosing va oxirida uchlarini ikki yonga oching.", "Yelkani ko‘tarmang."], "rope pushdown"],
    ["Brusda tricepsga tushish", "Brus", ["Brusda qo‘lni to‘g‘rilab, gavdani tik tuting.", "Tirsakni orqaga yo‘naltirib tushing va ko‘tariling.", "Tirsak 90 gradusdan chuqur bukilmasin."], "triceps dips"],
    ["Tor ushlab shtanga pressi", "Shtanga", ["Yotib, shtangani yelka kengligida ushlang.", "Tirsakni gavdaga yaqin tutib, ko‘krak pastiga tushiring va itaring.", "Sherigingiz straxovka qilsin."], "close grip bench press"] ], b: [
    ["Arqonni bosh ortidan yozish", "Tros", ["Blokka orqa o‘girib, bir oyoqni oldinga qo‘ying, arqon bosh ortida.", "Qo‘llarni oldinga va yuqoriga to‘liq yozing.", "Tirsak yon tomonga ochilib ketmasin."], "overhead cable triceps extension"],
    ["Gantelni bosh ortidan yozish", "Gantel", ["Bitta gantelni ikki qo‘llab bosh ustida ushlang.", "Gantelni bosh ortiga tushiring va yuqoriga yozing.", "Gantelni mahkam ushlang, tirsak tik tursin."], "overhead dumbbell triceps extension"],
    ["Yotib shtanga yozish", "Shtanga", ["Yotib, shtangani ko‘krak ustida tor ushlang.", "Faqat tirsakni bukib, grifni peshona ortiga tushiring va yozing.", "Yengil vazndan boshlang, sherigingiz yonida tursin."], "skull crusher"],
    ["Bir qo‘lda tros yozish", "Tros", ["Tutqichni bir qo‘lda ushlang, tirsak gavda yonida.", "Qo‘lni to‘liq yozing va sekin qaytaring.", "Gavdani burmang. Keyin ikkinchi qo‘lda bajaring."], "single arm cable pushdown"] ] }
};
const MUSCLE_NAMES = { chest: "ko‘krak", fdelt: "yelka oldi", sdelt: "yelka yoni", rdelt: "yelka orqasi", biceps: "bitseps", triceps: "tritseps", forearm: "bilak", lats: "qanot", traps: "kurak atrofi", lowback: "bel", abs: "qorin", glutes: "dumba", quads: "son oldi", hams: "son orqasi", calves: "boldir", adductors: "son ichi" };
// Tana modelidagi mushak qaysi bo‘limga kiradi.
const MUSCLE_PART = { chest: "kokrak", fdelt: "yelka", sdelt: "yelka", rdelt: "yelka", biceps: "biceps", triceps: "triceps", lats: "orqa", traps: "orqa", lowback: "orqa", glutes: "oyoq", quads: "oyoq", hams: "oyoq", calves: "oyoq", adductors: "oyoq" };
// Botning asosiy ilovasi (Main App) havolasi: ulashilgan mashqlar shu orqali Telegram ichida ochiladi.
const BOT_LINK = "https://t.me/zalchilarbot";
