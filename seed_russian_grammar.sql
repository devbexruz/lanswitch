BEGIN;

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Именительный падеж (Bosh kelishik - Кто? Что?)', 'Gapning egasi (subyekti), shaxs va narsalarni nomlash uchun ishlatiladigan boshlang''ich kelishik shakli.', '### 📌 Qoida va Mohiyati
**Именительный падеж (Bosh kelishik)** — so''zlarning lug''atdagi boshlang''ich shakli bo''lib, gapda ega (subyekt) vazifasida keladi. Hech qachon predlogsiz ishlatiladi.

### 📐 Formulalar va Qo''shimchalar
* **Мужской род (M.r):** Undosh bilan tugaydi yoki *-й*, *-ь* (masalan: *студент, чай, словарь*).
* **Женский род (J.r):** *-а*, *-я*, *-ь* (masalan: *книга, семья, ночь*).
* **Средний род (S.r):** *-о*, *-е*, *-мя* (masalan: *окно, море, время*).
* **Множественное число (Ko''plik):** *-ы* (qattiq undoshlardan keyin), *-и* (г, к, х, ж, ч, ш, щ va yumshoq undoshlardan keyin), *-а / -я* (o''rta jins uchun).

### ⏱️ Kalit Savollar
* **Кто?** — Kim? (Tirik mavjudotlar uchun: *Кто это? — Это наш преподаватель.*)
* **Что?** — Nima? (Jonsiz narsalar uchun: *Что это? — Это новый компьютер.*)

### 💡 Misollar
1. **Студент читает интересную книгу.** — *Talaba qiziqarli kitob o''qiyapti.* (Студент — ega).
2. **Москва — столица России.** — *Moskva — Rossiyaning poytaxti.*
3. **На столе лежит телефон.** — *Stolda telefon yotibdi.*

### ⚠️ Muhim Eslatma
Rus tilida jonsiz narsalarga ham rod (jins) tushunchasi tatbiq etiladi. Jinsni to''g''ri aniqlash boshqa barcha kelishiklar uchun poydevordir.', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Именительный падеж (Bosh kelishik - Кто? Что?)'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Родительный падеж (Qaratqich va Yo''qlik kelishigi - Кого? Чего? Чей?)', 'Tegishlilik, egalik, miqdor, inkor (yo''qlik - нет) va boshlang''ich nuqtani ifodalash uchun qo''llaniladi.', '### 📌 Qoida va Mohiyati
**Родительный падеж** — rus tilidagi eng ko''p funksiyali kelishiklardan biri. U egalik (kimning/nimaning?), miqdor (qancha?), yo''qlik (*нет*) va predloglar bilan harakatning boshlanish nuqtasini ifodalaydi.

### 📐 Formulalar va Qo''shimchalar
* **Мужской род:** Undosh + **-а**, *-й/-ь* o''rniga **-я** (*брат -> брата, музей -> музея*).
* **Женский род:** *-а* o''rniga **-ы**, *-я/-ь* o''rniga **-и** (*сестра -> сестры, неделя -> недели*).
* **Средний род:** *-о* o''rniga **-а**, *-е* o''rniga **-я** (*окно -> окна, море -> моря*).

### ⏱️ Kalit Predloglar va Vaziyatlar
* **Yo''qlik (Inkor):** *нет, не было, не будет* + Родительный падеж.
* **Predloglar:** *у* (huzurida/bor), *из* (ichidan), *с/со* (ustidan/dan), *от* (dan - shaxsdan), *до* (gacha), *без* (siz/sizsiz), *для* (uchun), *около* (yaqinida).

### 💡 Misollar
1. **У меня нет времени.** — *Menda vaqt yo''q.*
2. **Это машина моего старшего брата.** — *Bu mening katta akamning mashinasi.*
3. **Поезд отправляется из Ташкента.** — *Poyezd Toshkentdan jo''naydi.*
4. **Стакан воды, пять рублей.** — *Bir stakan suv, besh rubl (miqdor).*

### ⚠️ Muhim Eslatma
*г, к, х, ж, ч, ш, щ* harflaridan keyin hech qachon *-ы* yozilmaydi, har doim *-и* yoziladi (*книга -> книги*).', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Родительный падеж (Qaratqich va Yo''qlik kelishigi - Кого? Чего? Чей?)'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Дательный падеж (Jo''nalish kelishigi - Кому? Чему?)', 'Harakat qaratilgan obyekt (adresat), yosh, zarurat (нужно, можно) va holatni bildiradi.', '### 📌 Qoida va Mohiyati
**Дательный падеж** — ish-harakat kimga yoki nimaga qaratilganini (adresatni), shaxsning yoshini va shaxssiz holatlarni bildiradi.

### 📐 Formulalar va Qo''shimchalar
* **Мужской род:** Undosh + **-у**, *-й/-ь* o''rniga **-ю** (*друг -> другу, учитель -> учителю*).
* **Женский род:** *-а/-я* o''rniga **-е**, *-ия* o''rniga **-ии** (*сестра -> сестре, Россия -> России*).
* **Средний род:** *-о* o''rniga **-у**, *-е* o''rniga **-ю** (*окно -> окну, море -> морю*).

### ⏱️ Kalit Predloglar va Konstruksiyalar
* **Predloglar:** *к / ко* (tomon/huzuriga), *по* (bo''ylab, orqali).
* **Fe''llar:** *звонить* (qo''ng''iroq qilmoq), *помогать* (yordam bermoq), *давать* (bermoq), *советовать* (maslahat bermoq).
* **Holat so''zlari:** *мне нужно* (menga kerak), *мне можно* (menga mumkin), *мне холодно* (menga sovuq).
* **Yosh:** *Сколько вам лет? — Мне 25 лет.*

### 💡 Misollar
1. **Я позвоню своему другу вечером.** — *Men kechqurun do''stimga qo''ng''iroq qilaman.*
2. **Учитель помогает новым студентам.** — *O''qituvchi yangi talabalarga yordam beryapti.*
3. **Мне нужно повторить это правило.** — *Menga ushbu qoidani takrorlash kerak.*

### ⚠️ Muhim Eslatma
Rus tilida yosh aytilganda ega doimo Дательный падежда turadi: *Брату исполнилось 20 лет.*', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Дательный падеж (Jo''nalish kelishigi - Кому? Чему?)'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Винительный падеж (Tushum kelishigi - Кого? Что? Куда?)', 'Fe''l harakati to''g''ridan-to''g''ri o''tadigan vositasiz to''ldiruvchi (obyekt) va harakat yo''nalishini (qayerga?) bildiradi.', '### 📌 Qoida va Mohiyati
**Винительный падеж** — o''timli fe''llardan keyin vositasiz to''ldiruvchi bo''lib keladi. Eng muhim jihati: jonli (одушевлённый) va jonsiz (неодушевлённый) narsalar farqlanadi.

### 📐 Formulalar va Qo''shimchalar
* **Мужской род (Jonsiz):** O''zgarmaydi (= Именительный: *купил телефон*).
* **Мужской род (Jonli):** Undosh + **-а**, *-й/-ь* -> **-я** (= Родительный: *вижу друга, встретил врача*).
* **Женский род:** *-а* -> **-у**, *-я* -> **-ю**, *-ь* o''zgarmaydi (*мама -> маму, песня -> песню, тетрадь -> тетрадь*).
* **Средний род:** O''zgarmaydi (*окно, письмо*).

