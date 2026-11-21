# -*- coding: utf-8 -*-
"""
seed_grammars.py
Generates and inserts 50 comprehensive, high-quality English grammar rules for Lanswitch.
"""

GRAMMAR_RULES = [
    {
        "id": 1,
        "name": "Simple Present Tense (Oddiy hozirgi zamon)",
        "description": "Doimiy odatlar, kundalik takrorlanuvchi harakatlar, umumiy haqiqatlar va jadvallar uchun ishlatiladi.",
        "content": """### 📌 Qoida va Mohiyati
**Simple Present Tense** — odat tusiga kirgan, doimiy takrorlanadigan ish-harakatlar, umumiy qonuniyatlar (tabiat qonunlari) va qat'iy jadvallar (masalan, poyezd yoki dars vaqti) uchun qo'llaniladi.

### 📐 Formulalar
* **Darak (+):** `Subject + Verb (base / -s / -es)`
  * *He / She / It* uchun fe'lga **-s** yoki **-es** qo'shiladi.
* **Inkor (-):** `Subject + do / does + not + Verb (base)`
* **So'roq (?):** `Do / Does + Subject + Verb (base)?`

### ⏱️ Kalit So'zlar
`always`, `usually`, `often`, `sometimes`, `rarely`, `never`, `every day / week / year`, `once a month`, `on Mondays`.

### 💡 Misollar
1. **She drinks coffee every morning.** — *U har kuni ertalab qahva ichadi.*
2. **Water boils at 100 degrees Celsius.** — *Suv 100 gradusda qaynaydi (umumiy haqiqat).*
3. **The train leaves at 9:00 PM.** — *Poyezd soat 21:00 da jo'nab ketadi (jadval).*
4. **He doesn't like spicy food.** — *U achchiq ovqatni yoqtirmaydi.*

### ⚠️ Muhim Eslatma
*He, She, It* olmoshlaridan keyin inkor va so'roq gaplarda `does` yordamchi fe'li ishlatilganda, asosiy fe'ldagi **-s** tushib qoladi (*He doesn't work*, NOT *He doesn't works*)."""
    },
    {
        "id": 2,
        "name": "Simple Past Tense (Oddiy o'tgan zamon)",
        "description": "O'tgan zamonda aniq bir vaqtda sodir bo'lgan va to'liq yakunlangan ish-harakatlar.",
        "content": """### 📌 Qoida va Mohiyati
**Simple Past Tense** — o'tmishda boshlanib, o'tmishning o'zida tugallangan, hozirgi zamonga aloqasi bo'lmagan harakatlarni ifodalaydi.

### 📐 Formulalar
* **Darak (+):** `Subject + Verb (V2 / -ed)`
  * To'g'ri fe'llarga **-ed** qo'shiladi (*play -> played*).
  * Noto'g'ri fe'llar 2-shaklga o'zgaradi (*go -> went, buy -> bought*).
* **Inkor (-):** `Subject + did not (didn't) + Verb (base)`
* **So'roq (?):** `Did + Subject + Verb (base)?`

### ⏱️ Kalit So'zlar
`yesterday`, `last night / week / year`, `two days ago`, `in 2020`, `when I was a child`.

### 💡 Misollar
1. **We visited Samarkand last weekend.** — *Biz o'tgan dam olish kunlari Samarqandga bordik.*
2. **She didn't answer my phone call.** — *U mening qo'ng'irog'imga javob bermadi.*
3. **Did you finish the report yesterday?** — *Hisobotni kecha tugatdingizmi?*
4. **I bought a new laptop two weeks ago.** — *Ikki hafta oldin yangi noutbuk sotib oldim.*

### ⚠️ Muhim Eslatma
Inkor va so'roq shakllarida `did` ishlatilgani uchun asosiy fe'l o'zining boshlang'ich (V1) holatiga qaytadi (*Did you see?*, NOT *Did you saw?*)."""
    },
    {
        "id": 3,
        "name": "Present Continuous Tense (Hozirgi davomli zamon)",
        "description": "Ayni paytda davom etayotgan harakatlar, vaqtinchalik vaziyatlar yoki yaqin kelajakdagi aniq rejalar.",
        "content": """### 📌 Qoida va Mohiyati
**Present Continuous Tense** — so'zlashuv ayni davom etayotgan paytda sodir bo'layotgan harakatlarni, hozirgi vaqtinchalik holatlarni yoki yaqin kelajakda amalga oshishi aniq rejalashtirilgan voqealarni ifodalaydi.

### 📐 Formulalar
* **Darak (+):** `Subject + am / is / are + Verb-ing`
* **Inkor (-):** `Subject + am / is / are + not + Verb-ing`
* **So'roq (?):** `Am / Is / Are + Subject + Verb-ing?`

### ⏱️ Kalit So'zlar
`now`, `right now`, `at the moment`, `currently`, `these days`, `tonight`, `Look!`, `Listen!`.

### 💡 Misollar
1. **Look! It is raining outside.** — *Qara! Tashqarida yomg'ir yog'yapti (ayni paytda).*
2. **She is studying hard for her exam these days.** — *U shu kunlarda imtihoniga qattiq tayyorlanyapti (vaqtinchalik).*
3. **We are meeting the manager at 4 PM today.** — *Biz bugun soat 16:00 da menejer bilan uchrashyapmiz (kelajak rejasi).*
4. **Why are you looking at me like that?** — *Nega menga bunday qarayapsan?*

### ⚠️ Muhim Eslatma
Holat fe'llari (*Stative verbs*: `know`, `love`, `hate`, `understand`, `believe`, `want`, `need`) odatda Continuous zamonlarda ishlatilmaydi (*I understand you*, NOT *I am understanding you*)."""
    },
    {
        "id": 4,
        "name": "Past Continuous Tense (O'tgan davomli zamon)",
        "description": "O'tmishdagi ma'lum bir aniq vaqtda yoki boshqa bir harakat sodir bo'lganda davom etayotgan ish-harakatlar.",
        "content": """### 📌 Qoida va Mohiyati
**Past Continuous Tense** — o'tgan zamonda aniq belgilangan vaqtda davom etib turgan harakatni yoki o'tmishda boshqa bir qisqa harakat uni bo'lib qo'ygan uzoqroq jarayonni ifodalaydi.

### 📐 Formulalar
* **Darak (+):** `Subject + was / were + Verb-ing`
* **Inkor (-):** `Subject + was / were + not + Verb-ing`
* **So'roq (?):** `Was / Were + Subject + Verb-ing?`

### ⏱️ Kalit So'zlar
`at 5 PM yesterday`, `all day yesterday`, `while`, `when`, `as`.

### 💡 Misollar
1. **I was sleeping when the phone rang.** — *Telefon jiringlaganda men uxlayotgan edim.*
2. **They were driving home at 8 PM last night.** — *Kecha soat 20:00 da ular uyga ketayotgan edilar.*
3. **While my mother was cooking, I was doing my homework.** — *Onam ovqat pishirayotganda, men uy vazifamni bajarayotgan edim.*

### ⚠️ Muhim Eslatma
`While` odatda davomli zamon bilan (*While I was working*), `When` esa qisqa kesuvchi harakat bilan (*When he arrived*) ishlatiladi."""
    },
    {
        "id": 5,
        "name": "Present Perfect Tense (Hozirgi tugallangan zamon)",
        "description": "O'tmishda sodir bo'lgan, ammo natijasi hozir yaqqol sezilib turgan harakatlar yoki hayotiy tajribalar.",
        "content": """### 📌 Qoida va Mohiyati
**Present Perfect Tense** — o'tmishda sodir bo'lgan voqeaning natijasi ayni hozirgi zamonda muhim bo'lganda, shuningdek insonning butun umri davomidagi tajribalari (*ever, never*) va o'tmishda boshlanib hozirgacha davom etayotgan holatlar uchun ishlatiladi.

### 📐 Formulalar
* **Darak (+):** `Subject + have / has + Verb (V3 / past participle)`
* **Inkor (-):** `Subject + have / has + not + Verb (V3)`
* **So'roq (?):** `Have / Has + Subject + Verb (V3)?`

### ⏱️ Kalit So'zlar
`just`, `already`, `yet`, `ever`, `never`, `since`, `for`, `recently`, `so far`.

### 💡 Misollar
1. **I have lost my key (I can't open the door now).** — *Men kalitimni yo'qotib qo'ydim (hozir eshikni ocha olmayapman).*
2. **Have you ever been to London?** — *Siz hech Londonda bo'lganmisiz?*
3. **She has already finished her project.** — *U loyihasini allaqachon yakunladi.*
4. **We have known each other for ten years.** — *Biz bir-birimizni o'n yildan beri taniymiz.*

### ⚠️ Muhim Eslatma
Agar gapda aniq o'tgan vaqt ko'rsatilgan bo'lsa (*yesterday, in 2018, two days ago*), Present Perfect EMAS, balki **Simple Past** ishlatilishi shart!"""
    },
    {
        "id": 6,
        "name": "Present Perfect Continuous (Hozirgi tugallangan davomli)",
        "description": "O'tmishda boshlanib, hozirgacha to'xtovsiz davom etayotgan yoki hozirgina tugab natijasi ko'rinib turgan harakatlar.",
        "content": """### 📌 Qoida va Mohiyati
**Present Perfect Continuous** — ish-harakatning davomiyligiga (*qancha vaqtdan beri bo'layotganiga*) urg'u beradi. Harakat o'tmishda boshlangan va hozir ham davom etmoqda.

### 📐 Formulalar
* **Darak (+):** `Subject + have / has + been + Verb-ing`
* **Inkor (-):** `Subject + have / has + not + been + Verb-ing`
* **So'roq (?):** `Have / Has + Subject + been + Verb-ing?`

### ⏱️ Kalit So'zlar
`for (davomida)`, `since (dan beri)`, `all day`, `how long...?`, `lately`.

### 💡 Misollar
1. **It has been raining for three hours.** — *Uch soatdan beri yomg'ir yog'yapti.*
2. **She is exhausted because she has been working all day.** — *U juda charchagan, chunki kun bo'yi ishladi.*
3. **How long have you been learning English?** — *Qancha vaqtdan beri ingliz tilini o'rganyapsiz?*

### ⚠️ Muhim Eslatma
`Since` aniq boshlanish nuqtasini ko'rsatadi (*since morning, since 2015*), `For` esa davomiylik muddatini bildiradi (*for two hours, for five days*)."""
    },
    {
        "id": 7,
        "name": "Past Perfect Tense (O'tgan tugallangan zamon)",
        "description": "O'tmishdagi boshqa bir harakat yoki vaqtdan oldinroq sodir bo'lib tugagan harakat.",
        "content": """### 📌 Qoida va Mohiyati
**Past Perfect Tense** — 'o'tmishdan oldingi o'tmish'. O'tgan zamonda ikkita harakat sodir bo'lgan bo'lsa, ulardan eng birinchi tugallanganiga Past Perfect ishlatiladi.

### 📐 Formulalar
* **Darak (+):** `Subject + had + Verb (V3)`
* **Inkor (-):** `Subject + had + not (hadn't) + Verb (V3)`
* **So'roq (?):** `Had + Subject + Verb (V3)?`

### ⏱️ Kalit So'zlar
`before`, `after`, `already`, `by the time`, `until then`.

### 💡 Misollar
1. **When I arrived at the station, the train had already left.** — *Men vokzalga yetib kelganimda, poyezd allaqachon ketib bo'lgan edi.*
2. **She had finished her homework before her mother came home.** — *Onasi uyga kelguncha u uy vazifasini bajarib bo'lgan edi.*
3. **He hadn't seen a tiger before he visited the zoo.** — *U hayvonot bog'iga borguniga qadar yo'lbarsni ko'rmagan edi.*

### ⚠️ Muhim Eslatma
Agar ikki harakat o'rtasidagi ketma-ketlik tabiiy bo'lsa (*I opened the door and entered*), Past Perfect shart emas, oddiy Past Simple yetarli."""
    },
    {
        "id": 8,
        "name": "Past Perfect Continuous (O'tgan tugallangan davomli)",
        "description": "O'tmishdagi ma'lum bir nuqtagacha ma'lum vaqt davomida sodir bo'lib kelgan harakat.",
        "content": """### 📌 Qoida va Mohiyati
**Past Perfect Continuous** — o'tmishdagi ikkinchi bir harakat sodir bo'lguniga qadar qancha vaqt davomida ro'y berib kelganini ko'rsatadi.

### 📐 Formulalar
* **Darak (+):** `Subject + had been + Verb-ing`
* **Inkor (-):** `Subject + had not been + Verb-ing`
* **So'roq (?):** `Had + Subject + been + Verb-ing?`

### ⏱️ Kalit So'zlar
`for`, `since`, `before`, `by the time`.

### 💡 Misollar
1. **They had been driving for five hours before they found a hotel.** — *Mehmonxona topishguncha ular besh soat davomida mashina haydab kelishgan edi.*
2. **His eyes were red because he had been crying.** — *Uning ko'zlari qizargan edi, chunki u yig'lagan edi.*
3. **We had been waiting for two hours when the flight was finally announced.** — *Parvoz e'lon qilinganda biz ikki soatdan beri kutayotgan edik.*"""
    },
    {
        "id": 9,
        "name": "Future Simple Tense (Will / Won't)",
        "description": "Gapirish vaqtida qabul qilingan to'satdan qarorlar, va'dalar, takliflar va shaxsiy bashoratlar.",
        "content": """### 📌 Qoida va Mohiyati
**Future Simple (will)** — oldindan rejalashtirilmagan, aynan aytilgan daqiqada qabul qilingan qarorlar, va'dalar, ogohlantirishlar va dalilsiz shaxsiy fikrlar uchun qo'llaniladi.

### 📐 Formulalar
* **Darak (+):** `Subject + will + Verb (base)`
* **Inkor (-):** `Subject + will not (won't) + Verb (base)`
* **So'roq (?):** `Will + Subject + Verb (base)?`

### ⏱️ Kalit So'zlar
`tomorrow`, `next week / month`, `in the future`, `I think`, `probably`, `I promise`.

### 💡 Misollar
1. **It's cold in here. I will close the window.** — *Bu yer sovuq ekan. Derazani yopib qo'yaman (to'satdan qaror).*
2. **I promise I won't tell anyone your secret.** — *Va'da beraman, siringni hech kimga aytmayman.*
3. **I think our team will win the match.** — *O'ylaymanki, jamoamiz o'yinda g'alaba qozonadi.*"""
    },
    {
        "id": 10,
        "name": "Be Going To (Kelajakdagi rejalar va alomatli bashorat)",
        "description": "Oldindan rejalashtirilgan niyatlar va ayni paytdagi ko'rinib turgan dalilga asoslangan aniq kelajak.",
        "content": """### 📌 Qoida va Mohiyati
**Be going to** — oldindan tuzilgan reja, niyat yoki hozirgi vaziyatdagi aniq belgilarga qarab nima sodir bo'lishi 100% kutilganda ishlatiladi.

### 📐 Formulalar
* **Darak (+):** `Subject + am / is / are + going to + Verb (base)`
* **Inkor (-):** `Subject + am / is / are + not + going to + Verb (base)`
* **So'roq (?):** `Am / Is / Are + Subject + going to + Verb (base)?`

### 💡 Misollar
1. **Look at those black clouds! It is going to rain.** — *Ana u qora bulutlarga qara! Hozir yomg'ir yog'adi (dalil bor).*
2. **We are going to buy a new house next year.** — *Biz kelasi yili yangi uy sotib olmoqchimiz (reja/niyat).*
3. **Watch out! You are going to fall.** — *Ehtiyot bo'l! Yiqilib tushasan!*

### ⚠️ Will va Be Going To Farqi
* `Will` — ayni damda miyaga kelgan qaror (*I'll have a coffee*).
* `Be going to` — oldindan o'ylangan niyat (*I'm going to start a diet tomorrow*)."""
    },
    {
        "id": 11,
        "name": "Future Continuous Tense (Kelasi davomli zamon)",
        "description": "Kelajakda ma'lum bir aniq vaqtda davom etib turadigan ish-harakatlar.",
        "content": """### 📌 Qoida va Mohiyati
**Future Continuous** — kelasi zamondagi aniq bir vaqtda jarayon holatida bo'ladigan harakatlarni ifodalaydi.

### 📐 Formulalar
* **Darak (+):** `Subject + will be + Verb-ing`
* **Inkor (-):** `Subject + will not be (won't be) + Verb-ing`
* **So'roq (?):** `Will + Subject + be + Verb-ing?`

### ⏱️ Kalit So'zlar
`this time tomorrow`, `at 8 PM tonight`, `in two years' time`.

### 💡 Misollar
1. **This time tomorrow, I will be flying over the Atlantic.** — *Ertaga xuddi shu vaqtda men Atlantika okeani ustidan uchib ketayotgan bo'laman.*
2. **Don't call me at 9 PM, I will be watching the football match.** — *Soat 21:00 da menga qo'ng'iroq qilma, futbol tomosha qilayotgan bo'laman.*"""
    },
    {
        "id": 12,
        "name": "Future Perfect Tense (Kelasi tugallangan zamon)",
        "description": "Kelajakdagi ma'lum bir muddatgacha to'liq yakunlanib bo'ladigan harakatlar.",
        "content": """### 📌 Qoida va Mohiyati
**Future Perfect Tense** — kelasi zamondagi biror vaqtga qadar ish-harakat yakunlangan bo'lishini bildiradi. Odatda `by` (gacha) predlogi bilan ishlatiladi.

### 📐 Formulalar
* **Darak (+):** `Subject + will have + Verb (V3)`
* **Inkor (-):** `Subject + won't have + Verb (V3)`
* **So'roq (?):** `Will + Subject + have + Verb (V3)?`

### ⏱️ Kalit So'zlar
`by tomorrow`, `by 2030`, `by the time you arrive`, `by next Monday`.

### 💡 Misollar
1. **By next year, she will have graduated from university.** — *Kelasi yilga borib, u universitetni bitirib bo'lgan bo'ladi.*
2. **I will have finished reading this book by Friday.** — *Jumagacha men bu kitobni o'qib tugatgan bo'laman.*
3. **By the time you wake up, I will have left.** — *Sen uyg'onguningcha, men jo'nab ketgan bo'laman.*"""
    },
    {
        "id": 13,
        "name": "Modal Verb: Can & Could (Qobiliyat va ruxsat)",
        "description": "Jismoniy/aqliy qobiliyat, norasmiy ruxsat va muloyim iltimoslar.",
        "content": """### 📌 Qoida va Mohiyati
* **Can** — hozirgi zamondagi qobiliyat, imkoniyat va ruxsat.
* **Could** — o'tgan zamondagi qobiliyat yoki hozirgi zamonda *juda muloyim* iltimos.

### 📐 Formulalar
* `Subject + can / could + Verb (base)`
* `Subject + cannot (can't) / could not (couldn't) + Verb (base)`

### 💡 Misollar
1. **She can speak four languages fluently.** — *U to'rtta tilda bemalol gaplasha oladi.*
2. **When I was young, I could run very fast.** — *Yoshligimda juda tez yugura olar edim.*
3. **Could you please pass me the salt?** — *Iltimos, tuzni uzatib yubora olasizmi? (Muloyim iltimos).*"""
    },
    {
        "id": 14,
        "name": "Modal Verb: May & Might (Ehtimollik va rasmiy ruxsat)",
        "description": "Kelajak yoki hozirdagi noaniq ehtimollik (50% yoki undan kam) va rasmiy ruxsat.",
        "content": """### 📌 Qoida va Mohiyati
* **May** — ehtimollik (~50%) yoki rasmiy ruxsat so'rash (*May I come in?*).
* **Might** — kuchsizroq ehtimollik (~30%).

### 📐 Formulalar
* `Subject + may / might + Verb (base)`

### 💡 Misollar
1. **Take an umbrella, it may rain later.** — *Soyabon olib ol, keyinroq yomg'ir yog'ishi mumkin.*
2. **I might go to the party, but I haven't decided yet.** — *Balki ziyofatga borarman, lekin hali aniq qaror qilmadim.*
3. **May I use your phone, please?** — *Telefoningizdan foydalansam maylimi? (Rasmiy ruxsat).*"""
    },
    {
        "id": 15,
        "name": "Modal Verb: Must & Have to (Majburiyat va zarurat)",
        "description": "Qat'iy shaxsiy majburiyat (must) va qonun/tashqi qoida talabi (have to).",
        "content": """### 📌 Qoida va Mohiyati
* **Must** — gapiruvchining o'zidan kelib chiquvchi ichki, qat'iy majburiyat yoki mantiqiy xulosa.
* **Have to** — tashqi qoidalar, qonunlar, boshliqlar buyrug'i sababli majburiyat.
* **Must not (mustn't)** — qat'iy taqiq (*mumkin emas!*).
* **Don't have to** — majburiy emas, zarurat yo'q (*xohlasang qil, xohlamasang yo'q*).

### 💡 Misollar
1. **You must wear a seatbelt while driving.** — *Haydash vaqtida xavfsizlik kamarini taqishingiz shart (qonun).*
2. **I have to wake up at 6 AM on weekdays.** — *Ish kunlari soat 6 da uyg'onishimga to'g'ri keladi.*
3. **You mustn't smoke in the hospital.** — *Kasalxonada chekish qat'iyan man etiladi!*
4. **Tomorrow is Sunday, so I don't have to go to work.** — *Ertaga yakshanba, shuning uchun ishga borishim shart emas.*"""
    },
    {
        "id": 16,
        "name": "Modal Verb: Should & Ought to (Maslahat va tavsiya)",
        "description": "Biror kishiga nima qilish yaxshi yoki to'g'ri ekanligi haqida do'stona maslahat berish.",
        "content": """### 📌 Qoida va Mohiyati
**Should** va **Ought to** — kimgadir yaxshi maslahat, yo'l-yo'riq yoki fikr bildirish uchun qo'llaniladi.

### 📐 Formulalar
* `Subject + should / ought to + Verb (base)`
* `Subject + should not (shouldn't) + Verb (base)`

### 💡 Misollar
1. **You look exhausted, you should get some sleep.** — *Juda charchagan ko'rinasan, biroz uxlab olishing kerak.*
2. **You shouldn't eat so much fast food.** — *Bunchalik ko'p fastfud yemasliging kerak.*
3. **We ought to respect our elders.** — *Biz kattalarni hurmat qilishimiz kerak.*"""
    },
    {
        "id": 17,
        "name": "Modal Perfects (O'tmishdagi xulosalar va afsuslar)",
        "description": "O'tib ketgan voqealar haqida mantiqiy xulosa chiqarish yoki qilinmagan ishdan afsuslanish.",
        "content": """### 📌 Qoida va Mohiyati
Modal fe'llardan keyin `have + V3` kelganda, gap o'tgan zamonga tegishli bo'ladi:
* **Should have + V3** — qilishi kerak edi, lekin qilmadi (afsus).
* **Must have + V3** — aniq shunday bo'lgan bo'lsa kerak (99% ishonchli xulosa).
* **Could have + V3** — qila olar edi, lekin qilmadi (imkoniyat bor edi).
* **Can't have + V3** — bo'lishi mumkin emas, unga ishonmayman.

### 💡 Misollar
1. **You should have told me earlier!** — *Menga ertaroq aytishing kerak edi! (afsus, aytmading).*
2. **The lights are off; they must have gone to bed.** — *Chiroqlar o'chiq, ular uxlagani yotgan bo'lsa kerak.*
3. **You could have passed the exam if you had studied.** — *Agar o'qiganingda imtihondan o'ta olar eding.*
4. **He can't have stolen the car; he was with me all night.** — *U mashinani o'g'irlagan bo'lishi mumkin emas, u tuni bilan men bilan birga edi.*"""
    },
    {
        "id": 18,
        "name": "Zero Conditional (Ilmiy faktlar va umumiy haqiqat)",
        "description": "Har doim 100% bir xil natija beradigan tabiat qonunlari, odatlar va ilmiy qoidalar.",
        "content": """### 📌 Qoida va Mohiyati
**Zero Conditional** — shart bajarilsa, natija har doim bir xil va o'zgarmas bo'ladigan holatlarga nisbatan aytiladi.

### 📐 Formulalar
* `If / When + Present Simple, ... Present Simple`

### 💡 Misollar
1. **If you heat ice, it melts.** — *Muzni qizdirsangiz, u eriydi.*
2. **If you mix red and blue, you get purple.** — *Qizil va ko'k rangni aralashtirsangiz, binafsharang hosil bo'ladi.*
3. **When the sun goes down, it gets dark.** — *Quyosh botganda, qorong'u tushadi.*"""
    },
    {
        "id": 19,
        "name": "First Conditional (Real kelajak sharti)",
        "description": "Kelajakda sodir bo'lish ehtimoli juda yuqori bo'lgan haqiqiy shart va uning natijasi.",
        "content": """### 📌 Qoida va Mohiyati
**First Conditional** — kelajakdagi real vaziyatlar uchun. Agar shart bajarilsa, kelajakda natijaga erishiladi.

### 📐 Formulalar
* `If + Present Simple, ... will / won't + Verb (base)`

### 💡 Misollar
1. **If it rains tomorrow, we will stay at home.** — *Agar ertaga yomg'ir yog'sa, biz uyda qolamiz.*
2. **If you study hard, you will pass the IELTS test.** — *Agar qattiq o'rgansangiz, IELTS imtihonidan o'tasiz.*
3. **If she doesn't hurry, she will miss the bus.** — *Agar u shoshilmasa, avtobusni o'tkazib yuboradi.*

### ⚠️ Muhim Eslatma
`If` dan keyingi qismda hech qachon `will` ishlatilmaydi! (*If it rains*, NOT *If it will rain*)."""
    },
    {
        "id": 20,
        "name": "Second Conditional (Noreal hozirgi zamon orzusi)",
        "description": "Hozirgi yoki kelajakdagi noreal, xayoliy yoki amalga oshishi amrimahol bo'lgan holatlar.",
        "content": """### 📌 Qoida va Mohiyati
**Second Conditional** — insonning hozirgi paytdagi xayollari, amalga oshmaydigan orzulari yoki kutilmagan farazlari.

### 📐 Formulalar
* `If + Past Simple, ... would / wouldn't + Verb (base)`
* *Eslatma:* Rasmiy ingliz tilida barcha shaxslar uchun `were` ishlatiladi (*If I were you...*).

### 💡 Misollar
1. **If I won a million dollars, I would travel around the world.** — *Agar bir million dollar yutib olsam (hozir yo'q), dunyo bo'ylab sayohat qilgan bo'lardim.*
2. **If I were you, I would accept this job offer.** — *Sening o'rningda bo'lganimda, bu ish taklifiga rozi bo'lar edim.*
3. **If he had a car, he wouldn't take the bus.** — *Uning mashinasi bo'lganida, avtobusda yurmas edi.*"""
    },
    {
        "id": 21,
        "name": "Third Conditional (O'tgan zamon afsusi)",
        "description": "O'tib ketgan voqealarni o'zgartirib bo'lmaydigan, noreal o'tgan zamon sharti va afsuslanish.",
        "content": """### 📌 Qoida va Mohiyati
**Third Conditional** — o'tmishdagi voqea haqida orqaga qarab afsuslanish. Harakat o'tmishda sodir bo'lmagan, endi uni o'zgartirib ham bo'lmaydi.

### 📐 Formulalar
* `If + Past Perfect (had + V3), ... would have + Verb (V3)`

### 💡 Misollar
1. **If I had studied harder, I would have passed the exam.** — *Agar ko'proq o'qiganimda edi, imtihondan o'tgan bo'lardim (lekin o'qimadim va yiqildim).*
2. **If you had told me about the problem, I would have helped you.** — *Agar muammo haqida aytganingda edi, senga yordam bergan bo'lardim.*
3. **If they hadn't taken a taxi, they would have missed the flight.** — *Agar taksi tutishmaganida edi, reysga kechikkan bo'lishar edi.*"""
    },
    {
        "id": 22,
        "name": "Mixed Conditionals (Aralash shart ergash gaplar)",
        "description": "O'tmishdagi harakatning hozirgi zamonga ta'siri yoki doimiy holatning o'tmishdagi natijasi.",
        "content": """### 📌 Qoida va Mohiyati
O'tmishdagi shart hozirgi zamonda natija berganda, 3-shart va 2-shart aralashadi:

### 📐 Eng mashhur formula (Past -> Present)
* `If + Past Perfect (had + V3), ... would + Verb (base)`

### 💡 Misollar
1. **If I had taken that flight, I would be in London right now.** — *Agar o'sha samolyotga o'tirganimda edi, ayni damda Londonda bo'lar edim (o'tmishdagi qaror, hozirgi natija).*
2. **If she were more responsible, she wouldn't have forgotten the keys.** — *Agar u mas'uliyatliroq bo'lganida (doimiy fe'l-atvor), kalitlarni unutib qoldirmagan bo'lar edi.*"""
    },
    {
        "id": 23,
        "name": "Wish / If Only (Hozirgi va o'tgan afsuslar)",
        "description": "Hozirgi vaziyatdan norozilik yoki o'tmishdagi xatolardan afsuslanish ifodalari.",
        "content": """### 📌 Qoida va Mohiyati
* **Hozirgi holatni o'zgartirish orzusi:** `I wish / If only + Past Simple`
* **O'tmishdagi ishdan afsuslanish:** `I wish / If only + Past Perfect`
* **Kimgadir shikoyat / boshqacha bo'lishini xohlash:** `I wish + would + Verb`

### 💡 Misollar
1. **I wish I had more free time.** — *Qaniydi bo'sh vaqtim ko'proq bo'lsa edi (hozir yo'q).*
2. **I wish I hadn't eaten so much cake yesterday.** — *Kecha shunchalik ko'p tort yemaganimda edi (afsus).*
3. **I wish you would stop interrupting me!** — *Gapimni bo'lishni to'xtatsang edi! (shikoyat).*"""
    },
    {
        "id": 24,
        "name": "Passive Voice: Present & Past Simple (Majhul nisbat)",
        "description": "Bajaruvchidan ko'ra ish-harakatning o'zi yoki uning natijasi muhimroq bo'lganda.",
        "content": """### 📌 Qoida va Mohiyati
**Majhul nisbat (Passive Voice)** — e'tibor ishni kim bajarganiga emas, balki nima qilinganiga qaratilganda ishlatiladi.

### 📐 Formulalar
* **Present Simple Passive:** `Subject + am / is / are + Verb (V3)`
* **Past Simple Passive:** `Subject + was / were + Verb (V3)`
* Bajaruvchini ko'rsatish zarur bo'lsa: `... by + Agent`

### 💡 Misollar
1. **English is spoken all over the world.** — *Ingliz tili butun dunyoda gapiriladi.*
2. **This house was built in 1995.** — *Bu uy 1995-yilda qurilgan.*
3. **The Mona Lisa was painted by Leonardo da Vinci.** — *Mona Liza Leonardo da Vinchi tomonidan chizilgan.*"""
    },
    {
        "id": 25,
        "name": "Passive Voice: Continuous & Perfect (Murakkab majhul)",
        "description": "Ayni paytda yoki yaqinda bajarilgan harakatlarning majhul nisbat shakllari.",
        "content": """### 📌 Qoida va Mohiyati
Davom etayotgan yoki tugallangan harakatlarni majhul nisbatga o'girish qoidalari.

### 📐 Formulalar
* **Present Continuous Passive:** `am / is / are + being + V3`
* **Present Perfect Passive:** `have / has + been + V3`

### 💡 Misollar
1. **My car is being repaired right now.** — *Mening mashinam ayni paytda ta'mirlanmoqda.*
2. **The road is closed because a new bridge is being built.** — *Yo'l yopilgan, chunki yangi ko'prik qurilyapti.*
3. **All the tickets have already been sold.** — *Barcha chiptalar allaqachon sotib bo'lindi.*
4. **The project has been approved by the director.** — *Loyiha direktor tomonidan tasdiqlandi.*"""
    },
    {
        "id": 26,
        "name": "Causative Form: Have / Get something done",
        "description": "Biror ishni o'zingiz emas, boshqa birovga (ustaga/mutaxassisga) xizmat sifatida qildirganda.",
        "content": """### 📌 Qoida va Mohiyati
Agar siz biror narsani o'zingiz bajarmasdan, birovga qildirgan bo'lsangiz (masalan: sartaroshga sochingizni kestirsangiz, ustaga mashinangizni tuzattirsangiz), **Causative** ishlatiladi.

### 📐 Formula
* `Subject + have / get + object + Verb (V3)`

### 💡 Misollar
1. **I had my hair cut yesterday.** — *Kecha sochimni kestirdim (o'zim kesmadim, sartarosh kesdi).*
2. **She is getting her car washed at the moment.** — *U ayni paytda mashinasini yuvdiryapti.*
3. **We need to have our roof repaired before winter.** — *Qishdan oldin tomimizni tuzattirishimiz kerak.*"""
    },
    {
        "id": 27,
        "name": "Reported Speech: Tense Backshift (O'zlashtirma gap)",
        "description": "Boshqa birovning gapini o'z so'zlarimiz bilan uchinchi shaxsga yetkazish.",
        "content": """### 📌 Qoida va Mohiyati
To'g'ridan-to'g'ri ko'chirma gapni o'zlashtirma gapga aylantirganda, agar bosh fe'l o'tgan zamonda bo'lsa (*said, told*), gapdagi zamonlar bir pog'ona orqaga suriladi (**Backshift**).

### 📐 Zamonlar o'zgarishi
* Present Simple -> Past Simple (*\"I like it\" -> He said he liked it*)
* Present Continuous -> Past Continuous (*\"I am working\" -> He said he was working*)
* Present Perfect / Past Simple -> Past Perfect (*\"I bought a car\" -> He said he had bought a car*)
* Will -> Would (*\"I will call\" -> He said he would call*)
* Can -> Could (*\"I can swim\" -> He said he could swim*)

### 💡 Misollar
1. **Direct:** \"I am tired,\" Mary said. -> **Reported:** Mary said that she was tired.
2. **Direct:** \"We have finished the task,\" they said. -> **Reported:** They said that they had finished the task.
3. **Direct:** \"I will help you tomorrow,\" Jack said. -> **Reported:** Jack said that he would help me the next day."""
    },
    {
        "id": 28,
        "name": "Reported Speech: Questions & Commands (So'roq va buyruqlar)",
        "description": "Boshqa odamning bergan savoli yoki buyrug'ini uchinchi shaxsga bayon qilish.",
        "content": """### 📌 Qoida va Mohiyati
* **Ha/Yo'q savollari:** `asked + if / whether + Subject + Verb` (so'roq tartibi yo'qoladi, oddiy darak tartib bo'ladi).
* **Maxsus savollar (Wh-):** `asked + Wh-word + Subject + Verb`.
* **Buyruq/Iltimos:** `told / ordered / asked + someone + to Verb` (inkorda: `not to Verb`).

### 💡 Misollar
1. **Direct:** \"Do you speak English?\" -> **Reported:** He asked me if I spoke English.
2. **Direct:** \"Where do you live?\" -> **Reported:** She asked me where I lived.
3. **Direct:** \"Please close the door.\" -> **Reported:** The teacher told me to close the door.
4. **Direct:** \"Don't touch that wire!\" -> **Reported:** He warned me not to touch that wire."""
    },
    {
        "id": 29,
        "name": "Gerund: Verb + -ing (Harakat nomi)",
        "description": "Ba'zi fe'llardan keyin ikkinchi fe'l faqat -ing (gerund) shaklida kelishi.",
        "content": """### 📌 Qoida va Mohiyati
Ingliz tilida ma'lum fe'llar borki, ulardan keyin keladigan keyingi ish-harakat doimo **-ing** shaklida bo'ladi.

### 📐 Doim Gerund oladigan mashhur fe'llar
`enjoy`, `avoid`, `admit`, `deny`, `finish`, `mind`, `practice`, `suggest`, `consider`, `can't help`, `give up`, `keep (on)`.

### 💡 Misollar
1. **She enjoys reading historical novels.** — *U tarixiy romanlar o'qishni yoqtiradi.*
2. **Would you mind opening the window?** — *Derazani ochib yuborishga qarshi emasmisiz?*
3. **You should avoid eating sugary foods.** — *Shirinliklar yeyishdan tiyilishingiz kerak.*
4. **He suggested going to the cinema.** — *U kinoga borishni taklif qildi.*"""
    },
    {
        "id": 30,
        "name": "Infinitive: Verb + to-Infinitive (Noaniq fe'l)",
        "description": "Ba'zi fe'llardan keyin ikkinchi fe'l to-infinitive (to + Verb) shaklida kelishi.",
        "content": """### 📌 Qoida va Mohiyati
Quyidagi fe'llardan so'ng ikkinchi fe'l doimo **to + base verb** ko'rinishida ishlatiladi.

### 📐 Doim to-Infinitive oladigan fe'llar
`decide`, `hope`, `plan`, `promise`, `refuse`, `afford`, `agree`, `manage`, `offer`, `want`, `need`, `learn`.

### 💡 Misollar
1. **They decided to move to another city.** — *Ular boshqa shaharga ko'chishga qaror qilishdi.*
2. **I cannot afford to buy that luxury car.** — *Mening u qimmat mashinani sotib olishga qurbim yetmaydi.*
3. **She promised to keep my secret.** — *U siringni saqlashga va'da berdi.*
4. **He managed to pass the driving test.** — *U haydovchilik imtihonidan amallab o'tib oldi.*"""
    },
    {
        "id": 31,
        "name": "Gerund vs Infinitive: Meaning Change (Ma'nosi o'zgaruvchi fe'llar)",
        "description": "Tanlangan shaklga qarab ma'nosi butunlay o'zgarib ketadigan nozik fe'llar.",
        "content": """### 📌 Qoida va Mohiyati
Ba'zi fe'llar ham Gerund, ham Infinitive bilan kelishi mumkin, ammo ularning ma'nosi tubdan o'zgaradi:

* **Stop + V-ing:** biror odat yoki ishni butunlay to'xtatish.
  * *I stopped smoking.* (Chekishni tashladim).
* **Stop + to-V:** boshqa bir ishni qilish uchun to'xtash.
  * *I stopped to buy bread.* (Non sotib olish uchun to'xtadim).
* **Remember + V-ing:** o'tmishdagi xotirani eslash.
  * *I remember locking the door.* (Eshikni qulflaganim esimda).
* **Remember + to-V:** qilinishi kerak bo'lgan ishni unutmaslik.
  * *Remember to lock the door!* (Eshikni qulflash yodingdan chiqmasin!).
* **Try + V-ing:** sinab ko'rish (*Try adding some salt*).
* **Try + to-V:** astoydil harakat qilish (*Try to lift this rock*)."""
    },
    {
        "id": 32,
        "name": "Prepositions + Gerund (Predloglardan keyin -ing)",
        "description": "Ingliz tilidagi har qanday predlogdan so'ng kelgan fe'l doimo -ing shaklida bo'ladi.",
        "content": """### 📌 Qoida va Mohiyati
Bu ingliz tilining eng qat'iy va oson qoidalaridan biri: har qanday predlogdan (`in`, `on`, `at`, `about`, `for`, `of`, `with`, `without`, `before`, `after`, `instead of`) so'ng fe'l kelsa, u faqat **Gerund (-ing)** bo'ladi.

### 💡 Misollar
1. **Thank you for helping me.** — *Menga yordam berganingiz uchun rahmat.*
2. **She left the room without saying a word.** — *U bir og'iz ham gapirmasdan xonadan chiqib ketdi.*
3. **He is really good at solving math puzzles.** — *U matematik jumboqlarni yechishda juda mohir.*
4. **Before leaving the house, turn off the lights.** — *Uydan chiqishdan oldin, chiroqlarni o'chiring.*"""
    },
    {
        "id": 33,
        "name": "Defining Relative Clauses (Aniqlovchi ergash gaplar)",
        "description": "Shaxs yoki narsani aniq tanitish uchun zarur bo'lgan, vergul bilan ajratilmaydigan bog'lovchilar.",
        "content": """### 📌 Qoida va Mohiyati
**Defining Relative Clause** — qaysi aniq odam yoki narsa haqida gap ketayotganini bildiradi. Bu ma'lumot tushirib qoldirilsa, gapning mazmuni tushunarsiz bo'lib qoladi. Vergul qo'yilmaydi!

### 📐 Bog'lovchilar
* `who` — odamlar uchun
* `which` — narsalar va hayvonlar uchun
* `that` — odamlar va narsalar uchun
* `where` — joylar uchun
* `whose` — egalik uchun (kimningki)

### 💡 Misollar
1. **The woman who lives next door is an architect.** — *Qo'shni eshikda yashaydigan ayol arxitektor.*
2. **This is the laptop that I bought last week.** — *Bu men o'tgan hafta sotib olgan noutbuk.*
3. **That's the restaurant where we had dinner.** — *Bu biz kechki ovqatni yegan restoran.*"""
    },
    {
        "id": 34,
        "name": "Non-defining Relative Clauses (Qo'shimcha ma'lumot)",
        "description": "Ma'lum bo'lgan shaxs yoki buyumga vergul bilan ajratilgan holda qo'shimcha ma'lumot berish.",
        "content": """### 📌 Qoida va Mohiyati
**Non-defining Relative Clause** — shaxs yoki buyum allaqachon aniq ma'lum bo'lib, unga shunchaki qiziqarli yoki qo'shimcha ma'lumot qo'shiladi. Bu qism vergullar orasiga olinadi. `that` ishlatilmaydi!

### 💡 Misollar
1. **My brother, who lives in New York, is visiting us next week.** — *Nyu-Yorkda yashaydigan akam kelasi hafta biznikiga mehmonga kelyapti.*
2. **London, which is the capital of the UK, has many famous museums.** — *Buyuk Britaniyaning poytaxti bo'lgan London ko'plab mashhur muzeylarga ega.*

### ⚠️ Muhim Eslatma
Vergullar orasidagi bu qism olib tashlansa ham, asosiy gap o'z ma'nosini to'liq saqlab qoladi (*My brother is visiting us next week*)."""
    },
    {
        "id": 35,
        "name": "Articles: A / An vs The vs Zero Article (Artikllar)",
        "description": "Noaniq (A/An), aniq (The) va nolsimon (Zero) artikllarning qo'llanish qoidalari.",
        "content": """### 📌 Qoida va Mohiyati
* **A / An:** Birlikdagi sanaladigan otlar oldidan, ular haqida birinchi bor gapirilganda yoki 'qandaydir bir' ma'nosida (*a car, an apple*).
* **The:** Har ikkala tomon uchun aniq ma'lum bo'lgan, takroriy eslatilgan, dunyoda yagona bo'lgan (*the sun, the moon*) yoki orttirma sifatlar oldidan (*the best*).
* **Zero Article (Artiklsiz):** Umumiy ma'nodagi ko'plik otlar (*Children like toys*), sanalmaydigan otlar (*Music is life*) va shahar/mamlakat nomlari oldidan.

### 💡 Misollar
1. **I bought a book yesterday. The book is very interesting.** — *Men kecha bitta kitob sotib oldim. O'sha kitob juda qiziqarli.*
2. **Can you pass me the salt?** — *Tuzni uzatib yubora olasizmi? (stolda turgan aniq tuz).*
3. **Cats are very independent animals.** — *Mushuklar juda mustaqil hayvonlar (umuman mushuklar).*"""
    },
    {
        "id": 36,
        "name": "Countable vs Uncountable Nouns & Quantifiers",
        "description": "Sanaladigan va sanalmaydigan otlar hamda ular bilan ishlatiladigan miqdor so'zlari.",
        "content": """### 📌 Qoida va Mohiyati
* **Sanaladigan otlar (Countable):** ko'plik shakli bor (*book -> books*).
  * `many`, `a few` (bir nechta yetarli), `few` (juda kam, yetarli emas).
* **Sanalmaydigan otlar (Uncountable):** ko'plik shakli yo'q (*water, time, information, advice, money*).
  * `much`, `a little` (ozgina bor), `little` (deyarli yo'q, kam).
* **Ikkalasi bilan ishlatiladigan:** `a lot of`, `some` (darakda), `any` (inkor va so'roqda).

### 💡 Misollar
1. **We don't have much time left.** — *Bizda ko'p vaqt qolmadi (time sanalmaydi).*
2. **She has a few close friends.** — *Uning bir nechta yaqin do'stlari bor (yetarli).*
3. **There is little water in the bottle.** — *Shishada suv juda kam (yetarli emas).*
4. **He gave me some useful advice.** — *U menga bir nechta foydali maslahat berdi (advice sanalmaydi!).*"""
    },
    {
        "id": 37,
        "name": "Quantifiers: Both, Either, Neither (Ikkita narsa o'rtasida)",
        "description": "Faqat ikkita shaxs yoki narsani qamrab oluvchi maxsus miqdor so'zlari.",
        "content": """### 📌 Qoida va Mohiyati
* **Both ... and ...:** Har ikkisi ham (ko'plik fe'l oladi).
* **Either ... or ...:** Yo u, yo bunisi (bittasi).
* **Neither ... nor ...:** Na u, na bunisi (hech biri emas, inkor ma'no beradi).

### 💡 Misollar
1. **Both Tom and Jerry are funny characters.** — *Ham Tom, ham Jerri kulgili qahramonlardir.*
2. **You can choose either tea or coffee.** — *Siz yo choy, yo kofeni tanlashingiz mumkin.*
3. **Neither the jacket nor the shoes were expensive.** — *Na kurtka, na poyabzal qimmat emas edi.*
4. **Neither of my parents speaks English.** — *Ota-onamning hech biri inglizcha gaplashmaydi.*"""
    },
    {
        "id": 38,
        "name": "Each vs Every (Har biri va Hamma)",
        "description": "Guruhdagi har bir a'zoga alohida yoki umumiy murojaat qilish.",
        "content": """### 📌 Qoida va Mohiyati
* **Each:** Guruhdagi har bir a'zoga alohida shaxs/narsa sifatida qaralganda (2 yoki undan ortiq).
* **Every:** Guruh a'zolarining barchasiga birgalikda qaralganda (3 yoki undan ortiq).
* Ikkalasi ham **birlik fe'l** bilan ishlatiladi!

### 💡 Misollar
1. **Each student has a unique password.** — *Har bir talabaning o'zining takrorlanmas paroli bor.*
2. **Every child deserves a good education.** — *Har bir bola yaxshi ta'lim olishga loyiq.*
3. **The bus leaves every ten minutes.** — *Avtobus har o'n daqiqada jo'naydi (vaqt oralig'ida faqat every).*"""
    },
    {
        "id": 39,
        "name": "Comparative & Superlative Adjectives (Sifat darajalari)",
        "description": "Shaxs va narsalarning sifatlarini o'zaro taqqoslash va eng ustunini ko'rsatish.",
        "content": """### 📌 Qoida va Mohiyati
* **Qiyosiy daraja (Comparative):**
  * Qisqa sifatlar: `adj + -er + than` (*faster than, taller than*)
  * Uzun sifatlar: `more + adj + than` (*more beautiful than*)
* **Orttirma daraja (Superlative):**
  * Qisqa sifatlar: `the + adj + -est` (*the fastest, the tallest*)
  * Uzun sifatlar: `the most + adj` (*the most expensive*)

### ⚠️ Noto'g'ri sifatlar
* `good -> better -> the best`
* `bad -> worse -> the worst`
* `far -> further/farther -> the furthest/farthest`

### 💡 Misollar
1. **Planes are faster than trains.** — *Samolyotlar poyezdlardan tezroq.*
2. **Tokyo is one of the most expensive cities in the world.** — *Tokio dunyodagi eng qimmat shaharlardan biridir.*
3. **This is the best movie I have ever watched.** — *Bu men hayotimda ko'rgan eng yaxshi film.*"""
    },
    {
        "id": 40,
        "name": "Equal Comparison: As ... As (Tenglik darajasi)",
        "description": "Ikki shaxs yoki buyumning tengligini yoki teng emasligini ifodalash.",
        "content": """### 📌 Qoida va Mohiyati
Ikki narsa bir xil sifatga ega bo'lsa yoki teng emasligini ko'rsatish uchun ishlatiladi:
* **Teng (+):** `as + adjective / adverb + as`
* **Teng emas (-):** `not as / not so + adjective / adverb + as`

### 💡 Misollar
1. **He is as tall as his older brother.** — *U akasi kabi novcha (bo'yi teng).*
2. **My new car is not as fast as my old one.** — *Yangi mashinam eskisidek tez emas.*
3. **Please arrive as soon as possible.** — *Iloji boricha tezroq yetib keling.*"""
    },
    {
        "id": 41,
        "name": "Double Comparative: The More ... The More",
        "description": "Bir holatning oshishi ikkinchi holatning mutanosib o'zgarishiga sabab bo'lishi.",
        "content": """### 📌 Qoida va Mohiyati
'Qanchalik ko'p bo'lsa, shunchalik ...' ma'nosidagi ajoyib inglizcha konstruksiya.

### 📐 Formula
* `The + comparative ..., the + comparative ...`

### 💡 Misollar
1. **The more you practice, the better you become.** — *Qancha ko'p mashq qilsangiz, shuncha yaxshi bo'lasiz.*
2. **The sooner we leave, the earlier we will arrive.** — *Qanchalik ertaroq yo'lga chiqsak, shunchalik erta yetib boramiz.*
3. **The bigger they are, the harder they fall.** — *Ular qanchalik ulkan bo'lsa, shunchalik qattiq qulashadi.*"""
    },
    {
        "id": 42,
        "name": "Adverbs of Frequency (Takroriylik ravishlari)",
        "description": "Ish-harakatning qanchalik tez-tez takrorlanishini ifodalovchi ravishlarning o'rni.",
        "content": """### 📌 Qoida va Mohiyati
Ravishlarning gapda to'g'ri joylashishi:
* Oddiy fe'ldan **oldinga** qo'yiladi: `Subject + adverb + Verb`
* `To be` fe'lidan **keyinga** qo'yiladi: `Subject + am/is/are + adverb`

### 📐 Darajalari
`always (100%)` -> `usually (80%)` -> `often (60%)` -> `sometimes (50%)` -> `rarely / seldom (10%)` -> `never (0%)`.

### 💡 Misollar
1. **She always arrives on time.** — *U har doim o'z vaqtida yetib keladi.*
2. **He is never late for school.** — *U maktabga hech qachon kechikmaydi.*
3. **We rarely go out on weekdays.** — *Biz ish kunlari kamdan-kam ko'chaga chiqamiz.*"""
    },
    {
        "id": 43,
        "name": "Too vs Enough (Haddan ortiq va yetarli)",
        "description": "Me'yor va darajani ifodalovchi so'zlarning to'g'ri grammatik tartibi.",
        "content": """### 📌 Qoida va Mohiyati
* **Too:** Sifatdan *oldin* keladi va me'yordan ortiq salbiy ma'noni bildiradi (*juda, keragidan ortiq*).
* **Enough:** Sifatdan *keyin*, ammo otdan *oldin* keladi (*yetarli darajada*).

### 📐 Formulalar
* `too + adjective` (*too hot*)
* `adjective + enough` (*warm enough*)
* `enough + noun` (*enough money*)

### 💡 Misollar
1. **This coffee is too hot to drink.** — *Bu qahva ichish uchun haddan tashqari issiq.*
2. **He is strong enough to lift that box.** — *U bu qutini ko'tarish uchun yetarlicha baquvvat.*
3. **We don't have enough time to finish this project.** — *Bu loyihani tugatish uchun bizda yetarli vaqt yo'q.*"""
    },
    {
        "id": 44,
        "name": "Used to & Would (O'tmishdagi odatlar)",
        "description": "O'tmishda muntazam qilingan, ammo hozir to'xtagan eski odatlar va holatlar.",
        "content": """### 📌 Qoida va Mohiyati
* **Used to:** O'tmishdagi harakatlar uchun ham, holatlar uchun ham ishlatiladi (*I used to live in London*). Hozir bu holat yo'q.
* **Would:** O'tmishda takrorlanuvchi faqat xatti-harakatlar uchun ishlatiladi (holat fe'llari bilan ishlatilmaydi).

### 💡 Misollar
1. **I used to play tennis when I was a teenager.** — *O'smirligimda tennis o'ynar edim (hozir o'ynamayman).*
2. **There used to be a cinema here.** — *Ilgari bu yerda kinoteatr bo'lar edi (holat).*
3. **Every summer, my grandfather would take us fishing.** — *Har yozda bobom bizni baliq oviga olib borar edi.*"""
    },
    {
        "id": 45,
        "name": "Be used to vs Get used to (Ko'nikish)",
        "description": "Biror vaziyatga o'rganib qolganlik yoki unga moslashish jarayoni.",
        "content": """### 📌 Qoida va Mohiyati
* **Be used to + V-ing / noun:** biror narsaga o'rganib qolgan bo'lmoq (odatiy hol).
* **Get used to + V-ing / noun:** o'rganish, ko'nikish jarayonida bo'lmoq.

### 💡 Misollar
1. **I am used to getting up early, so 6 AM is easy for me.** — *Men erta uyg'onishga o'rganib qolganman, 6 da turish men uchun oson.*
2. **It was hard at first, but I am getting used to the cold weather.** — *Boshida qiyin edi, lekin sovuq havoga ko'nikib boryapman.*"""
    },
    {
        "id": 46,
        "name": "Linking Words: Although, Despite, In spite of (Zidlik)",
        "description": "Kutilmagan yoki qarama-qarshi bo'lgan ikkita holatni bir-biriga bog'lash.",
        "content": """### 📌 Qoida va Mohiyati
* **Although / Even though / Though:** doimo to'liq gap (`Subject + Verb`) bilan ishlatiladi.
* **Despite / In spite of:** ot (`noun`) yoki fe'lning gerund (`V-ing`) shakli bilan keladi.

### 💡 Misollar
1. **Although it rained heavily, they went for a walk.** — *Qattiq yomg'ir yog'ganiga qaramay, ular sayrga chiqishdi.*
2. **Despite the rain, the football match continued.** — *Yomg'irga qaramay, futbol uchrashuvi davom etdi.*
3. **In spite of feeling sick, she came to work.** — *O'zini yomon his qilayotganiga qaramay, u ishga keldi.*"""
    },
    {
        "id": 47,
        "name": "Linking Words: Because, Since, Therefore, So (Sabab-Natija)",
        "description": "Harakatlarning sababi va uning oqibatini tushuntiruvchi mantiqiy bog'lovchilar.",
        "content": """### 📌 Qoida va Mohiyati
* **Sabab bildiruvchi:** `because`, `since`, `as` (+ to'liq gap).
* **Natija bildiruvchi:** `so` (og'zaki nutqda), `therefore / as a result` (yozma va rasmiy nutqda).

### 💡 Misollar
1. **Since you are here, let's start the meeting.** — *Modomiki shu yerda ekansan, majlisni boshlay qolaylik.*
2. **The flight was cancelled because of bad weather.** — *Yomon ob-havo tufayli parvoz bekor qilindi.*
3. **He didn't study; therefore, he failed the exam.** — *U o'qimadi; natijada, imtihondan yiqildi.*"""
    },
    {
        "id": 48,
        "name": "Time Clauses: When, As soon as, Until, While (Vaqt ergash gaplar)",
        "description": "Kelajak ma'nosidagi vaqt ergash gaplarida 'will' o'rniga Present Simple ishlatilishi.",
        "content": """### 📌 Oltin Qoida
Ingliz tilida vaqt bog'lovchilaridan (`when`, `as soon as`, `until`, `before`, `after`, `while`) keyingi qismda kelajak ma'nosi bo'lsa ham, **WILL ISHLATILMAYDI!** Uning o'rniga **Simple Present** qo'yiladi.

### 💡 Misollar
1. **I will call you as soon as I arrive in Tashkent.** — *Toshkentga yetib borishim bilanoq senga qo'ng'iroq qilaman (arrives emas, arrive).*
2. **We will wait until the rain stops.** — *Yomg'ir to'xtaguncha kutib turamiz.*
3. **Please lock the door before you leave.** — *Chiqib ketishingizdan oldin eshikni qulflang.*"""
    },
    {
        "id": 49,
        "name": "Question Tags (Tasdiq so'roqlar / 'Shunday emasmi?')",
        "description": "Suhbatdoshdan tasdiq olish yoki suhbatni davom ettirish uchun gap oxiriga qo'shiladigan qisqa so'roq.",
        "content": """### 📌 Qoida va Mohiyati
* Darak gap bo'lsa -> inkor tag: `You are a student, aren't you?`
* Inkor gap bo'lsa -> tasdiq tag: `You haven't seen him, have you?`
* Asosiy gapdagi yordamchi fe'l tagda aks etadi.

### ⚠️ Maxsus istisnolar
* `I am right, aren't I?`
* `Let's go, shall we?`
* `Don't be late, will you?`

### 💡 Misollar
1. **She works at a bank, doesn't she?** — *U bankda ishlaydi, shunday emasmi?*
2. **They didn't recognize you, did they?** — *Ular seni tanishmadi, shundaymi?*
3. **It's a beautiful day, isn't it?** — *Ajoyib kun, shunday emasmi?*"""
    },
    {
        "id": 50,
        "name": "Inversion with Negative Adverbials (Inversiya bilan kuchaytirish)",
        "description": "Nutqqa kuchli emotsiya va badiiy urg'u berish uchun salbiy ravishlar bilan boshlangan teskari so'z tartibi.",
        "content": """### 📌 Qoida va Mohiyati
Gap salbiy yoki cheklovchi ravishlar bilan boshlanganda, so'roq gapdagi kabi yordamchi fe'l egadan oldinga chiqadi (**Inversion**). Bu C1/Advanced darajadagi eng chiroyli konstruksiyalardan biridir.

### 📐 Ravishlar
`Never`, `Rarely`, `Seldom`, `Little`, `Hardly ... when`, `No sooner ... than`, `Under no circumstances`.

### 📐 Formula
* `Negative Word + Auxiliary Verb + Subject + Main Verb`

### 💡 Misollar
1. **Never have I seen such a breathtaking view!** — *Hech qachon bunday aqlbovar qilmas go'zallikni ko'rmaganman!*
2. **Rarely do we find someone so talented.** — *Bunday iste'dodli insonni kamdan-kam uchratamiz.*
3. **Hardly had I fallen asleep when the alarm went off.** — *Uxlab-uxlamay turib budilnik jiringlab ketdi.*"""
    }
]

