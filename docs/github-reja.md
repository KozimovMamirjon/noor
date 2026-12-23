# noor'ni GitHub'ga joylash rejasi

Maqsad: Windows va Mac uchun noor hub (toopla, ooqi va keyingi ilovalar bilan). Dasturlashni bilmagan odam ham faylni yuklab, ikki marta bosib o'rnata olsin. Yangi ilova qo'shilganda yoki yangilanganda GitHub'dagi ham yangilanadi.

## Foydalanuvchidan javob kutilyapti (2026-12-22)
- [ ] GitHub akkaunti va kirish (parol yoki kalitni Claude yozmaydi, foydalanuvchi o'zi kiradi)
- [ ] Ochiq (public) yoki yopiq (private) repo
- [ ] Yuklab olishga ruxsat: electron-builder (npm) va u tortadigan yig'ish vositalari, GitHub CLI

Javob "ha" deb belgilanmaguncha: hech narsa yuklab olinmaydi, repo yaratilmaydi, hech narsa push qilinmaydi.

## Holat (2026-12-22, kechqurun)
Mahalliy tayyorgarlik tugadi. Ruxsatlar belgilanmagani uchun hech narsa yuklab olinmadi, GitHub'da repo yaratilmadi, push qilinmadi.

Tayyor:
- Mahalliy git repo (`main`, remote yo'q). Commit muallifi `noor <noor@localhost>`: shaxsiy email yozilmagan. Foydalanuvchi kirgach, xohlagan nomi qo'yiladi.
- Mac'ga moslik: menyu (Cmd+C/V/Q), Cmd bilan tanlash va o'chirish, Dock'dan ochish, tray, Mac uchun yt-dlp, Homebrew yo'llari, 1024 px ikonka.
- Yig'ish sozlamasi: `package.json` dagi `build`. Fayllar: `noor-Windows.exe`, `noor-Mac-arm64.dmg`, `noor-Mac-x64.dmg`.
- `.github/workflows/release.yml`: `v*` tegida yig'adi, yig'ilganini ishga tushirib sinaydi, Releases'ga qo'yadi.
- README (oddiy odam uchun), `docs/dasturchi.md`, `LICENSE-DATA.md`.

Sinaldi (Windows): vite build, e2e "ALL OK", ooqi "errors: 0", "shakllar: OK". Xuddi o'rnatilgandek qo'lda yig'ilgan papkada (electron-builder'siz) `test:packed` "PACKED OK": hub, lug'at, rasm qo'shish, AI.

Sinalmadi: haqiqiy o'rnatuvchi (electron-builder o'rnatilmagan), GitHub Actions, Mac'da biror narsa.

## Ruxsat berilgach, qolgan ish
1. `npm i -D electron-builder` (2026-12-22 da oxirgisi 26.18.0), `npm run dist:win`, o'rnatib ko'rish, `npm run test:packed -- release/win-unpacked/noor.exe`. Bu qadamsiz Actions ham ishlamaydi.
2. Foydalanuvchi GitHub'ga kiradi; repo u tanlagan ko'rinishda (ochiq/yopiq) yaratiladi. Push'dan oldin maxfiy narsalar qayta qidiriladi.
3. `gh release create lugat-data lugat-data/ooqi.db --latest=false`: Actions bazani shu yerdan oladi.
4. Actions'ni qo'lda (workflow_dispatch) sinash, keyin `v0.1.0` tegi.
5. Mac'da haqiqiy odam o'rnatib ko'rishi: README'dagi qadamlar to'g'riligini tekshirish.

## Repoga hech qachon kirmaydi
- `android/key/` (imzo kaliti va paroli), `android/tools/`, `node_modules/`, `dist/`, `test-output/`, `.cache/`
- `lugat-data/raw/` (~1 GB), `lugat-data/build/`, `ooqi-old.db`, `ooqi-mobile.db`
- `ooqi.db` 158 MB: GitHub oddiy fayl uchun 100 MB dan kattasini qabul qilmaydi, shuning uchun Releases'ga qo'yiladi va yig'ishda o'sha yerdan olinadi
- Foydalanuvchining shaxsiy kutubxonasi (`Hujjatlar\quti`), email, shaxsiy yo'llar. Har pushdan oldin qidirib tekshiriladi.

## Ochiq masalalar
- Lug'at litsenziyalari tekshirildi: hammasi tarqatishga ruxsat beradi, manbalar ko'rsatilishi shart. Wiktionary, Octanove va chastota ro'yxati CC BY-SA bo'lgani uchun baza ham CC BY-SA 4.0 bilan chiqadi (`LICENSE-DATA.md`).
- Kodning o'ziga litsenziya tanlanmagan: foydalanuvchidan so'raladi. Tanlanmasa, "barcha huquqlar himoyalangan" bo'lib qoladi.
- Yopiq repo tanlansa, begona odam Releases'dan fayl yuklay olmaydi: "hamma o'rnata olsin" uchun ochiq repo yoki boshqa tarqatish joyi kerak.
- Imzosiz ilova: Windows SmartScreen va Mac Gatekeeper ogohlantiradi, README'da ochish yo'li bor. Imzo pullik, foydalanuvchisiz olinmaydi.
- Intel Mac: onnxruntime bu chip uchun chiqarilmaydi, shuning uchun AI tahlil o'chiq.
- AI modeli o'rnatuvchida yo'q: birinchi ochilishda ~330 MB Hugging Face'dan foydalanuvchi papkasiga yuklanadi (`.cache` faqat sinovlar uchun).
- Android `ooqi.apk` ni ham Releases'ga qo'yish: foydalanuvchidan so'raladi. Qo'yilsa, litsenziya ma'lumoti ham birga bo'lishi kerak.