### ⏱️ Yo''nalish ma''nosi (Куда?)
*В* va *На* predloglari bilan birgalikda harakat yo''nalishini (qayerga?) ifodalaydi:
* *Я иду в университет.* (Qayerga? — Universitetga).
* *Мы едем на работу.* (Qayerga? — Ishga).

### 💡 Misollar
1. **Я читаю интересную статью.** — *Men qiziqarli maqolani o''qiyapman.*
2. **Мы вчера встретили старого знакомого.** — *Biz kecha eski tanishni uchratdik.*
3. **Положи книгу на стол.** — *Kitobni stol ustiga qo''y.*

### ⚠️ Muhim Eslatma
Harakat qayerdaligini (Где? — Предложный) va qayergaligini (Куда? — Винительный) farqlash kerak: *Я в парке (Где?)* vs *Я иду в парк (Куда?)*.', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Винительный падеж (Tushum kelishigi - Кого? Что? Куда?)'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Творительный падеж (Qurol-vosita va Birgalik kelishigi - Кем? Чем? С кем?)', 'Harakat bajariladigan vosita/qurol, kasb-kor (быть/работать кем?), birgalik (с кем?) va joylashuvni ifodalaydi.', '### 📌 Qoida va Mohiyati
**Творительный падеж** — harakat qaysi qurol/vosita yordamida bajarilgani, kim bilan birgalikda sodir bo''lgani va kasb yoki rolni ifodalaydi.

### 📐 Formulalar va Qo''shimchalar
* **Мужской род:** Undosh + **-ом**, yumshoq/j-sh-ch-shch urg''usiz bo''lsa **-ем** (*карандаш -> карандашом, учитель -> учителем*).
* **Женский род:** *-а* -> **-ой/-ей**, *-ь* -> **-ью** (*сестра -> сестрой, ночь -> ночью*).
* **Средний род:** *-о* -> **-ом**, *-е* -> **-ем** (*окно -> окном, море -> морем*).

### ⏱️ Kalit Predloglar va Fe''llar
* **Birgalik:** *с / со* (bilan: *с другом, с сахаром*).
* **O''rin-joy predloglari:** *под* (ostida), *над* (ustida), *за* (orqasida), *перед* (oldida), *рядом с* (yonida), *между* (orasida).
* **Kasb fe''llari:** *быть, стать, работать, являться* + Творительный (*Он работает врачом*).
* **Qiziqish fe''llari:** *увлекаться, заниматься, интересоваться* + Творительный (*заниматься спортом*).

### 💡 Misollar
1. **Я пишу письмо синей ручкой.** — *Men xatni ko''k ruchka bilan yozyapman (vosita).*
2. **Мы пошли в кино с друзьями.** — *Biz do''stlar bilan kinoga bordik (birgalik).*
3. **Мой брат хочет стать программистом.** — *Mening akam dasturchi bo''lmoqchi.*

### ⚠️ Muhim Eslatma
Agar vosita bo''lsa *с* predlogi ishlatilmaydi: *Я ем ложкой* (To''g''ri), *Я ем с ложкой* (Xato!).', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Творительный падеж (Qurol-vosita va Birgalik kelishigi - Кем? Чем? С кем?)'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Предложный падеж (O''rin-payt kelishigi - О ком? О чём? Где?)', 'Joylashuv (qayerda?) va fikr/mavzu (kim/nima haqida?)ni ifodalovchi, har doim predlog bilan keluvchi kelishik.', '### 📌 Qoida va Mohiyati
**Предложный падеж** — nomi aytib turganidek, hech qachon predlogsiz ishlatilmaydi! Asosan joylashuv (qayerda?) va fikr obyekti (haqida) uchun xizmat qiladi.

### 📐 Formulalar va Qo''shimchalar
Deyarli barcha jinsdagi so''zlar birlikda **-е** qo''shimchasini oladi:
* **Мужской род:** Undosh + **-е** (*город -> в городе*).
* **Женский род:** *-а/-я* -> **-е** (*комната -> в комнате*). Istisno: *-ия* -> **-ии** (*Россия -> в России*), *-ь* -> **-и** (*площадь -> на площади*).
* **Средний род:** *-о/-е* -> **-е** (*окно -> на окне*). Istisno: *-ие* -> **-ии** (*здание -> в здании*).

### ⏱️ Kalit Predloglar
* **В / На:** Joylashuv (Где?): *в школе, на работе, в Ташкенте*.
* **О / Об / Обо:** Haqida (fikr/suhbat): *думать о будущем, говорить о друге*.
* **При:** Davrida, huzurida: *при университете*.

### 💡 Misollar
1. **Мы живём и учимся в Самарканде.** — *Biz Samarqandda yashaymiz va o''qiymiz.*
2. **Они долго говорили о новом проекте.** — *Ular uzoq vaqt yangi loyiha haqida gaplashishdi.*
3. **Книга лежит на столе.** — *Kitob stol ustida turibdi.*

### ⚠️ Muhim Eslatma
Ba''zi bir bo''g''inli erkak jinsi so''zlari joylashuv ma''nosida urg''uli **-у/-ю** oladi: *в лесу, в саду, в шкафу, на полу, на мосту, в аэропорту*.', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Предложный падеж (O''rin-payt kelishigi - О ком? О чём? Где?)'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Род имён существительных (Otlar jinsi: Мужской, Женский, Средний род)', 'Rus tilida barcha otlarning jinslarga bo''linishi va ularning oxirgi harflariga qarab aniqlanishi.', '### 📌 Qoida va Mohiyati
Rus tilidagi har bir ot 3 ta jinsdan biriga mansub: **Мужской (M.r)**, **Женский (J.r)** yoki **Средний (S.r)**. Jinsni to''g''ri aniqlash fe''llar, sifatlar va kelishiklar moslashuvi uchun kalit sanaladi.

### 📐 Jinsni Aniqlash Qoidalari
1. **Мужской род (Он, этот):**
   * Undosh harf bilan tugaydi: *стол, дом, город, брат*.
   * *-й* bilan tugaydi: *музей, чай, герой*.
   * *-ь* (yumshatish belgisi) bilan tugaydigan ba''zi so''zlar: *день, словарь, рубль*.
2. **Женский род (Она, эта):**
   * *-а* yoki *-я* bilan tugaydi: *книга, мама, земля, песня*.
   * *-ь* bilan tugaydigan ba''zi so''zlar: *ночь, тетрадь, дверь, мать*.
3. **Средний род (Оно, это):**
   * *-о* yoki *-е* bilan tugaydi: *окно, письмо, море, поле*.
   * *-мя* bilan tugaydigan 10 ta so''z: *время, имя, знамя, пламя* va b.

### ⚠️ Istisnolar va Maxsus Holatlar
* Erkak kishini anglatuvchi *-а/-я* bilan tugaydigan so''zlar erkak jinsiga mansub: *папа, дедушка, дядя, мужчина*.
* *Кофе* so''zi an''anaviy ravishda erkak jinsida (*вкусный кофе*).', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Род имён существительных (Otlar jinsi: Мужской, Женский, Средний род)'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Множественное число существительных (Otlarning ko''plik shakli)', 'Birlikdagi otlarni ko''plikka aylantirish qoidalari, maxsus holatlar va unlilar almashinuvi.', '### 📌 Qoida va Mohiyati
Rus tilida otlarni ko''plikka aylantirish ularning jinsi va oxirgi tovushiga bog''liq.

### 📐 Qo''shimchalar
* **Мужской род:**
  * Qattiq undosh + **-ы** (*стол -> столы, документ -> документы*).
  * *г, к, х, ж, ч, ш, щ* dan keyin yoki *-й/-ь* o''rniga **-и** (*парк -> парки, музей -> музеи, словарь -> словари*).
