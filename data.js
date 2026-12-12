// Har bir mushak uchun ikki guruh mashq: a = asosiy harakat, b = uni to‘ldiruvchi harakat.
// Ilova har mashg‘ulotda ikkalasidan bittadan oladi. Yangi mashqni ro‘yxat OXIRIGA qo‘shing:
// yuborilgan rejalar va tarix tartib raqamiga tayanadi.
// [nomi, jihoz, qisqa texnika, inglizcha nomi (video qidirish uchun)]
const PARTS = {
  oyoq: { name: "Oyoq", a: [
    ["Oyoq pressi", "Trenajor", "Tovonni platformadan uzmang, tizzani oxirigacha qulflamang.", "leg press"],
    ["Shtanga bilan o‘tirib-turish", "Shtanga", "Bel tekis, tizza oyoq uchi yo‘nalishida. Sherigingiz orqada tursin.", "barbell squat"],
    ["Smit mashinasida o‘tirib-turish", "Smit", "Oyoqni gavdadan biroz oldinga qo‘ying.", "smith machine squat"],
    ["Gantel bilan qadam tashlash", "Gantel", "Gavda tik, orqa tizza polga yaqinlashsin.", "dumbbell lunge"],
    ["Gantelni ko‘krakda ushlab o‘tirish", "Gantel", "Gantelni ko‘krakka yaqin tuting, tirsak tizza ichida.", "goblet squat"] ], b: [
    ["Yotib oyoqni bukish", "Trenajor", "Tosni skameykadan ko‘tarmang, sekin tushiring.", "lying leg curl"],
    ["O‘tirib oyoqni yozish", "Trenajor", "Yuqorida bir soniya ushlab turing.", "leg extension"],
    ["Rumincha tortish", "Shtanga", "Tosni orqaga suring, bel tekis qolsin.", "romanian deadlift"],
    ["O‘tirib oyoqni bukish", "Trenajor", "Sonni yostiqqa mahkam bosib turing.", "seated leg curl"] ] },
  kokrak: { name: "Ko‘krak", a: [
    ["Ko‘krak pressi", "Trenajor", "Tutqich ko‘krak o‘rtasi balandligida, kurak yig‘ilgan.", "chest press machine"],
    ["Yotib shtanga ko‘tarish", "Shtanga", "Kurakni yig‘ing, shtangani ko‘krak pastiga tushiring. Sherik straxovka qilsin.", "barbell bench press"],
    ["Qiya skameykada gantel pressi", "Gantel", "Skameyka 30 gradus, tirsak gavdaga 45 gradus.", "incline dumbbell press"],
    ["Smitda qiya press", "Smit", "Grifni o‘mrov suyagi ostiga tushiring.", "incline smith machine press"],
    ["Brusda ko‘krakka tushish", "Brus", "Gavdani oldinga eging, yelka og‘risa to‘xtating.", "chest dips"] ], b: [
    ["Kapalak trenajori", "Trenajor", "Tirsakni biroz bukik tuting, qo‘lni ko‘krak bilan yig‘ing.", "pec deck fly"],
    ["Krossoverda qo‘l yig‘ish", "Tros", "Bir qadam oldinga chiqing, qo‘llar pastda uchrashsin.", "cable crossover"],
    ["Yotib gantel yoyish", "Gantel", "Yengil vazn oling, tirsak yelkadan pastga o‘tmasin.", "dumbbell fly"],
    ["Pastdan yuqoriga tros yig‘ish", "Tros", "Qo‘lni ko‘z balandligigacha ko‘taring.", "low to high cable fly"] ] },
  orqa: { name: "Orqa, qanot", a: [
    ["Yuqori blokni ko‘krakka tortish", "Tros", "Tirsakni pastga, cho‘ntakka torting. Gavdani silkitmang.", "lat pulldown"],
    ["Turnikda tortilish", "Turnik", "Avval kurakni tushiring, keyin torting.", "pull up"],
    ["Yuqori blok, tor ushlash", "Tros", "V-tutqichni ko‘krak tepasiga torting.", "close grip lat pulldown"],
    ["To‘g‘ri qo‘l bilan tros tortish", "Tros", "Tirsak deyarli to‘g‘ri, faqat qanot ishlasin.", "straight arm pulldown"] ], b: [
    ["O‘tirib trosni belga tortish", "Tros", "Ko‘krak oldinda, oxirida kurakni yig‘ing.", "seated cable row"],
    ["Gantelni bir qo‘lda tortish", "Gantel", "Tirsakni tosga torting, gavdani burmang.", "one arm dumbbell row"],
    ["Trenajorda gorizontal tortish", "Trenajor", "Ko‘krakni yostiqdan uzmang.", "machine row"],
    ["Egilib shtanga tortish", "Shtanga", "Bel tekis, shtangani kindikka torting.", "barbell bent over row"] ] },
  yelka: { name: "Yelka", a: [
    ["Yelka pressi", "Trenajor", "Tutqich quloq balandligidan boshlansin.", "shoulder press machine"],
    ["O‘tirib gantel pressi", "Gantel", "Belni suyanchiqqa bosing, yuqorida gantellarni urishtirmang.", "seated dumbbell shoulder press"],
    ["Smitda yelka pressi", "Smit", "Grifni iyak balandligigacha tushiring.", "smith machine shoulder press"],
    ["Tik turib shtanga pressi", "Shtanga", "Qorin va dumbani taranglang, belni bukmang.", "overhead press"] ], b: [
    ["Gantelni yon tomonga ko‘tarish", "Gantel", "Yelka balandligigacha, silkitmasdan.", "dumbbell lateral raise"],
    ["Teskari kapalak", "Trenajor", "Yelkaning orqa qismi uchun: qo‘lni keng yoying.", "reverse pec deck"],
    ["Trosni yuzga tortish", "Tros", "Arqonni peshonaga torting, tirsak baland.", "face pull"],
    ["Trosda yon tomonga ko‘tarish", "Tros", "Trosni gavda orqasidan o‘tkazing.", "cable lateral raise"] ] },
  biceps: { name: "Qo‘l oldi", a: [
    ["Shtanga bilan bitseps", "Shtanga", "Tirsak gavda yonida qotib tursin.", "barbell curl"],
    ["Pastki blokda bitseps", "Tros", "Yuqorida bir soniya siqing.", "cable curl"],
    ["Gantelni navbatma-navbat bukish", "Gantel", "Ko‘tarayotganda kaftni yuqoriga buring.", "alternating dumbbell curl"],
    ["Skott skameykasida bukish", "Trenajor", "Pastda tirsakni keskin yozmang.", "preacher curl"] ], b: [
    ["Bolg‘acha bukish", "Gantel", "Kaftlar bir-biriga qarasin.", "hammer curl"],
    ["Arqon bilan bukish", "Tros", "Pastki blok, arqon uchini tik tuting.", "rope hammer curl"],
    ["Qiya skameykada bukish", "Gantel", "Yelkani suyanchiqdan uzmang, yengil vazn oling.", "incline dumbbell curl"],
    ["Tirsakni songa tirab bukish", "Gantel", "Faqat bilak harakatlansin.", "concentration curl"] ] },
  triceps: { name: "Qo‘l orqasi", a: [
    ["Blokda pastga bosish", "Tros", "Tirsak qovurg‘a yonida, pastda to‘liq yozing.", "triceps pushdown"],
    ["Arqon bilan pastga bosish", "Tros", "Pastda arqon uchlarini ikki yonga oching.", "rope pushdown"],
    ["Brusda tricepsga tushish", "Brus", "Gavda tik, tirsak orqaga yursin.", "triceps dips"],
    ["Tor ushlab shtanga pressi", "Shtanga", "Qo‘llar yelka kengligida. Sherik straxovka qilsin.", "close grip bench press"] ], b: [
    ["Arqonni bosh ortidan yozish", "Tros", "Blokka orqa o‘giring, tirsak oldinga qarasin.", "overhead cable triceps extension"],
    ["Gantelni bosh ortidan yozish", "Gantel", "Gantelni ikki qo‘lda mahkam tuting, sekin tushiring.", "overhead dumbbell triceps extension"],
    ["Yotib shtanga yozish", "Shtanga", "Grifni peshona ortiga tushiring, yengil vazndan boshlang.", "skull crusher"],
    ["Bir qo‘lda tros yozish", "Tros", "Tirsak qimirlamasin.", "single arm cable pushdown"] ] }
};
// Botning asosiy ilovasi (Main App) havolasi: ulashilgan rejalar shu orqali Telegram ichida ochiladi.
const BOT_LINK = "https://t.me/zalchilarbot";
