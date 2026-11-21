# 📚 Lanswitch Platformasi — O‘qituvchilar uchun To‘liq Qo‘llanma

Ushbu hujjat **Lanswitch ta’lim platformasi**dan o‘qituvchi (ustoz) sifatida samarali foydalanish, Telegram guruhlarni avtomatlashtirish, interaktiv dars topshiriqlarini tuzish, sun’iy intellekt (AI) yordamida lug‘atlar yaratish hamda o‘quvchilar bilimini nazorat qilish bo‘yicha to‘liq va bosqichma-bosqich yo‘riqnomadir.

---

## 📌 Mundarija
1. [Tizim arxitekturasi va kirish](#1-tizim-arxitekturasi-va-kirish)
2. [Telegram guruhni tizimga ulash va sinxronlash](#2-telegram-guruhni-tizimga-ulash-va-sinxronlash)
3. [Sinf xonasi (Classroom) va guruh monitoringi](#3-sinf-xonasi-classroom-va-guruh-monitoringi)
4. [O‘quvchilar ro‘yxati va individual nazorat](#4-oquvchilar-royxati-va-individual-nazorat)
5. [Yangi topshiriq (Uyga vazifa) tuzish va AI buyruq paneli](#5-yangi-topshiriq-uyga-vazifa-tuzish-va-ai-buyruq-paneli)
6. [O‘quvchilar javoblarini tekshirish (Submissions & Review)](#6-oquvchilar-javoblarini-tekshirish-submissions--review)
7. [Lug‘atlar markazi va AI Vocab Generator](#7-lugatlar-markazi-va-ai-vocab-generator)
8. [Kinolar va seriallar markazi (Cine Experience Hub)](#8-kinolar-va-seriallar-markazi-cine-experience-hub)

---

## 1. Tizim arxitekturasi va kirish

Lanswitch platformasi o‘qituvchiga dars mashg‘ulotlarini Telegram guruhlari bilan 100% integratsiya qilgan holda olib borish imkonini beradi. Platforma ham mobil qurilmalarda (Telegram Mini App), ham kompyuter ekranlarida (Web Dashboard) mukammal ishlaydi.

![Lanswitch Tizim Arxitekturasi va Integratsiyasi](/home/bexruz/.gemini/antigravity/brain/951f10c3-f60e-42be-873c-20a2dc889793/screenshots/diagram_teacher_architecture.png)

> [!NOTE]
> O‘qituvchi platformaga kirishi bilan o‘zining faol guruhlari, e’lon qilingan topshiriqlari va o‘quvchilarning real vaqtdagi davomati bilan tanishishi mumkin.

---

## 2. Telegram guruhni tizimga ulash va sinxronlash

O‘quvchilarni tizimga birma-bir ro‘yxatdan o‘tkazish talab etilmaydi. Telegram guruhingizga rasmiy botni qo‘shishingiz kifoya:

1. Telegram guruhingizga kiring va **`@lanswitchbot`** foydalanuvchisini a'zo sifatida qo‘shing.
2. Botga guruhda **Administrator (Admin)** huquqini bering (xabarlarni o‘qish, yozish va eslatma yuborish uchun).
3. O‘qituvchi panelidagi guruhlar menyusida yangi guruh avtomatik paydo bo‘ladi.

![Guruhlar boshqaruvi va ulash](/home/bexruz/.gemini/antigravity/brain/951f10c3-f60e-42be-873c-20a2dc889793/screenshots/teacher_02_group_modal.png)

> [!TIP]
> Agar guruhdagi yangi a'zolar darhol ko'rinmasa, **Abunachilar** (O'quvchilar) sahifasining yuqorisidagi **"A'zolarni yangilash"** tugmasini bosing. Tizim Telegram API orqali barcha faol foydalanuvchilarni sinxronlab oladi.

---

## 3. Sinf xonasi (Classroom) va guruh monitoringi

Sinf xonasi paneli — bu o‘qituvchining asosiy ishchi stolidir. Bu yerda siz:
- Joriy faol topshiriq holatini ko‘rasiz (masalan, kim topshirdi, kim qoldirdi).
- Bir bosish bilan o‘quvchilarga Telegram orqali eslatma (reminder) yuborasiz.
- Guruhlar o‘rtasida tezkor almashishni amalga oshirasiz.

![O'qituvchi Sinf Xonasi](/home/bexruz/.gemini/antigravity/brain/951f10c3-f60e-42be-873c-20a2dc889793/screenshots/teacher_01_classroom.png)

### Bosh panel elementlari:
- **Faol vazifalar sanog‘i**: Berilgan va o‘quvchilar tomonidan bajarilayotgan barcha topshiriqlar.
- **Topshirildi / Qilmadi indikatorlari**: Yashil `✓ 2 ta topshirdi` va qizil `⚠️ 11 ta qilmadi` ko‘rsatkichlari.
- **Hisobot & Tekshirish**: O‘quvchilarning javoblarini batafsil tekshirish ekraniga o‘tish.
- **Yangi Vazifa Tuzish**: Interaktiv vazifa konstruktorini ishga tushirish.

---

## 4. O‘quvchilar ro‘yxati va individual nazorat

Chap menyudagi **"O‘quvchilar"** bo‘limiga o‘tish orqali siz guruhdagi har bir talabaning individual profiliga kirishingiz mumkin.

![O'quvchilar ro'yxati va monitoring](/home/bexruz/.gemini/antigravity/brain/951f10c3-f60e-42be-873c-20a2dc889793/screenshots/teacher_08_students_list.png)

- **Tarixni ko‘rish**: O‘quvchining barcha o‘tgan darslardagi baholari, test natijalari va jarimalari tarixi.
- **Guruhdan chiqarish/yashirish**: Darsni tark etgan o‘quvchini tizim ro‘yxatidan yashirish (Telegram guruhiga tegilmaydi).
- **A'zolarni yangilash**: Guruhga yangi qo‘shilgan a'zolarni bir zumda bazaga kiritish.

---

## 5. Yangi topshiriq (Uyga vazifa) tuzish va AI buyruq paneli

Lanswitch'da yangi vazifa yaratish jarayoni o‘qituvchining vaqtini tejash uchun eng qulay usulda loyihalashtirilgan.

![Yangi topshiriq yaratish va AI buyruqlar paneli](/home/bexruz/.gemini/antigravity/brain/951f10c3-f60e-42be-873c-20a2dc889793/screenshots/teacher_03_create_assignment.png)

### Topshiriq bo‘limlari:
1. **📝 Vazifa umumiy nomi**: Masalan: *"23.10.2026 Lesson"* yoki *"Present Perfect Practice"*.
2. **⏰ Topshirish muddati (Deadline)**: O‘quvchilar qaysi sana va soatgacha topshirishi lozimligini belgilash. Muddat o‘tgach, tizim avtomatik jarima qo‘llashi mumkin.
3. **Modulli topshiriq bloklari**:
   - **`+ Lug'at`**: Darslik kitoblardan (4000 Essential, Destination B1, Oxford) unit tanlash yoki o‘zingiz yaratgan maxsus to‘plamni biriktirish.
   - **`+ Media (Audio/Video)`**: O‘quvchilardan ovozli xabar (voice) yoki video yuborishni talab qilish (masalan, *1 daqiqa mavzu gapirib berish*).
   - **`+ Matn (Eslatma/Qoida)`**: Kitob sahifalari yoki o‘qilishi kerak bo‘lgan matn topshiriqlari.

### 🤖 Pastki AI Buyruq Qatori (AI Command Bar)
Siz shakllarni qo‘lda bosib o‘tirmasdan, pastdagi AI qatoriga oddiy o‘zbek tilida buyruq berishingiz mumkin:
- *"Essential Unit 4 ni qo'sh"*
- *"1 daqiqalik video vazifasini qo'sh"*
- *"Muddatni ertaga 21:00 qil"*
- *"Workbook 12-bet mashqlarini qo'sh"*

> [!IMPORTANT]
> Vazifani tuzib bo'lgach, yuqoridagi **"🚀 Guruhga e'lon qilish"** tugmasini bosing. Bot bir soniyada Telegram guruhga chiroyli formatlangan topshiriq xabarini yuboradi.

---

## 6. O‘quvchilar javoblarini tekshirish (Submissions & Review)

Vazifalar berilgach, o‘quvchilarning bajargan ishlari **"Hisobot & Tekshirish"** oynasida yig‘iladi.

![O'quvchilar topshiriqlarini tekshirish](/home/bexruz/.gemini/antigravity/brain/951f10c3-f60e-42be-873c-20a2dc889793/screenshots/teacher_06_review_submissions.png)

### Tekshirish jarayoni:
- **Ko'rsatkichlar**: Topshirish foizi (masalan, 8% to'liq yakunlandi), jarimaga tushganlar, kutilayotganlar soni.
- **Har bir o‘quvchi kartasi**:
  - `Reading Task` — o‘qituvchi qo‘lda belgilashi mumkin (`✓` yoki `✗`).
  - `Vocabulary Unit` — tizim avtomatik tekshirgan test natijasi (masalan, `7/8 (88%)`).
  - `Speaking Homework` — o‘quvchi botga yuborgan audio yozuv.
- **"Ko'rish & Tekshirish"**: Audioni to‘g‘ridan-to‘g‘ri brauzerda tinglash, talaffuzini baholash va izoh yozish.
- **"Eslatma (Reminder)"**: Vazifani hali topshirmagan o‘quvchilarga Telegram orqali ogohlantirish xabarini qayta jo‘natish.

---

## 7. Lug‘atlar markazi va AI Vocab Generator

Lanswitch o‘qituvchiga mavjud darsliklardan tashqari o‘zining shaxsiy lug‘atlar to‘plamini yaratish imkonini beradi.

![O'qituvchi Lug'atlari](/home/bexruz/.gemini/antigravity/brain/951f10c3-f60e-42be-873c-20a2dc889793/screenshots/teacher_04_vocab_custom.png)

### Yangi to‘plam ochish va AI bilan so‘zlar qo‘shish:
1. **"Yangi to'plam yaratish"** tugmasini bosing.
2. Mavzu nomini kiriting (masalan: *"Restoran va Taomlar"* yoki *"Business English Negotiations"*).
3. Tilni tanlang (Ingliz tili yoki Rus tili).
4. Ko‘rinish doirasini belgilang: **Barcha o‘quvchilarim** yoki **Ayni guruh**.

![Yangi lug'at to'plami modali](/home/bexruz/.gemini/antigravity/brain/951f10c3-f60e-42be-873c-20a2dc889793/screenshots/teacher_05_ai_vocab_generator.png)

> [!TIP]
> AI generatoriga istalgan inglizcha maqola, matn yoki so‘zlar ro‘yxatini nusxalab tashlasangiz, AI avtomatik ravishda so‘zlarning transkripsiyasi, o‘zbekcha tarjimasi va misol gaplarini shakllantirib beradi.

---

## 8. Kinolar va seriallar markazi (Cine Experience Hub)

O‘quvchilarga qiziqarli uyga vazifalar berish uchun film va seriallar eng yaxshi vositadir.

![Kinolar va seriallar katalogi](/home/bexruz/.gemini/antigravity/brain/951f10c3-f60e-42be-873c-20a2dc889793/screenshots/teacher_07_movies_hub.png)

### Imkoniyatlar:
- **CEFR Darajalari**: `A1`, `A2`, `B1`, `B2`, `C1`, `C2` filtrlari orqali guruhingiz darajasiga mos film yoki serial epizodini tanlashingiz mumkin.
- **Janrlar javoni**: `💕 Romantika`, `😂 Komediya`, `💥 Jangari`, `🚀 Fantastika` kabi emoji-kartalar.
- **Darsda biriktirish**: Filmni tanlab, o‘quvchilarga ma’lum qismini tomosha qilish va aqlli subtitrlar orqali yangi so‘zlarni o‘rganish topshirig‘ini berishingiz mumkin.

---

### 📞 Qo‘llab-quvvatlash va Maslahatlar
Qo‘shimcha savollar tug‘ilganda yoki guruh boshqaruvida yordam kerak bo‘lsa, rasmiy administrator botimiz orqali murojaat qilishingiz mumkin. O‘quvchilaringiz bilan samarali ta’lim tilaymiz!