* **Женский род:**
  * *-а* o''rniga **-ы** (*карта -> карты*).
  * 7 ta unli qoidasiga ko''ra yoki *-я/-ь* o''rniga **-и** (*ручка -> ручки, неделя -> недели, тетрадь -> тетради*).
* **Средний род:**
  * *-о* o''rniga **-а** (*окно -> окна, дело -> дела*).
  * *-е* o''rniga **-я** (*море -> моря, здание -> здания*).

### 💡 Noto''g''ri va Maxsus Ko''plik Shakllari
* *друг -> друзья*, *брат -> братья*, *сын -> сыновья*
* *человек -> люди*, *ребёнок -> дети*
* *дом -> дома*, *город -> города*, *глаз -> глаза*, *паспорт -> паспорта* (urg''uli -а)
* Faqat ko''plikda ishlatiladigan otlar: *очки, часы, ножницы, деньги, брюки*.', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Множественное число существительных (Otlarning ko''plik shakli)'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Имена прилагательные и согласование (Sifatlarning moslashuvi)', 'Sifatlarning ot bilan rod, son va kelishikda to''liq grammatik moslashuvi.', '### 📌 Qoida va Mohiyati
Rus tilida sifat doimo o''zi bog''langan otga tobe bo''ladi va ot qaysi jins, son va kelishikda bo''lsa, sifat ham aynan shu shaklni oladi.

### 📐 Bosh Kelishikdagi (И.п.) Qo''shimchalar
* **Мужской род (Какой?):** **-ый / -ий / -ой** (*новый дом, синий костюм, большой стол*).
* **Женский род (Какая?):** **-ая / -яя** (*новая машина, синяя рубашка, хорошая погода*).
* **Средний род (Какое?):** **-ое / -ее** (*новое окно, синее море, хорошее утро*).
* **Множественное число (Какие?):** **-ые / -ие** (*новые книги, синие глаза, хорошие друзья*).

### 💡 Misollar
1. **Это новый студент.** — *Bu yangi talaba (M.r).*
2. **У нас новая квартира.** — *Bizda yangi xonadon bor (J.r).*
3. **Наступило тёплое лето.** — *Iliq yoz boshlandi (S.r).*
4. **Они решают трудные задачи.** — *Ular qiyin masalalarni yechishmoqda (Ko''plik).*

### ⚠️ Muhim Eslatma
Agar sifat qo''shimchasiga urg''u tushsa, erkak jinsida har doim **-ой** bo''ladi: *молодой, дорогой, простой, плохой*.', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Имена прилагательные и согласование (Sifatlarning moslashuvi)'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Краткие формы прилагательных (Sifatlarning qisqa shakli)', 'Kesim vazifasida keluvchi, vaqtinchalik holat yoki xususiyatni bildiruvchi qisqa sifatlar.', '### 📌 Qoida va Mohiyati
Sifatlarning aksariyati to''liq shakldan tashqari qisqa shaklga ham ega. Qisqa sifatlar gapda faqat **kesim (сказуемое)** vazifasida keladi va subyektning ayni damdagi holatini bildiradi.

### 📐 Shakllanishi
* **Мужской род (Каков?):** Nol qo''shimcha (*готов, занят, красив, прав*).
* **Женский род (Какова?):** **-а** (*готова, занята, красива, права*).
* **Средний род (Каково?):** **-о / -е** (*готово, занято, красиво*).
* **Множественное число (Каковы?):** **-ы / -и** (*готовы, заняты, красивы, правы*).

### 💡 Misollar
1. **Я готов к экзамену.** — *Men imtihonga tayyorman.*
2. **Директор сейчас занят.** — *Direktor hozir band.*
3. **Она права.** — *U haq.*
4. **Все билеты проданы.** — *Hamma chiptalar sotilgan.*

### ⚠️ Muhim Eslatma
To''liq sifat doimiy belgini (*умный мальчик*), qisqa sifat esa ko''pincha ayni paytdagi holatni bildiradi (*он сегодня очень весел*).', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Краткие формы прилагательных (Sifatlarning qisqa shakli)'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Спряжение глаголов: I спряжение (Fe''llarning 1-tuslanishi)', 'Fe''llarning shaxs va sonda o''zgarishi: -ать, -ять, -еть bilan tugaydigan fe''llarning tuslanish qoidalari.', '### 📌 Qoida va Mohiyati
Rus tilida fe''llar ikki katta guruhga (tuslanishga) bo''linadi. 1-tuslanishga asosan noaniq shakli (infinitiv) *-ать, -ять, -еть, -овать* bilan tugaydigan fe''llar kiradi. Ularning negizida **е** (yoki **ё**) tovushi ustunlik qiladi.

### 📐 Shaxs Qo''shimchalari (Читать — o''qimoq)
* **Я** чита́**ю** (Men o''qiyman)
* **Ты** чита́**ешь** (Sen o''qiysan)
* **Он / Она** чита́**ет** (U o''qiydi)
* **Мы** чита́**ем** (Biz o''qiymiz)
* **Вы** чита́**ете** (Siz o''qiysiz)
* **Они** чита́**ют** (Ular o''qiydilar)

### 💡 Boshqa Namunalar
* *Знать:* я знаю, ты знаешь, они знают.
* *Работать:* я работаю, ты работаешь, они работают.
* *Понимать:* я понимаю, ты понимаешь, они понимают.
* *-овать* bilan tugaydiganlar (*рисовать*): я рису**ю**, ты рису**ешь**, они рису**ют**.

### ⚠️ Muhim Eslatma
Agar urg''u qo''shimchaga tushsa, *е* harfi *ё* ga aylanadi: *идти -> ты идёшь, он идёт, они идут*.', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Спряжение глаголов: I спряжение (Fe''llarning 1-tuslanishi)'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Спряжение глаголов: II спряжение (Fe''llarning 2-tuslanishi)', 'Fe''llarning 2-tuslanishi: -ить bilan tugaydigan fe''llar va mashhur 11 ta istisno fe''l.', '### 📌 Qoida va Mohiyati
2-tuslanishga odatda infinitivi **-ить** bilan tugaydigan barcha fe''llar (bir nechta istisnolardan tashqari) kiradi. Ularning shaxs qo''shimchalarida **и** tovushi ustunlik qiladi.

### 📐 Shaxs Qo''shimchalari (Говорить — gapirmoq)
* **Я** говор**ю́** (Men gapiraman)
* **Ты** говор**и́шь** (Sen gapirasan)
* **Он / Она** говор**и́т** (U gapiradi)
* **Мы** говор**и́м** (Biz gapiramiz)
* **Вы** говор**и́те** (Siz gapirasiz)
* **Они** говор**я́т** (Ular gapiradilar)

### ⚠️ Mashhur 11 ta Istisno Fe''l (2-tuslanishga kiradi!)
Quyidagi fe''llar *-ать/-еть* bilan tugasa ham, 2-tuslanish bo''yicha tuslanadi:
1. **4 ta fe''l (-ать):** *гнать, дышать, держать, слышать*.
2. **7 ta fe''l (-еть):** *смотреть, видеть, ненавидеть, терпеть, обидеть, вертеть, зависеть*.
*(Masalan: он видит, они слышат, мы смотрим).*