def escape_sql(val):
    if val is None:
        return "NULL"
    return "'" + str(val).replace("'", "''") + "'"

def generate_sql():
    statements = []
    statements.append("BEGIN;")
    for r in GRAMMAR_RULES:
        rule_id = r["id"]
        lang_id = 1
        name = escape_sql(r["name"])
        desc = escape_sql(r["description"])
        content = escape_sql(r["content"])
        
        sql = f"""INSERT INTO "GrammarContexts" ("Id", "LanguageId", "Name", "Description", "Content", "CreatedAt", "UpdatedAt")
VALUES ({rule_id}, {lang_id}, {name}, {desc}, {content}, NOW(), NOW())
ON CONFLICT ("Id") DO UPDATE SET
  "Name" = EXCLUDED."Name",
  "Description" = EXCLUDED."Description",
  "Content" = EXCLUDED."Content",
  "LanguageId" = EXCLUDED."LanguageId",
  "UpdatedAt" = NOW();"""
        statements.append(sql)
    
    statements.append("""SELECT setval(pg_get_serial_sequence('"GrammarContexts"', 'Id'), coalesce(max("Id"), 1)) FROM "GrammarContexts";""")
    statements.append("COMMIT;")
    return "\n\n".join(statements)

def main():
    print(f"Total rules to seed/update: {len(GRAMMAR_RULES)}")
    sql = generate_sql()
    with open("seed_grammars.sql", "w", encoding="utf-8") as f:
        f.write(sql)
    print("Generated seed_grammars.sql successfully.")

if __name__ == "__main__":
    main()