*Брить, стелить* fe''llari esa aksincha 1-tuslanishga kiradi (*бреет, стелет*).', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Спряжение глаголов: II спряжение (Fe''llarning 2-tuslanishi)'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Прошедшее время глаголов (Fe''llarning o''tgan zamoni)', 'Fe''llarning o''tmishda sodir bo''lgan harakatini ifodalash: rod va son bo''yicha -л, -ла, -ло, -ли qo''shimchalari.', '### 📌 Qoida va Mohiyati
Rus tilida fe''llarning o''tgan zamon shakli shaxsga qarab emas, balki subyektning **jinsi (rod)** va **soni**ga qarab yasaladi.

### 📐 Qo''shimchalar
Infinitivdagi *-ть* tushirib qoldirilib, quyidagi qo''shimchalar ulanadi:
* **Мужской род:** **-л** (*Он читал, работал, говорил*).
* **Женский род:** **-ла** (*Она читала, работала, говорила*).
* **Средний род:** **-ло** (*Солнце светило, время прошло*).
* **Множественное число:** **-ли** (*Мы читали, они работали, вы говорили*).

### 💡 Istisno va Noaniq O''tgan Zamon Shakllari
* *Нести -> нёс, несла, несли*
* *Умереть -> умер, умерла, умерли*
* *Мочь -> мог, могла, могли*
* *Идти -> шёл, шла, шло, шли* (Tubdan o''zgaradi!)

### ⚠️ Muhim Eslatma
*Я* va *Ты* olmoshlarida so''zlovchining jinsiga qaraladi: erkak kishi *Я читал*, ayol kishi *Я читала* deydi.', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Прошедшее время глаголов (Fe''llarning o''tgan zamoni)'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Будущее время глаголов: простое и сложное (Kelasi zamon shakllari)', 'Oddiy (Tugallangan fe''llar bilan) va murakkab (быть + infinitiv) kelasi zamonning qo''llanilishi.', '### 📌 Qoida va Mohiyati
Rus tilida kelasi zamon 2 xil yo''l bilan yasaladi:
1. **Сложное будущее (Murakkab kelasi zamon):** Faqat Davomli fe''llar (НСВ) bilan yasaladi. Harakatning jarayonini bildiradi.
2. **Простое будущее (Oddiy kelasi zamon):** Faqat Tugallangan fe''llar (СВ) bilan yasaladi. Harakatning natijasini bildiradi.

### 📐 Formulalar
* **Murakkab kelasi zamon:** `быть (буду, будешь, будет, будем, будете, будут) + Инфинитив (НСВ)`
  * *Я буду читать эту книгу завтра весь вечер.* (Men ertaga butun oqshom bu kitobni o''qib o''tiraman).
* **Oddiy kelasi zamon:** `Tugallangan fe''l (СВ) hozirgi zamon kabi tuslanadi`
  * *Я прочитаю эту книгу до конца.* (Men bu kitobni oxirigacha o''qib tugataman).

### 💡 Misollar
1. **Мы будем учиться.** — *Biz o''qiymiz (jarayon).*
2. **Мы сдадим экзамен.** — *Biz imtihonni topshiramiz (aniq natija).*', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Будущее время глаголов: простое и сложное (Kelasi zamon shakllari)'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Виды глаголов: Несовершенный и Совершенный вид (НСВ vs СВ)', 'Davomli/takroriy harakat (НСВ - Что делать?) va bir martalik tugallangan natijali harakat (СВ - Что сделать?).', '### 📌 Qoida va Mohiyati
Rus tilidagi har bir fe''l ikki ko''rinishdan (vid) biriga tegishli:
* **Несовершенный вид (НСВ - Nomi tugallanmagan):** Savoli: *Что делать?* Harakatning jarayoni, takrorlanishi, doimiyligi yoki odatiyligini bildiradi.
* **Совершенный вид (СВ - Tugallangan):** Savoli: *Что сделать?* Harakatning natijasi, to''liq tugallangani yoki bir martalik ekanligini bildiradi.

### 📐 Juftliklar Yasash Usullari
1. **Old qo''shimcha (pristavka) orqali:** *читать -> прочитать*, *писать -> написать*, *делать -> сделать*.
2. **Suffiks orqali:** *решать -> решить*, *открывать -> открыть*, *понимать -> понять*.
3. **Har xil o''zaklar:** *говорить -> сказать*, *брать -> взять*, *класть -> положить*.

### 💡 Misollar
* **НСВ:** *Я писал письмо 2 часа.* (Men 2 soat xat yozdim — jarayon).
* **СВ:** *Я написал письмо и отправил его.* (Men xatni yozib bo''ldim va jo''natdim — natija).

### ⚠️ Muhim Eslatma
СВ fe''llarining hozirgi zamoni (настоящее время) umuman bo''lmaydi! Ularning tuslangan shakli darhol kelasi zamon ma''nosini beradi.', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Виды глаголов: Несовершенный и Совершенный вид (НСВ vs СВ)'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Глаголы движения без приставок (Harakat fe''llari: Идти/Ходить, Ехать/Ездить)', 'Bir yo''nalishli (однонаправленные) va ko''p yo''nalishli/takroriy (разнонаправленные) harakat fe''llari.', '### 📌 Qoida va Mohiyati
Rus tilida harakat fe''llari o''ziga xos tizimga ega. Pristavkasiz harakat fe''llari juft-juft bo''lib keladi:

### 📐 Asosiy Juftliklar
1. **Пишком (Piyoda):**
   * **Идти** — ayni damda bir tomonga qarab piyoda ketayotgan bo''lish (*Я сейчас иду на работу*).
   * **Ходить** — har doim, takroriy yoki borib-kelish harakati (*Я каждый день хожу на работу*).
2. **Транспортом (Transportda):**
   * **Ехать** — ayni damda bir tomonga transportda ketayotgan bo''lish (*Мы едем в Самарканд*).
   * **Ездить** — doimiy yoki takroriy transportdagi qatnov (*Они часто ездят за границу*).

### 💡 Boshqa Juftliklar
* *Бежать / Бегать* (yugurmoq)
* *Лететь / Летать* (uchmoq)
* *Плыть / Плавать* (suzmoq)
* *Нести / Носить* (qo''lda ko''tarib bormoq)
* *Везти / Возить* (transportda olib bormoq)

### ⚠️ Muhim Eslatma
O''tgan zamonda borib-kelganlik ma''nosida *Ходить / Ездить* ishlatiladi: *Вчера я ходил в музей* (Kecha muzeyga borib keldim).', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Глаголы движения без приставок (Harakat fe''llari: Идти/Ходить, Ехать/Ездить)'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Глаголы движения с приставками (Pristavkali harakat fe''llari)', 'По-, при-, у-, в-, вы-, под-, от-, до-, пере- pristavkalari orqali harakat yo''nalishining o''zgarishi.', '### 📌 Qoida va Mohiyati
Harakat fe''llariga turli pristavkalar qo''shilganda ularning ma''nosi aniq yo''nalish kasb etadi:

### 📐 Asosiy Pristavkalar Ma''nolari
* **По- :** Harakatning boshlanishi (*Он пошёл в магазин* — U do''konga yo''l oldi).
* **При- :** Yetib kelish (*Поезд прибыл, друг пришёл ко мне*).
* **У- :** Jo''nab ketish, uzoqlashish (*Отец уехал в командировку*).
* **В- (Во-) :** Ichkariga kirish (*Войти в комнату*).
* **Вы- :** Tashqariga chiqish (*Выйти из здания*).
* **Под- :** Yaqinlashish (*Подойти к окну*).
* **От- :** Uzoqlashish, chekinish (*Отойти от дороги*).
* **До- :** Biror nuqtagacha yetib borish (*Доехать до вокзала*).
* **Пере- :** Ko''chani/chegarani kesib o''tish (*Перейти улицу*).

### 💡 Misollar
1. **Самолёт прилетел вовремя.** — *Samolyot o''z vaqtida uchib keldi.*
2. **Осторожно переходите дорогу!** — *Yo''lni ehtiyotkorlik bilan kesib o''ting!*', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Глаголы движения с приставками (Pristavkali harakat fe''llari)'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Возвратные глаголы на -ся / -сь (O''zlik fe''llari)', 'O''ziga qaratilgan harakat, o''zaro harakat, majhul nisbat va doimiy xususiyatlarni bildiruvchi fe''llar.', '### 📌 Qoida va Mohiyati
Oxirida **-ся** yoki **-сь** qo''shimchasi bo''lgan fe''llar o''zlik fe''llari deyiladi.
* Unli tovushdan keyin: **-сь** (*учусь, занимаюсь*).
* Undosh tovushdan keyin: **-ся** (*учится, занимается*).

### 📐 Asosiy Ma''no Guruhlari
1. **O''ziga qaratilgan harakat (Harakat subyektning o''ziga):**
   * *Умываться* (yuvinmoq), *одеваться* (kiyinmoq), *бриться* (soqol olmoq).
2. **O''zaro birgalikdagi harakat:**
   * *Встречаться* (uchrashmoq), *целоваться* (o''pishmoq), *обниматься* (quchoqlashmoq).
3. **Doimiy xususiyat yoki holat:**
   * *Собака кусается* (It qopadi), *Крапива жжётся* (G''ozdum kuydiradi).
4. **Ichki ruhiy-hissiy holat:**
   * *Радоваться* (quvonmoq), *бояться* (qo''rqmoq), *смеяться* (kulmoq).

### 💡 Misollar
1. **Я просыпаюсь в 7 утра и быстро одеваюсь.** — *Men ertalab soat 7 da uyg''onaman va tez kiyinaman.*
2. **Где вы познакомились?** — *Siz qayerda tanishgansiz?*', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Возвратные глаголы на -ся / -сь (O''zlik fe''llari)'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Повелительное наклонение (Fe''lning buyruq mayli: -и, -й, -ьте)', 'Iltimos, buyruq, maslahat yoki chaqiriqni ifodalash: ''Ты'' va ''Вы'' shakllari.', '### 📌 Qoida va Mohiyati
Buyruq mayli suhbatdoshga biror ish-harakatni bajarishni buyurish, iltimos qilish yoki maslahat berish uchun ishlatiladi.

### 📐 Yasash Qoidalari (Hozirgi zamon negizidan olinadi)
1. **Negiz undosh bilan tugasa va urg''u qo''shimchaga tushsa -> -и / -ите:**
   * *Говорить -> говорят -> Говори́! / Говори́те!*
   * *Писать -> пишут -> Пиши́! / Пиши́те!*
2. **Negiz unli bilan tugasa -> -й / -йте:**
   * *Читать -> читают -> Чита́й! / Чита́йте!*
   * *Пить -> пьют -> Пей! / Пе́йте!*
3. **Negiz undosh bilan tugasa va urg''u o''zakda bo''lsa -> -ь / -ьте:**
   * *Забыть -> забудут -> Забу́дь! / Забу́дьте!*
   * *Готовить -> готовят -> Гото́вь! / Гото́вьте!*

### 💡 Misollar
1. **Пожалуйста, повторите ещё раз.** — *Iltimos, yana bir bor takrorlang.*
2. **Не волнуйся, всё будет хорошо.** — *Xavotir olma, hammasi yaxshi bo''ladi.*', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Повелительное наклонение (Fe''lning buyruq mayli: -и, -й, -ьте)'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Условное (сослагательное) наклонение (Shart va istak mayli: частица ''бы'')', 'Harakatning shartli yoki orzu-istakdagi ehtimolini ifodalash: O''tgan zamon fe''li + ''бы''.', '### 📌 Qoida va Mohiyati
Ushbu mayl ma''lum bir shart bajarilgandagina amalga oshishi mumkin bo''lgan harakatlarni yoki amalga oshmagan orzu-istaklarni ifodalaydi.

### 📐 Formula
`Fe''lning o''tgan zamon shakli (-л, -ла, -ло, -ли) + ''бы'' yuklamasi`

### 💡 Misollar
1. **Если бы у меня было время, я бы помог тебе.** — *Agar menda vaqt bo''lganida, men senga yordam bergan bo''lardim.*
2. **Я хотел бы заказать кофе.** — *Men qahva buyurtma qilmoqchi edim (xushmuomalalik istagi).*
3. **Мы бы с удовольствием поехали с вами.** — *Biz siz bilan bajonidil borgan bo''lardik.*

### ⚠️ Muhim Eslatma
*Бы* yuklamasi fe''ldan oldin ham, keyin ham kelishi mumkin. Shart gaplarda *если бы* har doim birga ishlatiladi.', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Условное (сослагательное) наклонение (Shart va istak mayli: частица ''бы'')'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Причастия: действительные и страдательные (Sifatdoshlar)', 'Fe''l va sifat xususiyatlarini o''zida jamlagan harakatdagi (-ущ/-ющ, -вш) va majhul (-ем/-им, -нн/-т) sifatdoshlar.', '### 📌 Qoida va Mohiyati
**Причастие (Sifatdosh)** — narsa yoki shaxsning harakat orqali ifodalangan belgisini bildiradi (Qanday? savoliga javob beradi).

### 📐 Turlari va Suffikslari
1. **Действительные (Aniq nisbat - subyektning o''zi bajaradi):**
   * Hozirgi zamon: **-ущ- / -ющ-** (1-tusl.), **-ащ- / -ящ-** (2-tusl.) (*читающий студент* — o''qiyotgan talaba, *говорящий человек*).
   * O''tgan zamon: **-вш- / -ш-** (*прочитавший книгу* — kitobni o''qib bo''lgan, *живший в городе*).
2. **Страдательные (Majhul nisbat - harakat narsaning ustida bajariladi):**
   * Hozirgi zamon: **-ем- / -им-** (*любимая песня* — sevimli qo''shiq).
   * O''tgan zamon: **-нн- / -енн- / -т-** (*построенный дом* — qurilgan uy, *открытая дверь* — ochilgan eshik).

### 💡 Misollar
1. **Студент, читающий книгу, мой брат.** — *Kitob o''qiyotgan talaba — mening ukam.*
2. **Это письмо, написанное моим отцом.** — *Bu otam tomonidan yozilgan xat.*', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Причастия: действительные и страдательные (Sifatdoshlar)'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Деепричастия (Ravishdoshlar: -а/-я, -в/-вши)', 'Asosiy harakatga qo''shimcha tarzda bajariladigan ikkinchi darajali harakatni bildiruvchi o''zgarmas shakl.', '### 📌 Qoida va Mohiyati
**Деепричастие (Ravishdosh)** — fe''l va ravish xususiyatlarini o''zida jamlagan bo''lib, asosiy fe''l bildirayotgan harakat qanday, qay tarzda yoki qachon bajarilayotganini ko''rsatadi.

### 📐 Turlari va Shakllanishi
1. **Несовершенный вид (НСВ - Bir vaqtning o''zida davom etayotgan harakat):**
   * Hozirgi zamon negizi + **-а / -я**
   * *Читать -> читают -> чита́я* (o''qiy turib)
   * *Говорить -> говорят -> говоря́* (gapira turib)
2. **Совершенный вид (СВ - Asosiy harakatdan oldin yakunlangan harakat):**
   * Infinitiv negizi + **-в / -вши / -ши**
   * *Прочитать -> прочита́в* (o''qib bo''lib)
   * *Посмотреть -> посмотре́в* (qarab bo''lib)

### 💡 Misollar
1. **Слушая музыку, он делал домашнее задание.** — *Musiqa tinglay turib, u uyga vazifasini bajardi.*
2. **Закончив работу, мы пошли домой.** — *Ishni tugatib, biz uyga ketdik.*

### ⚠️ Muhim Eslatma
Asosiy fe''lning egasi bilan ravishdoshning egasi bitta shaxs bo''lishi shart!', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Деепричастия (Ravishdoshlar: -а/-я, -в/-вши)'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Безличные предложения и слова состояния (Shaxssiz gaplar)', 'Grammatik egasi bo''lmagan, tabiat hodisalari, insonning ruhiy/jismoniy holati va modal ma''nolarni ifodalovchi gaplar.', '### 📌 Qoida va Mohiyati
**Безличные предложения (Shaxssiz gaplar)** — gapda grammatik ega (Именительный падеж) bo''lmaydi. Harakat yoki holat mustaqil tarzda sodir bo''ladi.

### 📐 Asosiy Turlari
1. **Insonning jismoniy yoki ruhiy holati:** `Shaxs (Дательный падеж) + Holat so''zi`
   * *Мне холодно.* (Menga sovuq).
   * *Ему грустно.* (Unga g''amgin).
   * *Нам весело.* (Bizga quvnoq).
2. **Tabiat hodisalari:**
   * *На улице холодно.* (Ko''chada sovuq).
   * *Темнеет.* (Qorong''i tushyapti).
   * *Вчера шел дождь.* (Kecha yomg''ir yog''di).
3. **Modal so''zlar (kerak, mumkin, mumkin emas):**
   * *Нужно / Надо* (kerak): *Мне нужно идти.*
   * *Можно* (mumkin): *Здесь можно курить?*
   * *Нельзя* (mumkin emas/taqiqlangan): *Здесь нельзя парковаться.*

### 💡 Misollar
1. **Мне пора домой.** — *Menga uyga ketish vaqti bo''ldi.*
2. **Тебе не кажется это странным?** — *Senga bu g''alati tuyulmayaptimi?*', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Безличные предложения и слова состояния (Shaxssiz gaplar)'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Конструкция владения: У меня есть / У меня нет (Egalik ifodalash)', 'Rus tilida biror narsaga egalik qilish (''bor'') va yo''qlikni (''yo''q'') ifodalash tuzilmasi.', '### 📌 Qoida va Mohiyati
Rus tilida ''Menda bor'' yoki ''Menda yo''q'' degan ma''no inglizcha *I have* kabi emas, balki *У меня есть* konstruksiyasi orqali ifodalanadi.

### 📐 Formulalar
* **Egalik (Bor):** `У + Kimda? (Родительный падеж) + есть + Narsa (Именительный падеж)`
  * *У меня есть машина.* (Menda mashina bor).
  * *У брата есть вопрос.* (Akamda savol bor).
* **Inkor (Yo''q):** `У + Kimda? (Родительный падеж) + нет + Narsa (Родительный падеж)`
  * *У меня нет машины.* (Menda mashina yo''q).
  * *У него нет времени.* (Unda vaqt yo''q).

### ⏱️ O''tgan va Kelasi Zamon
* O''tgan zamon: *У меня был брат (M.r) / была машина (J.r) / было время (S.r) / были деньги (Ko''plik).*
* Inkor o''tgan zamon: *У меня не было времени / машины / денег (har doim не было + Р.п.).*
* Kelasi zamon: *У меня будет дом / будут друзья.*
* Inkor kelasi zamon: *У меня не будет времени (har doim не будет + Р.п.).*', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Конструкция владения: У меня есть / У меня нет (Egalik ifodalash)'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Количественные числительные с существительными (Sanoq sonlar va otlar)', '1, 2-4 va 5+ sonlaridan keyin otlarning kelishik shakllarining o''zgarish qonuniyati.', '### 📌 Qoida va Mohiyati
Rus tilida sonlardan keyin otlarning qo''llanilishi dunyodagi eng o''ziga xos qoidalardan biridir:

### 📐 Asosiy Qoidalar
1. **1 soni bilan:** Ot **Именительный падеж birlikda** turadi.
   * *1 стол, 1 минута, 1 окно, 21 день.*
2. **2, 3, 4 sonlari bilan (va oxiri 2, 3, 4 bilan tugaydigan murakkab sonlar):** Ot **Родительный падеж birlikda** turadi.
   * *2 стола, 3 минуты, 4 окна, 22 студента.*
3. **5 dan 20 gacha bo''lgan sonlar bilan (va 0, 5-9 bilan tugaydiganlar):** Ot **Родительный падеж ko''plikda** turadi.
   * *5 столов, 10 минут, 20 окон, 50 рублей.*

### 💡 Misollar
1. **У меня один брат и две сестры.** — *Mening bir akam va ikki opam bor.*
2. **Фильм длится два часа.** — *Film ikki soat davom etadi.*
3. **В группе учится пятнадцать студентов.** — *Guruhda o''n besh nafar talaba o''qiydi.*

### ⚠️ Muhim Eslatma
*11, 12, 13, 14* sonlari istisno bo''lib, ulardan keyin har doim ko''plik keladi: *11 рублей, 14 дней* (chunki bular 11-19 oralig''iga kiradi).', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Количественные числительные с существительными (Sanoq sonlar va otlar)'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Порядковые числительные (Tartib sonlar: первый, второй...)', 'Tartib sonlarning sifatlar kabi rod, son va kelishikda o''zgarishi va sana aytish qoidalari.', '### 📌 Qoida va Mohiyati
Tartib sonlar narsalarning sanoqdagi tartibini bildiradi (Какой? Qaysi? Nechanchi?). Ular xuddi sifatlar kabi rod, son va kelishikda to''liq o''zgaradi.

### 📐 Boshlang''ich Shakllar
* 1-й: *пе́рвый, пе́рвая, пе́рвое, пе́рвые*
* 2-й: *второ́й, втора́я, второ́е, вторы́е*
* 3-й: *тре́тий, тре́тья, тре́тье, тре́тьи* (maxsus yumshoq qo''shimcha)
* 4-й: *четвёртый*
* 5-й: *пя́тый*
* 10-й: *деся́тый*

### ⏱️ Sana va Yil Aytish
* **Bugun qaysi sana? (Какое сегодня число?):** `Именительный падеж (Средний род) + Oy (Родительный падеж)`
  * *Сегодня первое мая.* (Bugun birinchi may).
* **Qachon? (Какого числа?):** `Родительный падеж`
  * *Я родился пятого октября.* (Men beshinchi oktabrda tug''ilganman).', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Порядковые числительные (Tartib sonlar: первый, второй...)'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Степени сравнения прилагательных и наречий (Qiyosiy va orttirma daraja)', 'Sifat va ravishlarning oddiy, qiyosiy (-ее/-ей) va orttirma (самый) darajalari.', '### 📌 Qoida va Mohiyati
Sifatlar va ravishlar narsa-buyumlarning belgilarini bir-biriga taqqoslash uchun darajalarga ega:

### 📐 1. Сравнительная степень (Qiyosiy daraja - ''...roq'')
* **Oddiy usul:** Sifat negiziga **-ее (-ей)** qo''shiladi:
  * *красивый -> красивее* (chiroyliroq)
  * *быстрый -> быстрее* (tezroq)
  * *трудный -> труднее* (qiyinroq)
* **Noto''g''ri o''zaklar:**
  * *хороший -> лучше* (yaxshiroq)
  * *плохой -> хуже* (yomonroq)
  * *большой -> больше* (kattaroq)
  * *маленький -> меньше* (kichikroq)
* **Tahliliy usul:** `более / менее + to''liq sifat` (*более удобный*).

### 📐 2. Превосходная степень (Orttirma daraja - ''eng...'')
* `самый + to''liq sifat`
  * *самый умный студент* (eng aqlli talaba)
  * *самая высокая гора* (eng baland tog'')
  * *самое лучшее решение* (eng yaxshi qaror)

### 💡 Misollar
1. **Этот дом выше, чем тот.** — *Bu uy anavisiga qaraganda balandroq.*
2. **Москва больше Ташкента.** — *Moskva Toshkentdan kattaroq.*', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Степени сравнения прилагательных и наречий (Qiyosiy va orttirma daraja)'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Предлоги места: В, На, Из, С, К, От (O''rin va yo''nalish predloglari)', 'Qayerda (Где?), qayerga (Куда?) va qayerdan (Откуда?) so''roqlariga mos predloglar juftligi.', '### 📌 Qoida va Mohiyati
Rus tilida o''rin va yo''nalish bildiruvchi predloglar qat''iy o''zaro juftlik tizimiga ega:

### 📐 Juftliklar Tizimi
| Joylashuv (Где? П.п.) | Yo''nalish (Куда? В.п.) | Qaytish (Откуда? Р.п.) |
| :--- | :--- | :--- |
| **В** школе / банке | **В** школу / банк | **ИЗ** школы / банка |
| **НА** работе / вокзале | **НА** работу / вокзал | **С** работы / вокзала |
| **У** врача (huzurida) | **К** врачу (huzuriga) | **ОТ** врача (huzuridan) |

### 💡 Muhim Qoidalar
* **В / ИЗ:** Yopiq binolar, mamlakatlar, shaharlar uchun (*в комнату -> из комнаты, в Узбекистан -> из Узбекистана*).
* **НА / С:** Ochiq maydonlar, orollar, tadbirlar va ish faoliyati uchun (*на стадион -> со стадиона, на концерт -> с концерта, на фабрику -> с фабрики*).

### 💡 Misollar
1. **Он пошел в банк, а потом вернулся из банка.** — *U bankka bordi, so''ngra bankdan qaytdi.*
2. **Я сейчас на почте, скоро приду с почты.** — *Men hozir pochtadaman, tez orada pochtadan boraman.*', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Предлоги места: В, На, Из, С, К, От (O''rin va yo''nalish predloglari)'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Предлоги времени: В, Через, Назад, До, После, Во время (Vaqt predloglari)', 'Vaqt muddatlari, davomiyligi, oldin/keyin va vaqt oralig''ini ifodalovchi predloglar.', '### 📌 Qoida va Mohiyati
Vaqt munosabatlarini aniq ifodalash uchun qo''llaniladigan predloglar:

### 📐 Asosiy Predloglar
1. **В + Винительный падеж:** Soat, hafta kunlari uchun:
   * *в два часа* (soat ikkida), *в понедельник* (dushanba kuni).
2. **Через + Винительный падеж:** Qancha vaqtdan keyin:
   * *через час* (bir soatdan keyin), *через два дня* (ikki kundan so''ng).
3. **... Назад (Винительный падеж):** Qancha vaqt oldin:
   * *час назад* (bir soat avval), *три года назад* (uch yil oldin).
4. **До + Родительный падеж:** ...gacha, oldin:
   * *до урока* (darsgacha), *до вечера* (kechgacha).
5. **После + Родительный падеж:** ...dan keyin:
   * *после работы* (ishdan keyin), *после ужина* (kechki ovqatdan so''ng).
6. **Во время + Родительный падеж:** ...davomida:
   * *во время урока* (dars davomida).

### 💡 Misollar
1. **Мы встретимся через двадцать минут.** — *Biz yigirma daqiqadan so''ng uchrashamiz.*
2. **Я приехал в город два года назад.** — *Men shaharga ikki yil avval kelganman.*', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Предлоги времени: В, Через, Назад, До, После, Во время (Vaqt predloglari)'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Отрицательные местоимения и наречия (Inkor olmosh va ravishlari)', 'Никто, ничто, никогда, нигде, никуда va inkor gaplardagi qo''shaloq inkor qoidasi.', '### 📌 Qoida va Mohiyati
Rus tilida inkor so''zlar qatnashgan gaplarda **qo''shaloq inkor (двойное отрицание)** qoidasi amal qiladi: gapda ham *ни-* so''zi, ham fe''l oldida *не* bo''lishi shart!

### 📐 Asosiy Inkor So''zlari
* **Никто́** — Hech kim (*Никто не знает* — Hech kim bilmaydi).
* **Ничто́** — Hech narsa (*Ничто не вечно* — Hech narsa abadiy emas).
* **Никогда́** — Hech qachon (*Я никогда не курил* — Men hech qachon chekmaganman).
* **Нигде́** — Hech qayerda (Где?): *Мы нигде его не нашли.*
* **Никуда́** — Hech qayerga (Куда?): *Я сегодня никуда не пойду.*
* **Никако́й** — Hech qanday: *У нас нет никаких проблем.*

### ⚠️ Predlog bilan kelganda (Ajralish qoidasi)
Agar inkor olmoshiga predlog qo''shilsa, predlog olmoshning o''rtasiga tushadi va 3 ta alohida so''z bo''lib yoziladi:
* *Ни с кем* (hech kim bilan)
* *Ни о ком* (hech kim haqida)
* *Ни у кого* (hech kimda)
* *Ни о чём* (hech narsa haqida)

### 💡 Misollar
1. **Я ни с кем об этом не говорил.** — *Men bu haqda hech kim bilan gaplashmadim.*
2. **Здесь ничего нет.** — *Bu yerda hech narsa yo''q.*', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Отрицательные местоимения и наречия (Inkor olmosh va ravishlari)'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Неопределённые местоимения с частицами -то, -нибудь (Noaniqlik olmoshlari)', 'Aniqlik darajasiga ko''ra farqlanuvchi qo''shimchalar: -то (aniq, lekin noma''lum) vs -нибудь (ixtiyoriy, farqsiz).', '### 📌 Qoida va Mohiyati
Noaniqlik olmoshlari shaxs, narsa yoki belgi aniq ma''lum bo''lmaganda ishlatiladi:

### 📐 -то vs -нибудь Farqi
1. **-то (So''zlovchiga noma''lum, lekin obyektiv mavjud bo''lgan narsa):**
   * *Кто-то звонил.* (Kimdir qo''ng''iroq qildi — aniq kimdir bor, lekin kimligini bilmayman).
   * *Где-то здесь.* (Qayerdadir shu yerda).
   * *Что-то случилось.* (Nimanadir sodir bo''ldi).
2. **-нибудь (Ixtiyoriy, mutlaqo farqsiz, kelasi zamon yoki so''roq gaplarda):**
   * *Кто-нибудь знает ответ?* (Kimdir biror javobni biladimi? — farqsiz kim bo''lsa ham).
   * *Купи что-нибудь к чаю.* (Choyga biror narsa sotib ol — farqi yo''q nima bo''lsa ham).
   * *Пойдём куда-нибудь вечером?* (Kechqurun biror joyga boramizmi?).

### 💡 Misollar
1. **Тебе кто-то оставил эту записку.** — *Senga kimdir bu xatni qoldirdi.*
2. **Если кто-нибудь спросит меня, скажи, что я на встрече.** — *Agar kimdir meni so''rasa, uchrashuvdaman deb ayt.*', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Неопределённые местоимения с частицами -то, -нибудь (Noaniqlik olmoshlari)'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Сложноподчинённые предложения с союзом ''который'' (Qo''shma gaplar)', 'Bosh gapdagi otni izohlovchi ''который'' bog''lovchi so''zining kelishik, rod va sonda to''g''ri qo''llanilishi.', '### 📌 Qoida va Mohiyati
**Который (qaysiki / -gan)** — bosh gapdagi otni izohlab keluvchi eng asosiy bog''lovchi so''zdir.
* Uning **jinsi va soni** o''zi izohlayotgan bosh gapdagi otga qarab tanlanadi.
* Uning **kelishigi** esa ergash gapdagi o''z sintaktik roliga qarab tanlanadi.

### 📐 Misollar orqali Tahlil
1. **Вот дом, который построил мой дедушка.**
   * *Дом* (M.r) -> *который* (M.r, tushum kelishigida jonsiz = который).
2. **Девушка, с которой мы познакомились, учится здесь.**
   * *Девушка* (J.r) -> ergash gapda ''bilan'' ma''nosida Творительный падеж -> *с которой*.
3. **Книга, о которой все говорят, очень интересная.**
   * *Книга* (J.r) -> ergash gapda ''haqida'' ma''nosida Предложный падеж -> *о которой*.
4. **Люди, которым нужна помощь.**
   * *Люди* (Ko''plik) -> ergash gapda ''kimga kerak'' ma''nosida Дательный падеж -> *которым*.

### ⚠️ Muhim Eslatma
*Который* qatnashgan ergash gap har doim bosh gapdan vergul (,) bilan ajratiladi.', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Сложноподчинённые предложения с союзом ''который'' (Qo''shma gaplar)'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Модальные конструкции: должен, обязан, вынужден, мочь (Modallik)', 'Majburiyat, imkoniyat, ruxsat va qat''iy talabni ifodalovchi qisqa sifat va fe''llar.', '### 📌 Qoida va Mohiyati
Modallik so''zlovchining ish-harakatga bo''lgan munosabatini (majburiyat, xohish, ehtimollik) ifodalaydi.

### 📐 Asosiy Konstruksiyalar
1. **Должен (kerak / majbur):** Subyektning jinsiga moslashadi:
   * *Он должен прийти.* (U kelishi kerak - M.r).
   * *Она должна учиться.* (U o''qishi kerak - J.r).
   * *Они должны помочь.* (Ular yordam berishlari kerak - Ko''plik).
2. **Мочь (qila olmoq / qodir bo''lmoq):**
   * *Я могу, ты можешь, они могут.*
   * *Я могу говорить по-русски.* (Men ruscha gapira olaman).
3. **Вынужден (majbur bo''lmoq - sharoit taqozosi bilan):**
   * *Я вынужден согласиться.* (Men rozi bo''lishga majburman).
4. **Обязан (burchli / qat''iy majbur):**
   * *Каждый гражданин обязан соблюдать закон.*

### 💡 Misollar
1. **Ты не должен так переживать.** — *Sen bunchalik kuyunmasliging kerak.*
2. **Мы можем встретиться завтра утром.** — *Biz ertaga ertalab uchrasha olamiz.*', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Модальные конструкции: должен, обязан, вынужден, мочь (Modallik)'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Притяжательные местоимения (Egalik olmoshlari: мой, твой, наш, ваш, его, её, их)', 'Buyum yoki shaxsning kimga tegishli ekanligini ifodalovchi egalik olmoshlari va ularning o''zgarishi.', '### 📌 Qoida va Mohiyati
Egalik olmoshlari buyum kimga tegishli ekanligini bildiradi (Чей? Чья? Чьё? Чьи?).

### 📐 1. O''zgaruvchi Egalik Olmoshlari
Ular otning jinsi va soniga qarab o''zgaradi:
* **Mening:** *мой (M.r), моя (J.r), моё (S.r), мои (Ko''plik)*
* **Sening:** *твой, твоя, твоё, твои*
* **Bizning:** *наш, наша, наше, наши*
* **Sizning:** *ваш, ваша, ваше, ваши*
* **O''zining:** *свой, своя, своё, свои*

### 📐 2. O''zgarmas Egalik Olmoshlari (3-shaxs)
Uchinchi shaxs egalik olmoshlari hech qachon, hech qanday kelishik yoki jinsda **o''zgarmaydi**:
* **Uning (erkak kishi / o''rta jins):** **его** (*его дом, его машина, его друзья*).
* **Uning (ayol kishi):** **её** (*её брат, её книга, её дети*).
* **Ularning:** **их** (*их работа, их семья, их планы*).

### 💡 Misollar
1. **Это мой паспорт и моя сумка.** — *Bu mening pasportim va mening sumkam.*
2. **Где живут его родители?** — *Uning ota-onasi qayerda yashaydi?*
3. **Она взяла свою книгу.** — *U o''z kitobini oldi.*', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Притяжательные местоимения (Egalik olmoshlari: мой, твой, наш, ваш, его, её, их)'
);

INSERT INTO "GrammarContexts" ("LanguageId", "Name", "Description", "Content", "CreatedAt")
SELECT 3, 'Прямая и косвенная речь (Ko''chirma va o''zlashtirma gaplar)', 'Birovning nutqini o''zgarishsiz (qo''shtirnoq ichida) yoki mazmunan (что, чтобы, ли yordamida) yetkazish.', '### 📌 Qoida va Mohiyati
Nutqni yetkazishning ikki usuli mavjud:
1. **Прямая речь (Ko''chirma gap):** Muallif gapidan keyin ikki nuqta va qo''shtirnoq bilan so''zma-so''z beriladi:
   * *Учитель сказал: «Завтра будет тест».*
2. **Косвенная речь (O''zlashtirma gap):** Boshqa shaxs tilidan mazmunan bayon qilinadi:

### 📐 Ko''chirish Qoidalari
* **Darak gaplar uchun -> ''что'':**
  * *Он сказал: «Я занят». -> Он сказал, **что** он занят.*
* **Buyruq yoki iltimos uchun -> ''чтобы'' + o''tgan zamon fe''li:**
  * *Врач сказал: «Пейте воду». -> Врач сказал, **чтобы** я пил воду.*
* **So''roq gaplar (savol so''zsiz) uchun -> ''ли'' yuklamasi:**
  * *Он спросил: «Ты придёшь?» -> Он спросил, приду **ли** я.*
* **So''roq gaplar (savol so''zi bor) uchun -> savol so''zining o''zi bog''lovchi bo''ladi:**
  * *Она спросила: «Где ты живёшь?» -> Она спросила, **где** я живу.*

### 💡 Misollar
1. **Друг попросил, чтобы я помог ему.** — *Do''stim unga yordam berishimni iltimos qildi.*
2. **Я не знаю, будет ли завтра урок.** — *Men ertaga dars bo''ladimi-yo''qmi bilmayman.*', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM "GrammarContexts" WHERE "LanguageId" = 3 AND "Name" = 'Прямая и косвенная речь (Ko''chirma va o''zlashtirma gaplar)'
);

COMMIT;
